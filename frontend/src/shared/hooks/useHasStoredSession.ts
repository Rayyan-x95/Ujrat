import { useEffect, useState } from 'react';
import { env } from '@/app/config/env';

// supabase-js persists the session in localStorage under this key.
const STORAGE_KEY = `sb-${new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

function readHasStoredSession(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const session = parsed?.currentSession ?? parsed;
    const expiresAt = session?.expires_at;
    return Boolean(session?.access_token) && (!expiresAt || expiresAt * 1000 > Date.now());
  } catch {
    return false;
  }
}

/**
 * UI-only hint for marketing chrome (navbar/hero CTA): is there a plausibly
 * live session in storage? Avoids loading the whole Supabase client (+ Zod
 * schemas) on public pages just to choose a button label. Real auth checks
 * still run server-validated on app routes.
 */
export function useHasStoredSession(): boolean {
  const [hasSession, setHasSession] = useState<boolean>(readHasStoredSession);
  useEffect(() => {
    const onStorage = () => setHasSession(readHasStoredSession());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return hasSession;
}
