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

export const CAPTCHA_REQUIRED = Boolean(SITE_KEY);

export const CaptchaWidget: React.FC<{
  onToken: (token: string | null) => void;
}> = ({ onToken }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    let widgetId: string | undefined;
    let verifyTimer: ReturnType<typeof setTimeout> | undefined;
    const handleLoadFailure = () => {
      setLoadFailed(true);
      onToken(null);
    };
    const render = () => {
      if (window.turnstile && ref.current && !ref.current.firstChild) {
        widgetId = window.turnstile.render(ref.current, {
          sitekey: SITE_KEY,
          callback: (token: string) => {
            if (verifyTimer) clearTimeout(verifyTimer);
            setLoadFailed(false);
            onToken(token);
          },
          'expired-callback': () => onToken(null),
          'error-callback': () => onToken(null),
        });
        // A widget stuck in "Verifying…" (blocked network, bot wall) must not
        // block auth forever with no explanation: surface the failure state.
        // A late callback still delivers its token afterwards.
        verifyTimer = setTimeout(handleLoadFailure, 20_000);
      }
    };
    if (window.turnstile) {
      render();
    } else {
      const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
      if (existing) {
        existing.addEventListener('load', render);
        existing.addEventListener('error', handleLoadFailure);
      } else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.onload = render;
        script.onerror = handleLoadFailure;
        document.head.appendChild(script);
      }
    }
    return () => {
      if (verifyTimer) clearTimeout(verifyTimer);
      if (widgetId && window.turnstile?.remove) {
        try { window.turnstile.remove(widgetId); } catch { /* already gone */ }
      }
    };
    // onToken is a setState from the parent (stable).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!SITE_KEY) return null;
  return (
    <div className="flex flex-col items-center gap-1">
      <div ref={ref} className="flex justify-center" />
      {loadFailed && (
        <p className="text-[11px] text-destructive">Captcha failed to load. Check your connection and reload the page.</p>
      )}
    </div>
  );
};
