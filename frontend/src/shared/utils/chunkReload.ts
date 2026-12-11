const RELOAD_KEY = 'ujrat.chunkReload';
const RELOAD_COOLDOWN_MS = 10_000;

const CHUNK_ERROR_RE = /error loading dynamically imported module|Failed to fetch dynamically imported module|Importing a module script failed/i;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return CHUNK_ERROR_RE.test(message);
}

/**
 * After a deploy, a tab holding the previous index.html requests hashed
 * chunks that no longer exist; the lazy import 404s. Reloading fetches the
 * fresh index and recovers. Guarded to once per cooldown window so a
 * genuinely broken chunk can't loop-reload the tab.
 */
export function reloadOnceForChunkError(
  error: unknown,
  reload: () => void = () => window.location.reload(),
  now: number = Date.now(),
): boolean {
  if (!isChunkLoadError(error)) return false;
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
