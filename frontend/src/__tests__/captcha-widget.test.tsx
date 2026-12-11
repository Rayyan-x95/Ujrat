import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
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

  it('reports load failure (null token + message) when the Turnstile script errors', async () => {
    const { CaptchaWidget } = await import('@/shared/ui/CaptchaWidget');
    const onToken = vi.fn();
    act(() => {
      root.render(<CaptchaWidget onToken={onToken} />);
    });
    const script = document.querySelector('script[src*="challenges.cloudflare.com"]') as HTMLScriptElement | null;
    expect(script).toBeTruthy();
    act(() => {
      script!.dispatchEvent(new Event('error'));
    });
    expect(onToken).toHaveBeenCalledWith(null);
    expect(container.textContent).toContain('Captcha failed to load');
  });
});
