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
const KEY_PREFIX = 'ujrat.queryCache.v1';
const MAX_AGE_MS = 30 * 60_000;
const MAX_BYTES = 512_000;
const SAVE_DEBOUNCE_MS = 2_000;
const PERSISTED_PREFIXES = new Set(['dashboard', 'workspaceSettings', 'profile']);

// One cache per account: a shared browser must not hydrate the previous
// user's workspace rows before the new session is known.
function storageKey(userId: string): string {
  return `${KEY_PREFIX}:${userId}`;
}

function shouldPersistQuery(queryKey: readonly unknown[]): boolean {
  const prefix = String(queryKey[0]);
  if (PERSISTED_PREFIXES.has(prefix)) return true;

  // Keep only the first, unfiltered page for list queries. Search results and
  // later pages can multiply the cache without helping a cold workspace load.
  if (prefix === 'clients' || prefix === 'projects') {
    const options = queryKey[2];
    if (typeof options !== 'object' || options === null) return false;
    const opts = options as { page?: unknown; pageSize?: unknown; search?: unknown; filter?: unknown };
    return (opts.page === undefined || opts.page === 1) &&
      (opts.pageSize === undefined || (typeof opts.pageSize === 'number' && opts.pageSize <= 25)) &&
      !opts.search && !opts.filter;
  }
  if (prefix === 'invoices') {
    return queryKey[2] === 1 && queryKey[3] === '' && queryKey[4] == null && queryKey[5] == null;
  }
  return false;
}

const restoredClients = new WeakSet<QueryClient>();

export function restorePersistedQueryCache(queryClient: QueryClient, userId: string): void {
  if (restoredClients.has(queryClient)) return;
  restoredClients.add(queryClient);
  const key = storageKey(userId);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      if (raw.length > MAX_BYTES) {
        localStorage.removeItem(key);
      } else {
        const parsed = JSON.parse(raw) as { t: number; state: Parameters<typeof hydrate>[1] };
        if (Date.now() - parsed.t < MAX_AGE_MS) hydrate(queryClient, parsed.state);
        else localStorage.removeItem(key);
      }
    }
  } catch {
    // Corrupted/unavailable storage: start with an empty cache.
  }
}

export function persistQueryCache(queryClient: QueryClient, userId: string): () => void {
  restorePersistedQueryCache(queryClient, userId);
  const key = storageKey(userId);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const save = () => {
    timer = undefined;
    try {
      const state = dehydrate(queryClient, {
        shouldDehydrateQuery: (q) =>
          q.state.status === 'success' && shouldPersistQuery(q.queryKey),
      });
      const payload = JSON.stringify({ t: Date.now(), state });
      if (payload.length <= MAX_BYTES) localStorage.setItem(key, payload);
      else localStorage.removeItem(key);
    } catch {
      // Quota exceeded or storage unavailable: persistence is best-effort.
    }
  };

  // Debounced while the tab is visible; flushed when it is hidden or closed so
  // a user who leaves immediately after a mutation still gets the warm cache.
  const schedule = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(save, SAVE_DEBOUNCE_MS);
  };
  const flush = () => {
    if (timer !== undefined) clearTimeout(timer);
    save();
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') flush();
  };

  const unsubscribe = queryClient.getQueryCache().subscribe(schedule);
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    if (timer !== undefined) clearTimeout(timer);
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    unsubscribe();
  };
}

/** Drops every account's cached workspace (called on sign-out/switch). */
export function clearPersistedQueryCache(): void {
  try {
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && (key === KEY_PREFIX || key.startsWith(`${KEY_PREFIX}:`))) stale.push(key);
    }
    for (const key of stale) localStorage.removeItem(key);
  } catch {
    // storage unavailable: nothing to clear
  }
}
