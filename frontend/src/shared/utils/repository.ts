import { supabase } from '@/shared/lib/supabaseClient';
import type { QueryOptions, PaginatedResult } from '@/shared/types';

/**
 * Calculates zero-indexed range bounds for Supabase PostgREST `.range(from, to)`.
 */
export function getPaginationBounds(options: QueryOptions = {}): {
  page: number;
  pageSize: number;
  from: number;
  to: number;
} {
  const page = Math.max(1, options.page || 1);
  // 1000 is the hosted Supabase per-request row cap; pages stay full until
  // exhausted, so callers asking for whole-table lists cost 1 round trip
  // instead of 10 (each Supabase RTT dominates perceived latency).
  const pageSize = Math.min(1000, Math.max(1, options.pageSize || 10));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
}

/**
 * Standardizes raw database query rows and count into a structured PaginatedResult.
 */
export function toPaginatedResult<T>(
  data: T[] | null,
  count: number | null,
  page: number,
  pageSize: number
): PaginatedResult<T> {
  const total = count || 0;
  return {
    data: data || [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * Fetches every row of a paginated query, page by page.
 * A single request is capped at 1000 rows (the hosted Supabase max), so lists
 * that must be complete (dashboard cards, statutory exports) cannot rely on
 * one page.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<PaginatedResult<T>>,
  maxRows: number = Number.POSITIVE_INFINITY,
): Promise<PaginatedResult<T>> {
  const first = await fetchPage(1);
  const rows: T[] = [...first.data];
  const total = first.total;
  const totalPages = first.totalPages;

  if (rows.length > maxRows) throw new Error(`Row cap exceeded (${maxRows} per table)`);
  if (totalPages > 1) {
    // Page 1 reported the exact total, so the rest can fetch in parallel —
    // in small batches, not one request per page all at once.
    for (let start = 2; start <= totalPages; start += 5) {
      const batch = await Promise.all(
        Array.from({ length: Math.min(5, totalPages - start + 1) }, (_, i) => fetchPage(start + i))
      );
      for (const result of batch) rows.push(...result.data);
      if (rows.length > maxRows) throw new Error(`Row cap exceeded (${maxRows} per table)`);
    }
  }

  return { data: rows, total, page: 1, pageSize: rows.length, totalPages: 1 };
}

/**
 * Single-round-trip list fetch: exactly one `.range()` honoring
 * `count: 'exact'` (callers select with `{ count: 'exact' }`).
 * Replaces the 100-row `fetchAllPages` loops in list hooks.
 */
export async function getListPage<T>(
  query: {
    range: (
      from: number,
      to: number,
    ) => PromiseLike<{ data: any; error: any; count?: any }>;
  },
  options: QueryOptions = {},
): Promise<PaginatedResult<T>> {
  const { page, pageSize, from, to } = getPaginationBounds(options);
  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);
  return toPaginatedResult(data as T[] | null, count ?? null, page, pageSize) as PaginatedResult<T>;
}

/**
 * Reusable defense-in-depth soft delete for workspace-scoped records.
 * Table is limited to the ones the UI soft-deletes; widen deliberately.
 * Goes through the soft_delete_record RPC: a direct UPDATE setting
 * deleted_at fails RLS, because Postgres applies the SELECT policy
 * (deleted_at IS NULL) to the post-update row.
 */
export type SoftDeletableTable =
  | 'projects' | 'clients' | 'deliverables' | 'invoices'
  | 'contracts' | 'payments' | 'proposals' | 'project_briefs' | 'proposal_sections' | 'workspaces';

export async function softDeleteRecord(
  table: SoftDeletableTable,
  workspaceId: string,
  id: string
): Promise<void> {
  const { data, error } = await supabase.rpc('soft_delete_record', {
    p_table: table,
    p_workspace_id: workspaceId,
    p_id: id,
  });

  if (error) throw new Error(error.message);
  if (data !== true) throw new Error('Record not found or already deleted.');
}
