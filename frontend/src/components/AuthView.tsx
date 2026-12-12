import { FormEvent, useState } from 'react';
import { Sparkles, Ticket } from 'lucide-react';
import { apiClient } from '../api/client';
import { AuthResponse } from '../types';

interface AuthViewProps {
  onAuthSuccess: (result: AuthResponse) => void;
}

export function AuthView({ onAuthSuccess }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'login'
          ? await apiClient.login(email, password)
          : await apiClient.register(name, email, password);
      onAuthSuccess(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials(demoEmail: string, demoPass: string) {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/60 via-slate-950 to-slate-950 px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl shadow-black/50 md:grid-cols-2">
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-600 via-violet-700 to-slate-900 p-8 text-white">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              StagePass Ticketing Platform
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Book unforgettable live experiences in seconds.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-indigo-100/90">
              Browse concerts, tech conferences, sports finals, and theatre premieres with
              real-time seat availability and instant booking management.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-black/25 p-4 backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Demo Accounts (Seeded)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemoCredentials('alex@eventbook.com', 'User@123')}
                className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25 cursor-pointer"
              >
                Use Standard User
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials('admin@eventbook.com', 'Admin@123')}
                className="rounded-lg bg-amber-400/20 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/30 cursor-pointer"
              >
                Use Admin Account
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-indigo-400">
              <Ticket className="h-5 w-5" />
              <span className="text-sm font-semibold">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </span>
            </div>

            <div role="tablist" aria-label="Authentication mode" className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-sm font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-slate-300">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium text-slate-300">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Register'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
