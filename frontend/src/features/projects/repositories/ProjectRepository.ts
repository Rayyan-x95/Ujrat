import { supabase } from '@/shared/lib/supabaseClient';
import { sanitizeSearchTerm } from '@/shared/lib/sanitizer';
import { getListPage, softDeleteRecord } from '@/shared/utils/repository';
import type { Project, ProjectWithClient, ProjectInsert, ProjectUpdate, QueryOptions, PaginatedResult } from '@/shared/types';

// List columns only — detail rows come from getById.
export const PROJECT_LIST_COLUMNS =
  'id,name,status,budget,timeline_start,timeline_end,client_id,created_at,clients(id,name,deleted_at)';

export class ProjectRepository {
  // UI-only headers ("client", "progress") must not reach the query.
  private static readonly sortableColumns = new Set([
    'name', 'status', 'budget', 'created_at', 'timeline_start', 'timeline_end',
  ]);

  static async getAll(
    workspaceId: string,
    options: QueryOptions = {}
  ): Promise<PaginatedResult<ProjectWithClient>> {
    let query = supabase
      .from('projects')
      .select(PROJECT_LIST_COLUMNS, { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null);

    if (options.search) {
      const term = sanitizeSearchTerm(options.search);
      if (term) {
        // Same fields the table used to filter client-side, so switching to
        // server-side search does not narrow what a user can find.
        query = query.or(`name.ilike.%${term}%,status.ilike.%${term}%`);
      }
    }

    if (options.filter?.status) {
      query = query.eq('status', String(options.filter.status));
    }

    if (options.filter?.client_id) {
      query = query.eq('client_id', String(options.filter.client_id));
    }

    const sortBy = options.sortBy && this.sortableColumns.has(options.sortBy)
      ? options.sortBy
      : 'created_at';
    const sortOrder = options.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    const result = (await getListPage(query, options)) as unknown as PaginatedResult<ProjectWithClient>;
    // Same rule as getById: a soft-deleted client's name must not surface.
    result.data = result.data.map(p => (p.clients as { deleted_at?: string | null } | null)?.deleted_at ? { ...p, clients: null } : p);
    return result;
  }

  static async getById(workspaceId: string, id: string): Promise<ProjectWithClient | null> {
    const { data, error } = await supabase
      .from('projects')
      .select('*, clients(*), project_briefs(*), proposals(*), contracts(*)')
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    if (!data) return null;
    const result = data as unknown as ProjectWithClient;
    // Embedded relations don't inherit the parent's soft-delete filter, so
    // null out any soft-deleted child record (clients/briefs/etc. all have
    // a deleted_at column). Embeds that come back as arrays stay arrays.
    const notDeleted = <T extends { deleted_at?: string | null }>(v: T | T[] | null | undefined): T | T[] | null | undefined => {
      if (Array.isArray(v)) {
        return v.filter((item) => !(item as { deleted_at?: string | null }).deleted_at) as T[];
      }
      if ((v as { deleted_at?: string | null } | null | undefined)?.deleted_at) {
        return null;
      }
      return (v as T | null | undefined) ?? null;
    };
    return {
      ...result,
      clients: notDeleted(result.clients) as ProjectWithClient['clients'],
      project_briefs: notDeleted(result.project_briefs) as ProjectWithClient['project_briefs'],
      proposals: notDeleted(result.proposals) as ProjectWithClient['proposals'],
      contracts: notDeleted(result.contracts) as ProjectWithClient['contracts'],
    };
  }

  /**
   * Slim guard fetch for service actions that only need identity/status.
   * getById embeds every relation; guards must not pay for that.
   */
  static async getProjectGuard(workspaceId: string, id: string): Promise<Pick<Project, 'id' | 'name' | 'status' | 'client_id'> | null> {
    const { data, error } = await supabase
      .from('projects')
      .select('id,name,status,client_id')
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }

  /** Portal-view telemetry written by get_portal_bundle (throttled 1/hr). */
  static async getPortalViewStats(
    workspaceId: string,
    id: string,
  ): Promise<{ count: number; lastViewedAt: string | null }> {
    const base = () => supabase
      .from('activity_logs')
      .select('created_at', { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .eq('project_id', id)
      .eq('action', 'portal_view');
    const { count, error } = await base().limit(1);
    if (error) throw new Error(error.message);
    if (!count) return { count: 0, lastViewedAt: null };
    const { data: latest, error: latestError } = await base()
      .order('created_at', { ascending: false })
      .limit(1);
    if (latestError) throw new Error(latestError.message);
    return { count, lastViewedAt: latest?.[0]?.created_at ?? null };
  }

  static async create(workspaceId: string, projectData: ProjectInsert): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .insert({
        ...projectData,
        workspace_id: workspaceId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async update(workspaceId: string, id: string, projectData: ProjectUpdate): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .update(projectData)
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async softDelete(workspaceId: string, id: string): Promise<void> {
    return softDeleteRecord('projects', workspaceId, id);
  }

  /**
   * Rotate the passwordless portal credential and return the NEW RAW token
   * (only the sha256 hash is persisted — the trigger nulls the stored copy).
   * The previous token keeps working for 30 days; the one before it does not.
   * The raw value is revealed once here and then unrecoverable; callers must
   * copy/return it right away.
   */
  static async regeneratePortalToken(
    workspaceId: string,
    id: string,
    options?: { revokePrevious?: boolean }
  ): Promise<Project> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const raw = crypto.randomUUID().replace(/-/g, '');
      // Rotation + optional grace-slot clear happen in one statement, so a
      // failed revoke can no longer leave the old link live while the UI
      // reports failure.
      const { data, error } = await supabase.rpc('rotate_portal_token', {
        p_workspace_id: workspaceId,
        p_project_id: id,
        p_token: raw,
        p_revoke_previous: options?.revokePrevious ?? false,
      });
      if (error) {
        // Retry once on the unique index: randomUUID collisions are
        // astronomically unlikely, but on write failure the user's action
        // fails with a raw Postgres error.
        if (attempt === 1 || !(error.code === '23505' || error.message.includes('duplicate key'))) {
          throw new Error(error.message);
        }
        continue;
      }
      return { ...(data as unknown as Project), portal_token: raw };
    }
    throw new Error('Could not generate a unique portal token');
  }
}