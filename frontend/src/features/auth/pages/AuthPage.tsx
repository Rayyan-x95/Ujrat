import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { CaptchaWidget, CAPTCHA_REQUIRED } from '@/shared/ui/CaptchaWidget';
import { useToastStore } from '@/shared/hooks/useToastStore';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import { track } from '@/shared/lib/analytics';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';

const AUTH_SEO: Record<AuthPageProps['mode'], { title: string; description: string; path: string }> = {
  signin: { title: 'Sign In', description: 'Sign in to Ujrat to manage clients, invoices and zero-fee UPI payments.', path: '/login' },
  signup: { title: 'Sign Up', description: 'Create a free Ujrat workspace for GST invoicing, contracts and UPI payments.', path: '/signup' },
  forgot: { title: 'Forgot Password', description: 'Reset your Ujrat password to regain access to your workspace.', path: '/forgot' },
  reset: { title: 'Reset Password', description: 'Set a new password for your Ujrat account.', path: '/reset' },
};

export interface AuthPageProps {
  mode: 'signin' | 'signup' | 'forgot' | 'reset';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);
  
  const {
    signUp,
    signIn,
    resetPassword,
    updatePassword,
    fetchSession,
  } = useAuth();

  // Local submit state: driving the button from the global authLoading flag
  // unmounts the whole form (guestOnly route guard shows a blank loader).
  const [authLoading, setAuthLoading] = useState(false);

  // Auth form states
  const [authEmail, setAuthEmail] = useState('');
  useEffect(() => {
    const email = new URLSearchParams(window.location.search).get('email');
    if (email) setAuthEmail(email);
  }, []);
  const [authName, setAuthName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToPolicies, setAgreedToPolicies] = useState(false);

  useEffect(() => {
    setAgreedToPolicies(false);
    if (mode === 'signup') track('signup_started');
  }, [mode]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode !== 'reset' && !authEmail.trim()) {
      addToast('warning', 'Validation Warning', 'Email address is required.');
      return;
    }

    // Password validation for signup & reset
    if (mode === 'signup' || mode === 'reset') {
      // Must match AuthService (12), or the form accepts a password the
      // service then rejects with a different message.
      if (authPassword.length < 12) {
        addToast('warning', 'Weak Password', 'Password must be at least 12 characters.');
        return;
      }
      if (authPassword !== authConfirmPassword) {
        addToast('warning', 'Password Mismatch', 'Passwords do not match.');
        return;
      }
    }

    if (mode === 'signup' && !agreedToPolicies) {
      addToast('warning', 'Consent Required', 'Please accept the Terms of Service and Privacy Policy to create an account.');
      return;
    }

    if (mode !== 'reset' && CAPTCHA_REQUIRED && !captchaToken) {
      addToast('warning', 'Captcha Required', 'Please complete the captcha verification.');
      return;
    }

    try {
      if (mode === 'signup') {
        setAuthLoading(true);
        const res = await signUp(authEmail, authPassword, authName, captchaToken ?? undefined);
        if (res.success) {
          track('signup_completed');
          addToast('success', 'Account Created', 'Check your email to confirm registration or sign in.');
          void navigate('/login');
        } else {
          throw res.error;
        }
      } else if (mode === 'signin') {
        setAuthLoading(true);
        const res = await signIn(authEmail, authPassword, captchaToken ?? undefined);
        if (res.success) {
          addToast('success', 'Welcome back');
          await fetchSession();
          void navigate('/dashboard');
        } else {
          throw res.error;
        }
      } else if (mode === 'forgot') {
        setAuthLoading(true);
        const res = await resetPassword(authEmail, captchaToken ?? undefined);
        if (res.success) {
          // Turnstile tokens are single-use: a second "Send Recovery Email"
          // on the same page needs a fresh widget.
          setCaptchaToken(null);
          setCaptchaResetKey((k) => k + 1);
          addToast('success', 'Reset Email Dispatched', 'Please check your inbox for password reset instructions.');
        } else {
          throw res.error;
        }
      } else if (mode === 'reset') {
        setAuthLoading(true);
        const res = await updatePassword(authPassword);
        if (res.success) {
          addToast('success', 'Password Updated', 'Your password has been successfully updated.');
          void navigate('/login');
        } else {
          throw res.error;
        }
      }
    } catch (e) {
      // CAPTCHA tokens are single-use: force a fresh widget after any failure.
      setCaptchaToken(null);
      setCaptchaResetKey((k) => k + 1);
      const message = (e as Error).message || 'Please try again.';
      // Never surface raw auth-provider messages (account enumeration,
      // captcha wiring details) to unauthenticated visitors; raw detail
      // stays in the console/Sentry for the operator.
      console.error('[auth] Authentication failed:', message);
      const generic =
        mode === 'signin'
          ? 'Invalid email or password.'
          : mode === 'signup'
            ? 'Could not create your account. Please try again.'
            : mode === 'forgot'
              ? 'Could not send the reset email. Please try again.'
              : 'Could not update your password. Please try again.';
      addToast('error', 'Authentication Failed', generic);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="w-full min-h-[100dvh] bg-background">
      <SEOMeta title={AUTH_SEO[mode].title} description={AUTH_SEO[mode].description} canonicalPath={AUTH_SEO[mode].path} />
      <AuthLayout>
        <form onSubmit={handleAuth} className="auth-flow-form space-y-3.5" noValidate>
          {(mode === 'signin' || mode === 'signup') && (
            <div className="grid grid-cols-2 gap-1 rounded-[6px] border border-[#E6E9EF] bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => void navigate('/login')}
                className={`rounded-[4px] py-1 text-[12.5px] font-medium transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white text-[#111827] shadow-2xs font-semibold'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => void navigate('/signup')}
                className={`rounded-[4px] py-1 text-[12.5px] font-medium transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#111827] shadow-2xs font-semibold'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <div className="space-y-1">
            <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-foreground m-0 select-none">
              {mode === 'signin' && 'Sign in to your workspace'}
              {mode === 'signup' && 'Create your workspace'}
              {mode === 'forgot' && 'Reset Password'}
              {mode === 'reset' && 'Create New Password'}
            </h1>
            <p className="text-[12.5px] text-muted-foreground m-0">
              {mode === 'signin' && 'Enter your email and password to continue'}
              {mode === 'signup' && 'Start free GST invoicing and direct UPI payment tracking'}
              {mode === 'forgot' && 'Enter your email to receive recovery instructions'}
              {mode === 'reset' && 'Set a new password for your account'}
            </p>
          </div>
          
          <div className="space-y-3">
            {mode === 'signup' && (
              <Input
                label="Full Name or Business Name"
                placeholder="e.g. Acme Designs"
                value={authName}
                onChange={e => setAuthName(e.target.value)}
                autoComplete="name"
              />
            )}
            
            {mode !== 'reset' && (
              <Input
                label="Email Address"
                type="email"
                placeholder="name@yourstudio.com"
                value={authEmail}
                onChange={e => setAuthEmail(e.target.value)}
                autoComplete="email"
              />
            )}

            {mode === 'signup' ? (
              <div className="space-y-1">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-password" className="mb-1.5 block text-[12px] font-semibold text-foreground select-none tracking-[-0.005em]">Password</label>
                    <div className="relative">
                      <Input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••••••"
                        value={authPassword}
                        onChange={e => setAuthPassword(e.target.value)}
                        autoComplete="new-password"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Input
                    label="Confirm Password"
                    type="password"
                    placeholder="••••••••••••"
                    value={authConfirmPassword}
                    onChange={e => setAuthConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
                <p className="m-0 text-[11px] text-muted-foreground">
                  Must be at least 12 characters.
                </p>
              </div>
            ) : (
              <>
                {(mode === 'signin' || mode === 'reset') && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label htmlFor="auth-password" className="text-[12px] font-semibold text-foreground select-none">Password</label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                          onClick={() => void navigate('/forgot')}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••••••"
                        value={authPassword}
                        onChange={e => setAuthPassword(e.target.value)}
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'reset' && (
                  <Input
                    label="Confirm Password"
                    type="password"
                    placeholder="••••••••••••"
                    value={authConfirmPassword}
                    onChange={e => setAuthConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                )}
              </>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            {mode === 'signup' && (
              <label className="flex items-start gap-2 rounded-[6px] border border-[#E6E9EF] bg-[#F8FAFC] p-2.5 text-[11px] leading-[1.4] text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedToPolicies}
                  onChange={(e) => setAgreedToPolicies(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    to="/terms/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  , and consent to data processing for auth, GST invoicing, and UPI tracking.
                </span>
              </label>
            )}
            {mode !== 'reset' && (
              <CaptchaWidget key={captchaResetKey} onToken={setCaptchaToken} />
            )}
            <Button
              variant="primary"
              className="w-full font-semibold"
              type="submit"
              loading={authLoading}
              iconRight={<ArrowRight className="h-4 w-4" />}
            >
              {mode === 'signin' && 'Sign In'}
              {mode === 'signup' && 'Create Workspace'}
              {mode === 'forgot' && 'Send Recovery Email'}
              {mode === 'reset' && 'Update Password'}
            </Button>
          </div>
          
          {(mode === 'forgot' || mode === 'reset') && (
            <div className="text-center pt-1">
              {mode === 'forgot' && (
                <button
                  type="button"
                  className="text-[12px] text-primary hover:underline font-semibold cursor-pointer"
                  onClick={() => void navigate('/login')}
                >
                  ← Back to sign in
                </button>
              )}
              {mode === 'reset' && (
                <button
                  type="button"
                  className="text-[12px] text-primary hover:underline font-semibold cursor-pointer"
                  onClick={() => void navigate('/login')}
                >
                  Cancel
                </button>
              )}
            </div>
          )}
        </form>
      </AuthLayout>
    </div>
  );
};
