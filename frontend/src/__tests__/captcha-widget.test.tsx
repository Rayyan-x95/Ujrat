import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  vi.stubEnv('VITE_CAPTCHA_SITE_KEY', 'test-site-key');
  vi.resetModules();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllEnvs();
  delete (window as { turnstile?: unknown }).turnstile;
  document.querySelectorAll('script[src*="challenges.cloudflare.com"]').forEach((s) => s.remove());
});

describe('CaptchaWidget', () => {
  it('forwards the token callback and clears it on expiry/error', async () => {
    const render = vi.fn((_el: unknown, _opts: unknown) => 'widget-1');
    const remove = vi.fn();
    (window as { turnstile?: unknown }).turnstile = { render, remove };
    const { CaptchaWidget } = await import('@/shared/ui/CaptchaWidget');
    const onToken = vi.fn();
    act(() => {
      root.render(<CaptchaWidget onToken={onToken} />);
    });
    expect(render).toHaveBeenCalledTimes(1);
    const opts = render.mock.calls[0]![1] as unknown as {
      callback: (t: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    };
    act(() => opts.callback('tok-123'));
    expect(onToken).toHaveBeenCalledWith('tok-123');
    act(() => opts['expired-callback']());
    expect(onToken).toHaveBeenLastCalledWith(null);
    act(() => opts['error-callback']());
    expect(onToken).toHaveBeenLastCalledWith(null);
    act(() => root.unmount());
    expect(remove).toHaveBeenCalledWith('widget-1');
  });

  it('reports load failure (null token + message) when the Turnstile script errors and recovers on retry', async () => {
    const { CaptchaWidget } = await import('@/shared/ui/CaptchaWidget');
    const onToken = vi.fn();
    act(() => {
      root.render(<CaptchaWidget onToken={onToken} />);
    });
    const firstScript = document.querySelector('script[src*="challenges.cloudflare.com"]') as HTMLScriptElement | null;
    expect(firstScript).toBeTruthy();
    act(() => {
      firstScript!.dispatchEvent(new Event('error'));
    });
    expect(onToken).toHaveBeenCalledWith(null);
    expect(container.textContent).toContain('Captcha failed to load');

    const retryBtn = container.querySelector('button');
    expect(retryBtn?.textContent).toContain('Try again');
    act(() => {
      retryBtn!.click();
    });
    const retryScript = document.querySelector('script[src*="challenges.cloudflare.com"]') as HTMLScriptElement | null;
    expect(retryScript).toBeTruthy();
    expect(retryScript).not.toBe(firstScript);

    const render = vi.fn((_el: unknown, _opts: unknown) => 'widget-retry');
    const remove = vi.fn();
    (window as { turnstile?: unknown }).turnstile = { render, remove };
    act(() => {
      retryScript!.dispatchEvent(new Event('load'));
    });
    expect(render).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain('Captcha failed to load');
  });

  it('cancels the load timeout when Turnstile enters interactive mode', async () => {
    vi.useFakeTimers();
    try {
      const render = vi.fn((_el: unknown, _opts: unknown) => 'widget-interactive');
      const remove = vi.fn();
      (window as { turnstile?: unknown }).turnstile = { render, remove };
      const { CaptchaWidget } = await import('@/shared/ui/CaptchaWidget');
      const onToken = vi.fn();
      act(() => {
        root.render(<CaptchaWidget onToken={onToken} />);
      });
      const opts = render.mock.calls[0]![1] as unknown as {
        'before-interactive-callback': () => void;
      };
      act(() => opts['before-interactive-callback']());
      act(() => {
        vi.advanceTimersByTime(25_000);
      });
      expect(container.textContent).not.toContain('Captcha failed to load');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores orphaned script load callbacks from StrictMode first mount', async () => {
    const render = vi.fn((_el: unknown, _opts: unknown) => 'widget-strict');
    const remove = vi.fn();
    const { CaptchaWidget } = await import('@/shared/ui/CaptchaWidget');
    const onToken = vi.fn();
    act(() => {
      root.render(
        <StrictMode>
          <CaptchaWidget onToken={onToken} />
        </StrictMode>,
      );
    });
    const script = document.querySelector('script[src*="challenges.cloudflare.com"]') as HTMLScriptElement | null;
    expect(script).toBeTruthy();
    (window as { turnstile?: unknown }).turnstile = { render, remove };
    act(() => {
      script!.dispatchEvent(new Event('load'));
    });
    expect(render).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
    expect(remove).toHaveBeenCalledWith('widget-strict');
  });
});

describe('Service Worker cross-origin bypass', () => {
  it('bypasses Cloudflare Turnstile requests in public/sw.js', () => {
    const swPath = path.resolve(import.meta.dirname, '../../public/sw.js');
    const swSource = readFileSync(swPath, 'utf8');
    const listeners: Record<string, (event: unknown) => void> = {};
    const selfMock = {
      location: { origin: 'https://ujrat.ninety5.in' },
      addEventListener: (name: string, fn: (event: unknown) => void) => {
        listeners[name] = fn;
      },
    };
    const fn = new Function('self', swSource);
    fn(selfMock);

    const respondWith = vi.fn();
    listeners.fetch!({
      request: { method: 'GET', url: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', mode: 'no-cors', destination: 'script' },
      respondWith,
    });
    expect(respondWith).not.toHaveBeenCalled();
  });
});
