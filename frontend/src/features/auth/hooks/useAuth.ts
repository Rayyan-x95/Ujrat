import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { useToastStore } from '@/shared/hooks/useToastStore';
import { clearPersistedQueryCache } from '@/shared/lib/queryPersistence';
import { identifyPosthog, resetPosthog } from '@/shared/lib/posthog';
import type { Result } from '@/shared/types';
import publicRoutes from '@/app/config/publicRoutes.json';

interface AuthState {
  user: User | null;
  workspaceId: string;
  profileId: string;
  authLoading: boolean;
  setAuthLoading: (v: boolean) => void;
  fetchSession: () => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (email: string, pass: string, name: string, captchaToken?: string) => Promise<Result<any>>;
  signIn: (email: string, pass: string, captchaToken?: string) => Promise<Result<any>>;
  resetPassword: (email: string, captchaToken?: string) => Promise<Result<any>>;
  updatePassword: (pass: string) => Promise<Result<any>>;
}

const AuthContext = createContext<AuthState | null>(null);

const WORKSPACE_CACHE_KEY = 'ujrat.workspaceId';
// Prerendered marketing routes share one list (publicRoutes.json); /waitlist only
// redirects, so it is deferred but never prerendered.
const DEFERRED_AUTH_PATHS = new Set([
  ...(publicRoutes as ReadonlyArray<{ path: string }>).map((route) => route.path),
  '/waitlist',
]);

// Auth/workspace services pull in the Supabase client (+ Zod schemas).
// Dynamic-import them so marketing routes don't download that chain in the
// entry bundle; app routes load it on first auth call.
const loadAuthService = () => import('@/features/auth/services/AuthService');
const loadWorkspaceService = () => import('@/features/workspace/services/WorkspaceService');

// Marketing routes: session state only drives the header CTA, so the auth
// check is deferred until idle there (see AuthProvider effect).
// The cache is keyed by user: on an account switch the previous user's
// workspace id must never drive queries, even briefly (RLS is the only
// barrier until ensureWorkspace resolves).
function readWorkspaceCache(userId: string): string {
  if (!userId) return '';
  try {
    const raw = localStorage.getItem(WORKSPACE_CACHE_KEY);
    if (!raw) return '';
    const cached = JSON.parse(raw) as { userId?: string; workspaceId?: string };
    return cached.userId === userId ? cached.workspaceId || '' : '';
  } catch {
    return '';
  }
}

