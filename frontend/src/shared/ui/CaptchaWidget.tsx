import React, { useEffect, useRef } from 'react';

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

  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    let widgetId: string | undefined;
    const render = () => {
      if (window.turnstile && ref.current && !ref.current.firstChild) {
        widgetId = window.turnstile.render(ref.current, {
          sitekey: SITE_KEY,
          callback: (token: string) => onToken(token),
          'expired-callback': () => onToken(null),
          'error-callback': () => onToken(null),
        });
      }
    };
    if (window.turnstile) {
      render();
    } else {
      const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
      if (existing) {
        existing.addEventListener('load', render);
      } else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.onload = render;
        document.head.appendChild(script);
      }
    }
    return () => {
      if (widgetId && window.turnstile?.remove) {
        try { window.turnstile.remove(widgetId); } catch { /* already gone */ }
      }
    };
    // onToken is a setState from the parent (stable).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={ref} className="flex justify-center" />;
};
