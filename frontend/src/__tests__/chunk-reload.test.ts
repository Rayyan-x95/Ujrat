import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isChunkLoadError, reloadOnceForChunkError } from '@/shared/utils/chunkReload';

describe('chunk load error recovery', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('recognizes the three chunk-load error wordings', () => {
    expect(isChunkLoadError(new Error('error loading dynamically imported module: http://x/assets/Y.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Failed to fetch dynamically imported module: http://x/y.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('Network request failed'))).toBe(false);
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('reloads once for a chunk error, then respects the cooldown', () => {
    const reload = vi.fn();
    const err = new Error('error loading dynamically imported module: /assets/WorkspaceView-old.js');
    const t0 = Date.now();
    expect(reloadOnceForChunkError(err, reload, t0 + 6_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reloadOnceForChunkError(err, reload, t0 + 7_000)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    // After the cooldown window, a later deploy's stale chunk may reload again.
    expect(reloadOnceForChunkError(err, reload, t0 + 20_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('ignores chunk aborts during the initial page-load grace window unless forced', () => {
    const reload = vi.fn();
    const err = new Error('error loading dynamically imported module: /assets/esm-old.js');
    const now = Date.now();
    expect(reloadOnceForChunkError(err, reload, now)).toBe(false);
    expect(reloadOnceForChunkError(err, reload, now, true)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never reloads for non-chunk errors', () => {
    const reload = vi.fn();
    expect(reloadOnceForChunkError(new Error('boom'), reload, 1_000_000)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
