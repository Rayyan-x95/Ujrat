import { createHash, randomUUID } from 'node:crypto';
import { expect, type Page, type Session } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables from .env (root), then the SPA's frontend/.env
// for any values the root file does not define (default: existing env wins).
dotenv.config();
dotenv.config({ path: 'frontend/.env' });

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
export async function signInWithRetry(email = TEST_EMAIL) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await supabase.auth.signInWithPassword({ email, password: TEST_PASSWORD });
    if (!res.error) return res;
    if (attempt === 3) return res;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error('unreachable');
}

function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Mint a session via admin magic link without a browser round-trip: gotrue
// always redirects verify to the project Site URL (redirect_to is
// allow-list-bound), but the tokens ride in the URL hash either way, so
// capture them here and assemble the session object directly.
async function sessionViaMagicLink(email: string): Promise<Session | null> {
  const admin = adminClient();
  if (!admin) return null;
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  const actionLink = data?.properties?.action_link;
  if (error || !actionLink) return null;
  try {
    const res = await fetch(actionLink, { redirect: 'manual' });
    const location = res.headers.get('location') || '';
    const hash = new URLSearchParams(new URL(location).hash.replace(/^#/, ''));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    if (!accessToken || !refreshToken) return null;
    const { data: userData } = await admin.auth.getUser(accessToken);
    if (!userData.user) return null;
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: Number(hash.get('expires_at')),
      expires_in: Number(hash.get('expires_in')),
      token_type: hash.get('token_type') || 'bearer',
      user: userData.user,
    } as Session;
  } catch {
    return null;
  }
}

/** Create a fresh confirmed user via the admin API (signUp is captcha-gated). */
export async function createDisposableSession(email: string, fullName: string): Promise<Session> {
  const admin = adminClient();
  if (!admin) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required to create disposable E2E users (captcha blocks signUp).');
  }
  const { error } = await admin.auth.admin.createUser({
    email,
    password: TEST_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  const s = await sessionViaMagicLink(email);
  if (!s) throw new Error(`Magic-link session capture failed for ${email}`);
  await supabase.auth.setSession(s);
  return s;
}

export async function ensureSession(): Promise<Session> {
  if (!session) {
    session = await sessionViaMagicLink(TEST_EMAIL);
    if (session) {
      await supabase.auth.setSession(session);
    } else {
      const res = await signInWithRetry();
      if (res.error) throw res.error;
      session = res.data.session;
    }
  }
  if (!session) throw new Error('The E2E account did not return an authentication session.');

  const { data: workspaces, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('profile_id', session.user.id)
    .is('deleted_at', null)
    .limit(1);
  if (workspaceError) throw workspaceError;

  // The long-lived seeded login predates workspace bootstrap and can be
  // missing its workspace. Create a fresh test account so the database's
  // signup trigger establishes the same profile/workspace state as a real
  // signup; direct workspace inserts are intentionally not used in tests.
  if (!workspaces?.length) {
    const email = `e2e-workspace-${Date.now()}@example.com`;
    try {
      session = await createDisposableSession(email, 'E2E Workspace User');
    } catch {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: TEST_PASSWORD,
        options: { data: { full_name: 'E2E Workspace User' } },
      });
      if (error) throw error;
      session = data.session;
      if (!session) {
        const login = await signInWithRetry(email);
        if (login.error) throw login.error;
        session = login.data.session;
      }
    }
    if (!session) throw new Error('The new E2E account did not return an authentication session.');
  }
  return session;
}

// Seed the session instead of driving the login form: headless Chrome
// occasionally leaves the password POST hanging, and password sign-in is
// captcha-gated server-side. ensureSession mints via magic link when a
// service key is configured (see sessionViaMagicLink above).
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
