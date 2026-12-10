import { useState } from 'react';
import { ArrowRight, KeyRound, Mail, Shield, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AuthPages({ mode }: { mode: 'login' | 'register' }) {
  const {
    navigate,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    requestPasswordReset,
    enterDemoWorkspace,
  } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (resetMode) {
        await requestPasswordReset(email);
        setInfoMsg('Password reset instructions have been sent if the account exists.');
      } else if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        if (name.trim().length < 2) {
          throw new Error('Please enter your full name.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await registerWithEmail(name, email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in the Firebase Console Authentication providers. Please use Google Sign-In below or enter the Demo Workspace.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setErrorMsg('');
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In could not complete.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
          {resetMode
            ? 'Reset Your Password'
            : mode === 'login'
              ? 'Sign In to FINDIT AI'
              : 'Create Your FINDIT AI Account'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mt-1.5">
          {resetMode
            ? 'Enter your account email to receive a Firebase password reset link.'
            : mode === 'login'
              ? 'Access your lost & found reports, AI match alerts, and private verifications.'
              : 'Register to report lost or found items and coordinate secure recovery.'}
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="mt-4 p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 text-sm text-green-700 dark:text-green-300"
          >
            {infoMsg}
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#18181D] text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] hover:bg-[#F4F1EA] dark:hover:bg-[#222229] transition-colors cursor-pointer disabled:opacity-60"
          >
            <UserCheck className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
            Continue with Google
          </button>
        </div>

        <div className="my-6 flex items-center gap-3 text-xs text-stone-400">
          <div className="flex-1 h-px bg-[#E7E2D8] dark:bg-[#272522]" />
          <span>or with email</span>
          <div className="flex-1 h-px bg-[#E7E2D8] dark:bg-[#272522]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!resetMode && mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Maya Chen"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-sm text-[#111114] dark:text-[#F5F2EB] focus:outline-none focus:ring-2 focus:ring-[#D4AF6A]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-sm text-[#111114] dark:text-[#F5F2EB] focus:outline-none focus:ring-2 focus:ring-[#D4AF6A]"
              />
            </div>
          </div>

          {!resetMode && (
            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-sm text-[#111114] dark:text-[#F5F2EB] focus:outline-none focus:ring-2 focus:ring-[#D4AF6A]"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setResetMode((r) => !r);
                setErrorMsg('');
                setInfoMsg('');
              }}
              className="text-[#8A6623] dark:text-[#E5C98B] hover:underline cursor-pointer"
            >
              {resetMode ? 'Back to sign in' : 'Forgot password?'}
            </button>
            <button
              type="button"
              onClick={() => navigate(mode === 'login' ? 'register' : 'login')}
              className="text-stone-600 dark:text-stone-300 hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'Need an account? Register' : 'Already registered? Sign In'}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading
              ? 'Processing...'
              : resetMode
                ? 'Send Reset Email'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Instant Demo Workspace Selector */}
      <div className="lg:col-span-5 bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#8A6623] dark:text-[#E5C98B] text-sm font-semibold">
          <Shield className="w-4 h-4" />
          <span>Interactive Demo Workspace</span>
        </div>
        <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          Explore the complete end-to-end platform immediately using sample roles with seeded
          reports, matches, verification records, and recovery workflows.
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => enterDemoWorkspace('demo-claimant')}
            className="w-full text-left p-3.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] hover:border-[#8A6623] dark:hover:border-[#D4AF6A] transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              Enter as Claimant (Maya Chen)
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Report lost items, review AI matches, submit private ownership proof.
            </div>
          </button>

          <button
            type="button"
            onClick={() => enterDemoWorkspace('demo-finder')}
            className="w-full text-left p-3.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] hover:border-[#8A6623] dark:hover:border-[#D4AF6A] transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              Enter as Finder (Liam Patel)
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Log found items with confidential custody notes and coordinate safe handover.
            </div>
          </button>

          <button
            type="button"
            onClick={() => enterDemoWorkspace('demo-admin')}
            className="w-full text-left p-3.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522] hover:border-[#8A6623] dark:hover:border-[#D4AF6A] transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              Enter as Administrator
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Review verification consistency, resolve disputes, inspect audit logs &amp; analytics.
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
