import React, { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: any;
  }
}

// Public site key (safe to ship, same class as the Supabase anon key / Stripe
// publishable key). When unset, the widget renders nothing and auth works
// exactly as before — enabling CAPTCHA is:
//   1. Create a Turnstile site in Cloudflare + get the site/secret keys.
//   2. Supabase Dashboard -> Authentication -> Bot and CAPTCHA protection:
//      enable Cloudflare Turnstile with the secret key.
//   3. Set VITE_CAPTCHA_SITE_KEY in the hosting env and redeploy.
const SITE_KEY = import.meta.env.VITE_CAPTCHA_SITE_KEY as string | undefined;
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export const CAPTCHA_REQUIRED = Boolean(SITE_KEY);

export const CaptchaWidget: React.FC<{
  onToken: (token: string | null) => void;
}> = ({ onToken }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    let cancelled = false;
    let widgetId: string | undefined;
    let verifyTimer: ReturnType<typeof setTimeout> | undefined;
    let scriptEl: HTMLScriptElement | null = null;

    const clearTimer = () => {
      if (verifyTimer) {
        clearTimeout(verifyTimer);
        verifyTimer = undefined;
      }
    };

    const handleLoadFailure = () => {
      if (cancelled) return;
      clearTimer();
      setLoadFailed(true);
      onToken(null);
    };

    const render = () => {
      if (cancelled || !window.turnstile || !ref.current || ref.current.firstChild) return;
      widgetId = window.turnstile.render(ref.current, {
        sitekey: SITE_KEY,
        callback: (token: string) => {
          if (cancelled) return;
          clearTimer();
          setLoadFailed(false);
          onToken(token);
        },
        // Turnstile fires before-interactive-callback once the widget loads and
        // waits on user interaction; clear the stuck-verifying timer so idle
        // forms are not misreported as load failures.
        'before-interactive-callback': () => {
          if (cancelled) return;
          clearTimer();
          setLoadFailed(false);
        },
        'expired-callback': () => {
          if (!cancelled) onToken(null);
        },
        'timeout-callback': () => {
          if (!cancelled) onToken(null);
        },
        'error-callback': () => handleLoadFailure(),
      });
      // A widget stuck in "Verifying…" (blocked network, bot wall) must not
      // block auth forever with no explanation: surface the failure state.
      // A late callback still delivers its token afterwards.
      clearTimer();
      verifyTimer = setTimeout(handleLoadFailure, 20_000);
    };

    const onScriptError = () => {
      if (scriptEl) scriptEl.dataset.turnstileFailed = '1';
      handleLoadFailure();
    };

    if (window.turnstile) {
      render();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]',
      );
      if (existing && existing.dataset.turnstileFailed === '1') {
        existing.remove();
      }
      const activeScript = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]',
      );
      if (activeScript) {
        scriptEl = activeScript;
        activeScript.addEventListener('load', render);
        activeScript.addEventListener('error', onScriptError);
      } else {
        const script = document.createElement('script');
        script.src = TURNSTILE_SCRIPT_SRC;
        script.async = true;
        scriptEl = script;
        script.addEventListener('load', render);
        script.addEventListener('error', onScriptError);
        document.head.appendChild(script);
      }
      // Guard against a stalled script request that never fires load or error.
      verifyTimer = setTimeout(handleLoadFailure, 20_000);
    }

    return () => {
      cancelled = true;
      clearTimer();
      if (scriptEl) {
        scriptEl.removeEventListener('load', render);
        scriptEl.removeEventListener('error', onScriptError);
      }
      if (widgetId && window.turnstile?.remove) {
        try { window.turnstile.remove(widgetId); } catch { /* already gone */ }
      }
    };
    // onToken is a setState from the parent (stable).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  if (!SITE_KEY) return null;
  return (
    <div className="flex flex-col items-center gap-1">
      <div ref={ref} className="flex justify-center" />
      {loadFailed && (
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-[11px] text-destructive">
            Captcha failed to load. Check your connection and reload the page.
          </p>
          <button
            type="button"
            onClick={() => {
              setLoadFailed(false);
              onToken(null);
              setAttempt((n) => n + 1);
            }}
            className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
};
