import { createHash, randomUUID } from 'node:crypto';
import { expect, type Page, type Session } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables from .env (root), then the SPA's frontend/.env
// for the publishable key the legacy anon var retired out of the root file.
dotenv.config();
dotenv.config({ path: 'frontend/.env', override: true });

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || '';
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// supabase-js persists the session under this key (see SupabaseClient settings).
export const AUTH_STORAGE_KEY = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`;
export const TEST_EMAIL = 'portal-test@example.com';
export const TEST_PASSWORD = 'password12345';

let session: Session | null = null;

// Supabase auth-js already retries transient fetch errors, but this host's
// egress to Supabase drops requests for longer than its backoff window.
export async function signInWithRetry() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await supabase.auth.signInWithPassword({ email: TEST_EMAIL, password: TEST_PASSWORD });
    if (!res.error) return res;
    if (attempt === 3) return res;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error('unreachable');
}

export async function ensureSession(): Promise<Session> {
  if (!session) {
    const res = await signInWithRetry();
    if (res.error) throw res.error;
    session = res.data.session;
  }
  return session;
}

// Seed the session instead of driving the login form: headless Chrome
// occasionally leaves the password POST hanging. The auth spec still covers
// the real form.
export async function signInAsFreelancer(page: Page) {
  const s = await ensureSession();
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [AUTH_STORAGE_KEY, JSON.stringify(s)] as const,
  );
  await page.goto('/dashboard');
  await expect(page.getByRole('button', { name: 'Dashboard' }).first()).toBeVisible({ timeout: 35000 });
}

export const openAsFreelancer = signInAsFreelancer;

// Portal tokens are hashed at rest: the raw value is mintable but never
// readable. The test generates one and stores only its hash, exactly like
// the freelancer's share action does.
export async function mintPortalToken(projectId: string): Promise<string> {
  const raw = randomUUID().replace(/-/g, '');
  const hash = createHash('sha256').update(raw).digest('hex');
  const { error } = await supabase
    .from('projects')
    .update({
      portal_token_hash: hash,
      portal_token_expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .eq('id', projectId);
  if (error) throw error;
  return raw;
}
