const RELOAD_KEY = 'ujrat.chunkReload';
const RELOAD_COOLDOWN_MS = 10_000;
// Ignore chunk aborts in the first seconds after load: those are almost
// always the browser cancelling pending lazy imports for a NEW navigation
// (link click, Playwright goto), not a stale-deploy failure. Real stale-tab
// failures happen when the user navigates long after load.
const PAGE_LOAD_GRACE_MS = 5_000;
const PAGE_LOADED_AT = Date.now();

const CHUNK_ERROR_RE = /error loading dynamically imported module|Failed to fetch dynamically imported module|Importing a module script failed/i;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return CHUNK_ERROR_RE.test(message);
}

/**
 * After a deploy, a tab holding the previous index.html requests hashed
 * chunks that no longer exist; the lazy import 404s. Reloading fetches the
 * fresh index and recovers. Guarded to once per cooldown window so a
 * genuinely broken chunk can't loop-reload the tab. `force` bypasses the
 * page-load grace window (bootstrap failures happen during initial load).
 */
export function reloadOnceForChunkError(
  error: unknown,
  reload: () => void = () => window.location.reload(),
  now: number = Date.now(),
  force = false,
): boolean {
  if (!isChunkLoadError(error)) return false;
  if (!force && now - PAGE_LOADED_AT < PAGE_LOAD_GRACE_MS) return false;
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (now - last < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(now));
  } catch {
    return false;
  }
  reload();
  return true;
}
