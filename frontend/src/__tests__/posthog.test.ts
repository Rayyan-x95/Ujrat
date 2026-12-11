import { describe, it, expect, vi } from 'vitest';

const initMock = vi.fn();
const captureMock = vi.fn();
const identifyMock = vi.fn();
const resetMock = vi.fn();

vi.mock('posthog-js', () => ({
  default: {
    init: initMock,
    capture: captureMock,
    identify: identifyMock,
    reset: resetMock,
  },
}));

describe('posthog module', () => {
  it('scrubs portal tokens from paths and portal= params', async () => {
    const { scrubPortalTokens } = await import('@/shared/lib/posthog');
    expect(scrubPortalTokens('https://ujrat.ninety5.in/portal/abc123XYZ/invoice-9')).toBe(
      'https://ujrat.ninety5.in/portal/:token/invoice-9',
    );
    expect(scrubPortalTokens('https://ujrat.ninety5.in/?portal=abc123')).toBe(
      'https://ujrat.ninety5.in/?portal=:token',
    );
    expect(scrubPortalTokens('/pricing')).toBe('/pricing');
  });

  it('is a no-op until a key is configured', async () => {
    vi.resetModules();
    const ph = await import('@/shared/lib/posthog');
    ph.initPosthog(undefined);
    ph.capturePosthog('invoice_created');
    ph.identifyPosthog('user-1');
    ph.resetPosthog();
    expect(initMock).not.toHaveBeenCalled();
    expect(captureMock).not.toHaveBeenCalled();
  });

  it('initializes once with hardened defaults and forwards scrubbed captures', async () => {
    vi.resetModules();
    initMock.mockClear();
    captureMock.mockClear();
    identifyMock.mockClear();
    const ph = await import('@/shared/lib/posthog');
    ph.initPosthog('phc_test_key');
    ph.initPosthog('phc_test_key'); // second call is a no-op
    await vi.waitFor(() => expect(initMock).toHaveBeenCalledTimes(1));
    const config = initMock.mock.calls[0]![1];
    expect(config.disable_session_recording).toBe(true);
    expect(config.person_profiles).toBe('identified_only');
    const scrubbed = config.before_send({
      event: '$pageview',
      properties: { $current_url: 'https://x/portal/SECRET1', $pathname: '/portal/SECRET1' },
    });
    expect(scrubbed.properties.$current_url).not.toContain('SECRET1');

    ph.capturePosthog('invoice_created', { path: '/portal/SECRET2' });
    expect(captureMock).toHaveBeenCalledWith('invoice_created', { path: '/portal/:token' });

    ph.identifyPosthog('user-9', { email: 'a@b.c' });
    ph.identifyPosthog('user-9', { email: 'a@b.c' });
    expect(identifyMock).toHaveBeenCalledTimes(1);
    ph.resetPosthog();
    expect(resetMock).toHaveBeenCalledTimes(1);
  });
});