function writeWorkspaceCache(userId: string, id: string) {
  try {
    if (id && userId) {
      localStorage.setItem(WORKSPACE_CACHE_KEY, JSON.stringify({ userId, workspaceId: id }));
    }
  } catch (error) {
    // Cache is best-effort; surface the cause instead of swallowing it.
    console.warn('[auth] Could not cache workspace id', error);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((state) => state.addToast);
  const [user, setUser] = useState<User | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [profileId, setProfileId] = useState<string>('');
  const [authLoading, setAuthLoading] = useState(true);
  const activeWorkspaceInitRef = useRef<Map<string, Promise<string>>>(new Map());
  const currentUserIdRef = useRef<string | null>(null);
  const authVersionRef = useRef(0);
  const prevUserIdRef = useRef<string | null>(null);
  const authInitializedRef = useRef(false);
  const isMountedRef = useRef(false);
  const mountVersionRef = useRef(0);
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const ensureWorkspace = useCallback(async (userId: string): Promise<string> => {
    if (!userId) return '';
    const inFlight = activeWorkspaceInitRef.current.get(userId);
    if (inFlight) return inFlight;

    // Fast path: a user-scoped cached workspace id renders templates
    // immediately; resolution refreshes in the background and corrects
    // state/cache if the server resolves to a different workspace.
    const cached = readWorkspaceCache(userId);
    if (cached) {
      void (async () => {
        try {
          const { WorkspaceService } = await loadWorkspaceService();
          const res = await WorkspaceService.getWorkspaces(userId);
          if (res.success && res.data.length > 0) {
            const id = res.data[0]?.id || '';
            if (id && id !== cached) {
              writeWorkspaceCache(userId, id);
              if (currentUserIdRef.current === userId) setWorkspaceId(id);
            }
          }
        } catch { /* keep cached id */ }
      })();
      return cached;
    }

    const promise = (async () => {
      try {
        const { WorkspaceService } = await loadWorkspaceService();
        const workspacesRes = await WorkspaceService.getWorkspaces(userId);
        // A failed read is not an empty workspace: creating here would
        // strand the user in a fresh workspace with no settings row.
        if (!workspacesRes.success) return '';
        if (workspacesRes.data.length > 0) {
          const id = workspacesRes.data[0]?.id || '';
          writeWorkspaceCache(userId, id);
          return id;
        }

        // NOTE: there is no `workspace_members` table (single-owner workspaces
        // keyed by workspaces.profile_id; auto-created by the
        // handle_new_user() DB trigger). Do not query it — PostgREST answers
        // 404 and spams the console. Fall straight through to the
        // get-or-create below.

        const createRes = await WorkspaceService.createWorkspace(userId, 'My Workspace');
        if (createRes.success && createRes.data) {
          writeWorkspaceCache(userId, createRes.data.id);
          return createRes.data.id;
        }
        return '';
      } catch {
        return '';
      } finally {
        activeWorkspaceInitRef.current.delete(userId);
      }
    })();

    activeWorkspaceInitRef.current.set(userId, promise);
    return promise;
  }, []);

  const fetchSession = useCallback(async () => {
    const version = authVersionRef.current;
    // Start the loading state before the async service import. The initial
    // auth event can resolve the session while this import is pending; setting
    // loading afterward would overwrite that event's completed state, then
    // this call would return stale and leave the app stuck on its loader.
    setAuthLoading(true);
    try {
      const { AuthService } = await loadAuthService();
      const res = await AuthService.getCurrentUser();
      if (version !== authVersionRef.current) return;
      if (res.success && res.data) {
        currentUserIdRef.current = res.data.id;
        setUser(res.data);
        setProfileId(res.data.id);
        setAuthLoading(false);
        const cached = readWorkspaceCache(res.data.id);
        if (cached) setWorkspaceId(cached);
        ensureWorkspace(res.data.id).then((id) => {
          if (currentUserIdRef.current === res.data?.id) setWorkspaceId(id);
        }).catch(() => {});
      } else {
        currentUserIdRef.current = null;
        setUser(null);
        setAuthLoading(false);
      }
    } catch {
      if (version !== authVersionRef.current) return;
      currentUserIdRef.current = null;
      setUser(null);
      setAuthLoading(false);
    }
  }, [ensureWorkspace]);

  useEffect(() => {
    isMountedRef.current = true;
    mountVersionRef.current += 1;
    return () => {
      isMountedRef.current = false;
      mountVersionRef.current += 1;
      subscriptionRef.current?.unsubscribe();
      subscriptionRef.current = null;
      authInitializedRef.current = false;
    };
  }, []);

  useEffect(() => {
    // Pages serves prerendered routes with a trailing slash (/pricing/);
    // publicRoutes.json lists them without one.
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const isPortalOrPrint = location.pathname.startsWith('/portal/');
    if (DEFERRED_AUTH_PATHS.has(pathname) || isPortalOrPrint) {
      if (!authInitializedRef.current) setAuthLoading(false);
      return;
    }
    if (authInitializedRef.current) return;
    authInitializedRef.current = true;
    const mountVersion = mountVersionRef.current;
    // Password recovery lands directly on /reset (see AuthService
    // redirectTo); the PASSWORD_RECOVERY event below routes there. The old
    // hash-peek at this layer raced supabase-js hash parsing and could drop
    // the tokens on the guest-only /login route.
    const initAuth = async () => {
      try {
        const { AuthService } = await loadAuthService();
        if (!isMountedRef.current || mountVersionRef.current !== mountVersion) return;
        // Run initial session check
        void fetchSession();

        const { data } = AuthService.onAuthChange(async (event: string, session: unknown) => {
        if (!isMountedRef.current) return;
        if (event === 'PASSWORD_RECOVERY') {
          if (addToast) {
            addToast('info', 'Recovery Mode Activated', 'Please enter your new workspace password.');
          }
          void navigate('/reset', { replace: true });
        }
        const typedSession = session as { user: User } | null;
        // Token refreshes happen hourly; never flip the whole app into its
        // loading gate (or re-resolve the workspace) for one.
        if (event === 'TOKEN_REFRESHED' && typedSession?.user) {
          setUser(typedSession.user);
          setProfileId(typedSession.user.id);
          prevUserIdRef.current = typedSession.user.id;
          return;
        }
        authVersionRef.current += 1;
        setAuthLoading(true);
        if (typedSession?.user) {
          if (prevUserIdRef.current && prevUserIdRef.current !== typedSession.user.id) {
            try { clearPersistedQueryCache(); } catch { /* storage unavailable */ }
            queryClient.clear();
          }
          prevUserIdRef.current = typedSession.user.id;
          currentUserIdRef.current = typedSession.user.id;
          setUser(typedSession.user);
          identifyPosthog(
            typedSession.user.id,
            typedSession.user.email ? { email: typedSession.user.email } : undefined,
          );
          setProfileId(typedSession.user.id);
          // A different user's cached workspace resolves to '' here, so an
          // account switch never carries the previous workspace into state.
          const cached = readWorkspaceCache(typedSession.user.id);
          if (isMountedRef.current) setWorkspaceId(cached);
          if (isMountedRef.current) setAuthLoading(false);
          ensureWorkspace(typedSession.user.id)
            .then((wsId) => {
              if (isMountedRef.current && currentUserIdRef.current === typedSession.user.id) setWorkspaceId(wsId);
            })
            .catch(() => {
              if (isMountedRef.current && currentUserIdRef.current === typedSession.user.id) setWorkspaceId('');
            });
          return;
        } else {
          // Session ended without the Sign Out button (revoked/expired/
          // other tab): drop persisted + in-memory caches too.
          try { clearPersistedQueryCache(); } catch { /* storage unavailable */ }
          queryClient.clear();
          resetPosthog();
          prevUserIdRef.current = null;
          currentUserIdRef.current = null;
          setUser(null);
          setWorkspaceId('');
          setProfileId('');
          if (isMountedRef.current) setAuthLoading(false);
        }
        });
        if (isMountedRef.current) subscriptionRef.current = data.subscription;
        else data.subscription.unsubscribe();
      } catch {
        authInitializedRef.current = false;
        if (isMountedRef.current) setAuthLoading(false);
      }
    };

    // Marketing, portal, and print routes defer loading the Supabase auth
    // chain. The first auth or workspace route initializes one stable listener.
    void initAuth();
  }, [location.pathname, fetchSession, navigate, addToast, ensureWorkspace, queryClient]);

  const signOut = useCallback(async () => {
    const { AuthService } = await loadAuthService();
    const res = await AuthService.signOut();
    if (!res.success) {
      const localRes = await AuthService.signOutLocal();
      if (!localRes.success) {
        addToast('error', 'Sign Out Failed', localRes.error?.message || res.error?.message || 'Could not clear the local session.');
        return;
      }
      addToast('warning', 'Signed Out On This Device', 'The server could not revoke other sessions.');
    }
    try {
      localStorage.removeItem(WORKSPACE_CACHE_KEY);
      clearPersistedQueryCache();
    } catch (error) {
      // Sign-out already succeeded server-side; only local cleanup failed.
      console.warn('[auth] Could not clear local caches on sign-out', error);
    }
    setUser(null);
    resetPosthog();
    setWorkspaceId('');
    setProfileId('');
    currentUserIdRef.current = null;
    if (res.success) addToast('info', 'Signed Out');
    void navigate('/login');
  }, [addToast, navigate]);

  const signUp = useCallback(async (email: string, pass: string, name: string, captchaToken?: string) => {
    const { AuthService } = await loadAuthService();
    return AuthService.signUp(email, pass, name, captchaToken);
  }, []);

  const signIn = useCallback(async (email: string, pass: string, captchaToken?: string) => {
    const { AuthService } = await loadAuthService();
    return AuthService.signIn(email, pass, captchaToken);
  }, []);

  const resetPassword = useCallback(async (email: string, captchaToken?: string) => {
    const { AuthService } = await loadAuthService();
    return AuthService.resetPassword(email, captchaToken);
  }, []);

  const updatePassword = useCallback(async (pass: string) => {
    const { AuthService } = await loadAuthService();
    return AuthService.updatePassword(pass);
  }, []);

  const value: AuthState = {
    user,
    workspaceId,
    profileId,
    authLoading,
    setAuthLoading,
    fetchSession,
    signOut,
    signUp,
    signIn,
    resetPassword,
    updatePassword,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}

export default useAuth;
