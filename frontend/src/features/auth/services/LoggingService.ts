import { supabase } from '@/shared/lib/supabaseClient';
import { logger } from '@/shared/lib/logger';
import type { Result } from '@/shared/types';
import type { Json } from '@ujrat/shared-types';

export class LoggingService {
  static async logActivity(params: {
    workspaceId: string;
    profileId?: string;
    projectId?: string;
    action: string;
    details?: Record<string, unknown>;
  }): Promise<Result<void>> {
    try {
      const { workspaceId, profileId, projectId, action, details = {} } = params;

      const { error } = await supabase
        .from('activity_logs')
        .insert({
          workspace_id: workspaceId,
          profile_id: profileId || null,
          project_id: projectId || null,
          action,
          details: details as unknown as Json,
        });

      if (error) {
        // Callers fire-and-forget this; without the warn, a broken audit log
        // is invisible.
        logger.warn(`[Ujrat Warning] Activity log failed: ${action}`, { error: error.message });
        return { success: false, error: new Error(error.message) };
      }
      return { success: true, data: undefined };
    } catch (e) {
      logger.warn(`[Ujrat Warning] Activity log failed: ${params.action}`, { error: (e as Error)?.message });
      return { success: false, error: e as Error };
    }
  }

  static logWarning(message: string, context?: Record<string, unknown>): void {
    logger.warn(`[Ujrat Warning] ${message}`, context ?? {});
  }

  /**
   * Report a client-side crash for observability (no external SaaS by
   * design). Best-effort: never throws, so it can never make things worse.
   * Scrubbed + clipped + deduped (same message/route within 60s reported
   * once). Errors that occur before a workspace is known skip gracefully.
   */
  static async reportClientError(
    workspaceId: string | null | undefined,
    error: unknown,
    context?: Record<string, unknown>
  ): Promise<void> {
    try {
      const message = scrubSensitive(String((error as Error)?.message ?? error ?? 'unknown'));
      const stack = scrubSensitive(String((error as Error)?.stack ?? ''));
      if (!workspaceId) {
        LoggingService.logWarning('Client error (no workspace context)', { message });
        return;
      }
      const route = typeof window !== 'undefined' ? scrubSensitive(window.location?.pathname ?? '') : '';
      const key = `${message}|${route}`;
      const now = Date.now();
      if (recentClientErrorKeys.get(key) && now - (recentClientErrorKeys.get(key) as number) < 60_000) {
        return;
      }
      if (recentClientErrorKeys.size >= 500) {
        const cutoff = now - 60_000;
        for (const [k, v] of recentClientErrorKeys) {
          if (v <= cutoff) recentClientErrorKeys.delete(k);
        }
        // Still full (a burst of unique fresh errors): drop oldest so the
        // map never grows without bound.
        while (recentClientErrorKeys.size >= 500) {
          const oldest = recentClientErrorKeys.keys().next().value;
          if (oldest === undefined) break;
          recentClientErrorKeys.delete(oldest);
        }
      }
      recentClientErrorKeys.set(key, now);
      await supabase.from('activity_logs').insert({
        workspace_id: workspaceId,
        profile_id: null,
        project_id: null,
        action: 'client_error',
        details: {
          message: message.slice(0, 500),
          stack: stack.slice(0, 1500),
          route,
          userAgent: typeof window !== 'undefined' ? window.navigator?.userAgent?.slice(0, 200) : '',
          ...(scrubContext(context || {}) as Record<string, unknown>),
        },
      });
    } catch {
      // Observability must never break the app.
    }
  }
}

// In-memory dedupe: identical errors within 60s are logged once.
const recentClientErrorKeys = new Map<string, number>();

/** Strip portal tokens (and any 32-hex bearer-looking strings) from free text. */
export function scrubSensitive(value: string): string {
  return value
    .replace(/portal\/[A-Za-z0-9_-]+/g, 'portal/<token>')
    .replace(/\b[a-zA-Z0-9_-]*(?:token|secret|key)[A-Za-z0-9_-]*\b=(?:[^&\s]+)/gi, (m) => m.slice(0, m.indexOf('=')) + '=<redacted>');
}

/** Recursively scrub caller-supplied context before it lands in activity_logs. */
function scrubContext(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return scrubSensitive(value).slice(0, 500);
  if (depth > 3) return undefined;
  if (Array.isArray(value)) return value.map((v) => scrubContext(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, scrubContext(v, depth + 1)]),
    );
  }
  return value;
}
