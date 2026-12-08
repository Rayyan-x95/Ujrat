import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { persistQueryCache, clearPersistedQueryCache } from '@/shared/lib/queryPersistence';

const insertMock = vi.fn();
vi.mock('@/shared/lib/supabaseClient', () => ({
  supabase: { from: vi.fn(() => ({ insert: insertMock })) },
}));

const { track } = await import('@/shared/lib/analytics');

const KEY = 'ujrat.queryCache.v1';

function seedViaPersist(data: unknown, key: unknown[] = ['invoices', 'ws']) {
  const qc = new QueryClient();
  const stop = persistQueryCache(qc);
  qc.setQueryData(key, data);
  vi.advanceTimersByTime(500);
  stop();
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  insertMock.mockReset();
  insertMock.mockResolvedValue({ error: null });
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('query cache persistence', () => {
  it('round-trips whitelisted successful queries into a fresh client', () => {
    seedViaPersist([{ id: 'inv-1' }]);
    expect(localStorage.getItem(KEY)).toBeTruthy();

    const fresh = new QueryClient();
    const stop = persistQueryCache(fresh);
    expect(fresh.getQueryData(['invoices', 'ws'])).toEqual([{ id: 'inv-1' }]);
    stop();
  });

  it('drops cache older than 30 minutes instead of hydrating it', () => {
    seedViaPersist([{ id: 'old' }]);
    const stored = JSON.parse(localStorage.getItem(KEY)!);
    localStorage.setItem(KEY, JSON.stringify({ t: stored.t - 31 * 60_000, state: stored.state }));

    const fresh = new QueryClient();
    const stop = persistQueryCache(fresh);
    expect(fresh.getQueryData(['invoices', 'ws'])).toBeUndefined();
    expect(localStorage.getItem(KEY)).toBeNull();
    stop();
  });

  it('never persists queries outside the whitelisted prefixes', () => {
    seedViaPersist({ secret: true }, ['auth', 'session']);
    const stored = localStorage.getItem(KEY);
    if (stored) expect(stored).not.toContain('auth');
  });

  it('clearPersistedQueryCache removes the stored payload', () => {
    seedViaPersist([{ id: 'inv-1' }]);
    clearPersistedQueryCache();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe('first-party analytics', () => {
  it('records landing_view once per browser session', () => {
    track('landing_view');
    track('landing_view');
    expect(insertMock).toHaveBeenCalledTimes(1);
    expect(insertMock.mock.calls[0]?.[0]).toMatchObject({ event: 'landing_view' });
  });

  it('records other events every time', () => {
    track('signup_started');
    track('signup_completed');
    expect(insertMock).toHaveBeenCalledTimes(2);
  });

  it('swallows insert failures (analytics must not break flows)', async () => {
    insertMock.mockRejectedValue(new Error('offline'));
    expect(() => track('invoice_created')).not.toThrow();
    await Promise.resolve();
  });
});
