import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Lock,
  Mail,
  ShieldCheck,
  Sprout,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_ACCOUNTS = [
  {
    label: 'Programme Manager (HQ)',
    scope: 'All Plateau State Zones',
    email: 'pm@padp.demo',
    roleBadge: 'PM',
  },
  {
    label: 'Zonal Supervisor — Northern Zone',
    scope: 'Northern Zone (Demo)',
    email: 'zonal.north@padp.demo',
    roleBadge: 'Zonal',
  },
  {
    label: 'Zonal Supervisor — Central Zone',
    scope: 'Central Zone (Demo)',
    email: 'zonal.central@padp.demo',
    roleBadge: 'Zonal',
  },
  {
    label: 'Field Officer — Heipang Cell',
    scope: 'Northern › Barkin Ladi › Heipang',
    email: 'officer.heipang@padp.demo',
    roleBadge: 'VEA',
  },
];

export default function LoginPage({ onBackToPublic }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const handleFillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('PadpDemo2026!');
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-padp-950 via-padp-900 to-padp-800 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        {onBackToPublic && (
          <div className="mb-4">
            <button
              type="button"
              onClick={onBackToPublic}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to PADP Public Website
            </button>
          </div>
        )}
        <div className="overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 lg:grid lg:grid-cols-12">
          {/* Left Institutional Panel + Demo Switcher */}
          <div className="flex flex-col justify-between bg-padp-900 p-7 text-white sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-padp-600 text-white ring-1 ring-white/20">
                  <Sprout className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">PADP Digital</h1>
                  <p className="text-xs text-padp-200">Plateau State, Nigeria</p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-padp-100">
                Secure digital extension, farmer registry, Women in Agriculture (WIA) programmes,
                USSD outreach, and live M&amp;E reporting for the Plateau Agricultural Development
                Programme.
              </p>

              <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-300">
                  <UserCheck className="h-4 w-4" />
                  Quick Demo Switcher
                </div>
                <p className="mt-1 text-xs text-padp-200">
                  Click any role below to autofill demo credentials (password:{' '}
                  <span className="font-mono font-semibold text-white">PadpDemo2026!</span>).
                </p>

                <div className="mt-3 space-y-2">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.email}
                      type="button"
                      onClick={() => handleFillDemo(acct.email)}
                      className="group flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-padp-950/50 px-3 py-2.5 text-left transition hover:border-emerald-400/50 hover:bg-padp-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">{acct.label}</p>
                        <p className="truncate text-[11px] text-padp-200">{acct.scope}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 group-hover:bg-emerald-500/20">
                        {acct.roleBadge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-[11px] text-padp-200">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Role-based &amp; zonal geographic access isolation enforced server-side.</span>
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
            <div>
              <span className="inline-flex items-center rounded-full bg-padp-50 px-3 py-1 text-xs font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                Staff Portal Authentication
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your PADP account
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your official PADP email address and password to access your operational
                workspace.
              </p>
            </div>

            {error && (
              <div
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@padp.demo"
                    className="input-field pl-9"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-9"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5 text-sm"
              >
                {submitting ? 'Signing in...' : 'Sign In to PADP Digital'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-8 border-t border-slate-100 pt-5 text-xs text-slate-400">
              Plateau Agricultural Development Programme (PADP) • MVP Digital Extension Platform
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
