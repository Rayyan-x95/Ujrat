import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { AuthService } from '@/features/auth';
import { supabase } from '@/shared/lib/supabaseClient';

describe('Auth Signup Verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('successfully maps successful signup response', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' };
    vi.spyOn(supabase.auth, 'signUp').mockResolvedValue({
      data: { user: mockUser as any, session: null },
      error: null,
    });

    const signupRes = await AuthService.signUp('test@example.com', 'SecurePassword123!', 'Test User');
    expect(signupRes.success).toBe(true);
    if (signupRes.success) {
      expect(signupRes.data).toEqual(mockUser);
    }
  });

  it('handles backend signup error correctly', async () => {
    vi.spyOn(supabase.auth, 'signUp').mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'User already registered', name: 'AuthApiError', status: 400 } as any,
    });

    const signupRes = await AuthService.signUp('existing@example.com', 'SecurePassword123!', 'Existing User');
    expect(signupRes.success).toBe(false);
    if (!signupRes.success) {
      expect(signupRes.error.message).toBe('User already registered');
    }
  });

  it('caches workspace id per user and dropped the 200ms retry sleep', () => {
    const ROOT = process.cwd();
    const file = existsSync(path.join(ROOT, 'frontend/src/features/auth/hooks/useAuth.ts'))
      ? path.join(ROOT, 'frontend/src/features/auth/hooks/useAuth.ts')
      : path.join(ROOT, 'src/features/auth/hooks/useAuth.ts');
    const src = readFileSync(file, 'utf8');
    expect(src).toContain("WORKSPACE_CACHE_KEY = 'ujrat.workspaceId'");
    expect(src).toContain('localStorage.setItem(WORKSPACE_CACHE_KEY');
    // The cache must be user-scoped: an account switch never reuses the
    // previous user's workspace id.
    expect(src).toContain('function readWorkspaceCache(userId: string)');
    expect(src).toContain('cached.userId === userId');
    expect(src).not.toContain('setTimeout(resolve, 200)');
    const wsFile = existsSync(path.join(ROOT, 'frontend/src/features/workspace/services/WorkspaceService.ts'))
      ? path.join(ROOT, 'frontend/src/features/workspace/services/WorkspaceService.ts')
      : path.join(ROOT, 'src/features/workspace/services/WorkspaceService.ts');
    const wsSrc = readFileSync(wsFile, 'utf8');
    expect(wsSrc).toContain(".select('id,name,profile_id,created_at')");
  });

  it('account switch clears the persisted and in-memory query caches', () => {
    // The one place a stale workspace id could leak into another user's
    // session view: the auth-state callback must wipe both caches when the
    // incoming user differs from the previous one. (Backend-bound invariant;
    // pinned at the source like the workspace-cache test above.)
    const ROOT = process.cwd();
    const useAuthFile = existsSync(path.join(ROOT, 'frontend/src/features/auth/hooks/useAuth.ts'))
      ? path.join(ROOT, 'frontend/src/features/auth/hooks/useAuth.ts')
      : path.join(ROOT, 'src/features/auth/hooks/useAuth.ts');
    const src = readFileSync(useAuthFile, 'utf8');
    expect(src).toMatch(/prevUserIdRef\.current && prevUserIdRef\.current !== typedSession\.user\.id/);
    expect(src).toContain('clearPersistedQueryCache();');
    expect(src).toContain('queryClient.clear();');
  });

  it('getCurrentUser reads the local session for bootstrap (getSession, no network call)', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' };
    const getSessionSpy = vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: { user: mockUser } as any },
      error: null,
    });
    const getUserSpy = vi.spyOn(supabase.auth, 'getUser');

    const res = await AuthService.getCurrentUser();

    expect(res.success).toBe(true);
    if (res.success) expect(res.data).toEqual(mockUser);
    expect(getSessionSpy).toHaveBeenCalled();
    expect(getUserSpy).not.toHaveBeenCalled();
  });

  it('getCurrentUser treats a missing session as logged-out, not an error', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: null },
      error: null,
    } as any);

    const res = await AuthService.getCurrentUser();

    expect(res.success).toBe(true);
    if (res.success) expect(res.data).toBeNull();
  });

  it('rejects short passwords before invoking backend', async () => {
    const signUpSpy = vi.spyOn(supabase.auth, 'signUp').mockResolvedValue({
      data: { user: null, session: null },
      error: null,
    } as any);
    const signupRes = await AuthService.signUp('test@example.com', 'short', 'Test User');

    expect(signupRes.success).toBe(false);
    if (!signupRes.success) {
      expect(signupRes.error.message).toContain('at least 12 characters');
    }
    expect(signUpSpy).not.toHaveBeenCalled();
  });

  it('requires Terms & Privacy consent on AuthPage signup and keeps SignaturePad metadata truthful', () => {
    const ROOT = process.cwd();
    const authFile = existsSync(path.join(ROOT, 'frontend/src/features/auth/pages/AuthPage.tsx'))
      ? path.join(ROOT, 'frontend/src/features/auth/pages/AuthPage.tsx')
      : path.join(ROOT, 'src/features/auth/pages/AuthPage.tsx');
    const authSrc = readFileSync(authFile, 'utf8');
    expect(authSrc).toContain('agreedToPolicies');
    expect(authSrc).toContain('to="/terms/"');
    expect(authSrc).toContain('to="/privacy/"');

    const sigFile = existsSync(path.join(ROOT, 'frontend/src/features/portal/components/SignaturePad.tsx'))
      ? path.join(ROOT, 'frontend/src/features/portal/components/SignaturePad.tsx')
      : path.join(ROOT, 'src/features/portal/components/SignaturePad.tsx');
    const sigSrc = readFileSync(sigFile, 'utf8');
    expect(sigSrc).not.toContain('browser details');
  });
});

