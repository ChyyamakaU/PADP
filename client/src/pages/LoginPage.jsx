import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Layers,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sprout,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_PASSWORD = 'PadpDemo2026!';

const DEMO_ROLE_CARDS = [
  {
    id: 'level-1',
    title: 'Level 1 • HQ Admin',
    pill: 'HQ Admin',
    scope: 'Jos HQ • Full Access',
    email: 'pm@padp.demo',
    icon: Building2,
  },
  {
    id: 'level-2',
    title: 'Level 2 • Zonal Manager',
    pill: 'Zonal',
    scope: 'Northern Zone • Barkin Ladi',
    email: 'zonal.north@padp.demo',
    icon: Layers,
  },
  {
    id: 'level-3',
    title: 'Level 3 • Block Supervisor',
    pill: 'Block',
    scope: 'Barkin Ladi Block • Primary Verifier',
    email: 'bes.barkinladi@padp.demo',
    icon: ShieldCheck,
  },
  {
    id: 'level-4',
    title: 'Level 4 • VEA',
    pill: 'VEA',
    scope: 'Gashish Cell • Farmer Registration',
    email: 'vea.gashish@padp.demo',
    icon: Sprout,
  },
];

export default function LoginPage({ onBackToPublic }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showManualLogin, setShowManualLogin] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingId, setDemoLoadingId] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (account) => {
    if (demoLoadingId) return;
    setError('');
    setDemoLoadingId(account.id);
    try {
      await login(account.email, DEMO_PASSWORD);
      // Auth state updates immediately; App swaps this page for the portal.
    } catch (err) {
      setError(err.message || 'One-click demo sign in failed. Please try again.');
      setDemoLoadingId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-stone-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-2xl">
        {onBackToPublic && (
          <div className="mb-5">
            <button
              type="button"
              onClick={onBackToPublic}
              className="btn-secondary min-h-[42px] border border-slate-900 px-4 py-2 text-sm hover:border-slate-900 hover:bg-slate-50 focus:border-slate-900 focus:outline-none focus:ring-0 focus:ring-offset-0 active:border-slate-900 active:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4 text-padp-600" />
              Back to PADP Public Website
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-3xl border border-slate-900 bg-white shadow-sm">
          {/* Top Brand Banner */}
          <div className="bg-padp-700 px-7 py-6 text-white sm:px-9">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-slate-900/30">
                <Sprout className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">PADP Staff Portal</h1>
                <p className="text-sm font-medium text-padp-100">
                  Plateau Agricultural Development Programme • Plateau State, Nigeria
                </p>
              </div>
            </div>
          </div>

          {/* Main Sign-In Card */}
          <div className="p-7 sm:p-9">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-[15px] text-slate-600">
                Choose a demo role below for instant access, or sign in manually with your official
                PADP email address and password.
              </p>
            </div>

            {error && (
              <div
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] text-rose-800"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* One-Click Demo Role Grid */}
            <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {DEMO_ROLE_CARDS.map((account) => {
                const Icon = account.icon;
                const isBusy = demoLoadingId === account.id;
                const isDisabled = Boolean(demoLoadingId);

                return (
                  <button
                    key={account.id}
                    type="button"
                    onClick={() => handleDemoSignIn(account)}
                    disabled={isDisabled}
                    aria-busy={isBusy}
                    className={`flex flex-col rounded-2xl border border-slate-900 bg-white p-4 text-left transition hover:border-slate-900 hover:bg-slate-50 focus:border-slate-900 focus:outline-none focus:ring-0 focus:ring-offset-0 active:border-slate-900 active:bg-slate-100 disabled:cursor-not-allowed ${
                      isBusy ? 'bg-slate-50' : ''
                    } ${isDisabled && !isBusy ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        {account.pill}
                      </span>
                    </div>

                    <p className="mt-3 text-sm font-bold text-slate-900">{account.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{account.scope}</p>

                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      {isBusy ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="h-3.5 w-3.5" />
                          <span>Sign in</span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Manual Login Toggle */}
            <button
              type="button"
              onClick={() => {
                setShowManualLogin((open) => !open);
                setError('');
              }}
              aria-expanded={showManualLogin}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-900 px-3 py-2 text-sm font-semibold text-slate-900 transition hover:border-slate-900 hover:bg-slate-50 focus:border-slate-900 focus:outline-none focus:ring-0 focus:ring-offset-0 active:border-slate-900 active:bg-slate-100"
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              <span>
                {showManualLogin
                  ? 'Hide manual email & password form'
                  : 'Sign in manually with email & password →'}
              </span>
            </button>

            {/* Standard Manual Email & Password Form */}
            {showManualLogin && (
              <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-[15px] font-semibold text-slate-800"
                  >
                    Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your PADP email address"
                      className="input-field rounded-xl border border-slate-900 pl-11 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 focus:ring-offset-0 active:border-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-[15px] font-semibold text-slate-800"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="input-field rounded-xl border border-slate-900 pl-11 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 focus:ring-offset-0 active:border-slate-900"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full border border-slate-900 text-base hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 focus:ring-offset-0 active:border-slate-900"
                >
                  {submitting ? 'Signing in...' : 'Sign In to PADP Staff Portal'}
                  {!submitting && <ArrowRight className="h-5 w-5" />}
                </button>
              </form>
            )}

            <div className="mt-5 flex items-center gap-2 text-[13px] text-slate-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-padp-600" />
              <span>
                4-tier hierarchical RBAC (HQ → Zone → Block → VEA) &amp; geographic isolation
                enforced server-side.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
