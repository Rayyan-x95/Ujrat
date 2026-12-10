import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { persistQueryCache, clearPersistedQueryCache } from '@/shared/lib/queryPersistence';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const { track } = await import('@/shared/lib/analytics');

const KEY = 'ujrat.queryCache.v1:user-1';

const INVOICE_LIST_KEY = ['invoices', 'ws', 1, '', undefined, undefined];

function seedViaPersist(data: unknown, key: unknown[] = INVOICE_LIST_KEY) {
  const qc = new QueryClient();
  const stop = persistQueryCache(qc, 'user-1');
  qc.setQueryData(key, data);
  vi.advanceTimersByTime(2_500);
  stop();
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 204 });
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
    const stop = persistQueryCache(fresh, 'user-1');
    expect(fresh.getQueryData(INVOICE_LIST_KEY)).toEqual([{ id: 'inv-1' }]);
    stop();
  });

  it('drops cache older than 30 minutes instead of hydrating it', () => {
    seedViaPersist([{ id: 'old' }]);
    const stored = JSON.parse(localStorage.getItem(KEY)!);
    localStorage.setItem(KEY, JSON.stringify({ t: stored.t - 31 * 60_000, state: stored.state }));

    const fresh = new QueryClient();
    const stop = persistQueryCache(fresh, 'user-1');
    expect(fresh.getQueryData(INVOICE_LIST_KEY)).toBeUndefined();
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
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/functions/v1/analytics-event');
    const body = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit)?.body ?? '{}'));
    expect(body).toMatchObject({ event: 'landing_view' });
  });

  it('records other events every time', () => {
    track('signup_started');
    track('signup_completed');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      fetchMock.mock.calls.map((call) => JSON.parse(String((call[1] as RequestInit)?.body ?? '{}')).event)
    ).toEqual(['signup_started', 'signup_completed']);
  });

  it('rotates the anonymous id after 90 days', () => {
    localStorage.setItem('ujrat.anonId', 'stale-id');
    localStorage.setItem('ujrat.anonIdAt', String(Date.now() - 91 * 24 * 60 * 60_000));
    track('signup_started');
    const body = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit)?.body ?? '{}'));
    expect(body.anon_id).not.toBe('stale-id');
    expect(localStorage.getItem('ujrat.anonId')).not.toBe('stale-id');
  });

  it('swallows ingestion failures (analytics must not break flows)', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    expect(() => track('invoice_created')).not.toThrow();
    await Promise.resolve();
  });
});
