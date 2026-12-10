import { supabase } from '@/shared/lib/supabaseClient';
import { LoggingService } from '@/features/auth/services/LoggingService';
import { ProfileSchema } from '@/shared/validation/schemas';
import { COLUMNS } from '@/shared/utils/columns';
import type { Profile, Result } from '@/shared/types';

export class AuthService {
  static async getCurrentUser(): Promise<Result<any>> {
    try {
      // Bootstrap reads the local session (zero network): it only drives UI
      // state, and RLS + JWT verification on every query/function call is
      // the actual security boundary — a stale local session simply gets
      // zero rows back. Server-validated getUser() stays on the rare
      // self-heal paths below. This removes a ~600-900ms round trip (made
      // twice per sign-in) from every cold load.
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        return { success: false, error: new Error(error.message) };
      }
      return { success: true, data: data.session?.user ?? null };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getProfile(profileId: string): Promise<Result<Profile | null>> {
    try {
      if (!profileId) {
        return { success: true, data: null };
      }

      const { data, error } = await supabase
        .from('profiles')
        .select(COLUMNS.profiles)
        .eq('id', profileId)
        .is('deleted_at', null)
        .maybeSingle();

      // Check the error BEFORE any enrichment: an RLS/network failure must
      // never be masked as a synthesized profile.
      if (error) return { success: false, error: new Error(error.message) };
      if (data) return { success: true, data };

      // Missing profile row (pre-trigger legacy account): self-heal from the
      // server-validated auth user, awaited so a failure is never silent.
      const { data: userData } = await supabase.auth.getUser();
      const authUser = userData?.user;
      if (!authUser || authUser.id !== profileId) {
        return { success: true, data: null };
      }

      const { data: healed, error: healError } = await (supabase.from('profiles') as any)
        .upsert({
          id: profileId,
          full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Freelancer',
          email: authUser.email || '',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'id' })
        .select()
        .maybeSingle();

      if (healError) return { success: false, error: new Error(healError.message) };
      return { success: true, data: healed ?? null };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async updateProfile(profileId: string, profileData: Partial<Profile>): Promise<Result<Profile>> {
    try {
      const parsed = ProfileSchema.partial().safeParse(profileData);
      if (!parsed.success) {
        return { success: false, error: new Error(parsed.error.issues[0]?.message || 'Invalid profile data') };
      }

      const payload: Record<string, any> = {};
      if (parsed.data.full_name !== undefined) payload.full_name = parsed.data.full_name ?? null;
      if (parsed.data.email !== undefined) payload.email = parsed.data.email ?? null;
      if (parsed.data.avatar_url !== undefined) payload.avatar_url = parsed.data.avatar_url ?? null;
      payload.updated_at = new Date().toISOString();

      const { data, error } = await (supabase
        .from('profiles') as any)
        .update(payload)
        .eq('id', profileId)
        .select()
        .maybeSingle();

      if (error) return { success: false, error: new Error(error.message) };

      let savedProfile = data as Profile | null;
      if (!savedProfile) {
        // 0 rows updated (profile row missing): upsert, but return only the
        // DB row — never a client-fabricated object.
        const { data: authUserData } = await supabase.auth.getUser();
        const userEmail = parsed.data.email || authUserData?.user?.email || '';

        const { data: upsertData, error: upsertError } = await (supabase
          .from('profiles') as any)
          .upsert({ id: profileId, email: userEmail, ...payload }, { onConflict: 'id' })
          .select()
          .maybeSingle();

        if (upsertError) return { success: false, error: new Error(upsertError.message) };
        if (!upsertData) return { success: false, error: new Error('Profile could not be saved') };
        savedProfile = upsertData as Profile;
      }

      // Auth metadata mirrors the saved profile name. Sync it only after
      // the DB write succeeds, and never fail a saved profile over it.
      if (parsed.data.full_name) {
        const { error: metaError } = await supabase.auth.updateUser({
          data: { full_name: parsed.data.full_name }
        });
        if (metaError) {
          LoggingService.logWarning('profile saved but metadata sync failed', { error: metaError.message });
        }
      }

      return { success: true, data: savedProfile };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async updateEmail(email: string): Promise<Result<any>> {
    try {
      if (!email || !email.includes('@')) {
        return { success: false, error: new Error('Valid email address is required') };
      }
      const { data, error } = await supabase.auth.updateUser({ email });
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async signIn(email: string, password: string, captchaToken?: string): Promise<Result<any>> {
    try {
      if (!password) {
        return { success: false, error: new Error('Password is required') };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
        ...(captchaToken ? { options: { captchaToken } } : {}),
      });
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data: data.user };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async signUp(email: string, password: string, fullName?: string, captchaToken?: string): Promise<Result<any>> {
    try {
      if (!password) {
        return { success: false, error: new Error('Password is required') };
      }
      if (password.length < 12) {
        return { success: false, error: new Error('Password must be at least 12 characters') };
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName || email.split('@')[0] },
          ...(captchaToken ? { captchaToken } : {}),
        }
      });
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data: data.user };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async resetPassword(email: string, captchaToken?: string): Promise<Result<any>> {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset`,
        ...(captchaToken ? { captchaToken } : {}),
      });
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async updatePassword(password: string): Promise<Result<any>> {
    try {
      if (!password || password.length < 12) {
        return { success: false, error: new Error('Password must be at least 12 characters') };
      }
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async signOut(): Promise<Result<void>> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async signOutLocal(): Promise<Result<void>> {
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static onAuthChange(callback: (event: string, session: unknown) => void) {
    return supabase.auth.onAuthStateChange(callback);
  }
}
