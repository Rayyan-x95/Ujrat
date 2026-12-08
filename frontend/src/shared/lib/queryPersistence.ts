import type { QueryClient } from '@tanstack/react-query';
import { dehydrate, hydrate } from '@tanstack/react-query';

// Read-through cache: persist successful dashboard/list queries to
// localStorage so repeat visits render instantly and refresh in the
// background (staleTime still governs refetch). Supabase + RLS remain the
// source of truth; mutations invalidate as usual — this only removes
// cold-load waits. Cleared on sign-out.
// ponytail: hand-rolled persister instead of @tanstack/react-query-persist-client;
// localStorage (not IndexedDB) because the persisted payloads are list/dashboard
// sized and capped below; upgrade path is swapping this module's storage.
const KEY = 'ujrat.queryCache.v1';
const MAX_AGE_MS = 30 * 60_000;
const MAX_BYTES = 2_000_000;
const PREFIXES = new Set(['dashboard', 'invoices', 'projects', 'clients', 'payments', 'workspaceSettings', 'profile']);

export function persistQueryCache(queryClient: QueryClient): () => void {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { t: number; state: Parameters<typeof hydrate>[1] };
      if (Date.now() - parsed.t < MAX_AGE_MS) hydrate(queryClient, parsed.state);
      else localStorage.removeItem(KEY);
    }
  } catch {
    // Corrupted/unavailable storage: start with an empty cache.
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    try {
      const state = dehydrate(queryClient, {
        shouldDehydrateQuery: (q) =>
          q.state.status === 'success' && PREFIXES.has(String(q.queryKey[0])),
      });
      const payload = JSON.stringify({ t: Date.now(), state });
      if (payload.length < MAX_BYTES) localStorage.setItem(KEY, payload);
    } catch {
      // Quota exceeded or storage unavailable: persistence is best-effort.
    }
  };
  const unsubscribe = queryClient.getQueryCache().subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  });
  return () => {
    clearTimeout(timer);
    unsubscribe();
  };
}

export function clearPersistedQueryCache(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage unavailable: nothing to clear
  }
}
