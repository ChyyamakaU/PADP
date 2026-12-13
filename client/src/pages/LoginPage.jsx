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
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-[#FAF9F5] via-harvest-50/40 to-padp-50/70 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        {onBackToPublic && (
          <div className="mb-5">
            <button
              type="button"
              onClick={onBackToPublic}
              className="btn-secondary min-h-[42px] px-4 py-2 text-sm"
            >
              <ArrowLeft className="h-4 w-4 text-padp-600" />
              Back to PADP Public Website
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-3xl border border-[#E7E5DF] bg-white shadow-xl lg:grid lg:grid-cols-12">
          {/* Left Institutional Panel + Demo Switcher */}
          <div className="flex flex-col justify-between bg-padp-700 p-7 text-white sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25">
                  <Sprout className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">PADP</h1>
                  <p className="text-[13px] font-medium text-padp-100">
                    Plateau Agricultural Development Programme
                  </p>
                </div>
              </div>

              <p className="mt-5 text-[15px] leading-relaxed text-padp-50">
                Staff workspace for managing farmer registries, field extension visits, Women in
                Agriculture (WIA) programmes, crop advisories, and live M&amp;E reporting.
              </p>

              <div className="mt-6 rounded-2xl border border-white/15 bg-padp-800/70 p-4">
                <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-harvest-200">
                  <UserCheck className="h-4 w-4" />
                  Quick Demo Switcher
                </div>
                <p className="mt-1.5 text-[13px] text-padp-100">
                  Tap any role to autofill demo login (password:{' '}
                  <span className="font-mono font-bold text-white">PadpDemo2026!</span>).
                </p>

                <div className="mt-3 space-y-2">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.email}
                      type="button"
                      onClick={() => handleFillDemo(acct.email)}
                      className="group flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left transition hover:border-harvest-300/60 hover:bg-white/20"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{acct.label}</p>
                        <p className="truncate text-[13px] text-padp-100">{acct.scope}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-harvest-400/20 px-2.5 py-0.5 text-[12px] font-bold text-harvest-200">
                        {acct.roleBadge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-[13px] text-padp-100">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Role-based &amp; zonal access isolation enforced server-side.</span>
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
            <div>
              <span className="inline-flex items-center rounded-full bg-padp-50 px-3.5 py-1 text-[13px] font-bold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                Authorized Staff Sign-In
              </span>
              <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Sign in to the PADP Staff Portal
              </h2>
              <p className="mt-2 text-[15px] text-slate-600">
                Enter your official PADP email address and password to open your dashboard.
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

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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
                    placeholder="name@padp.demo"
                    className="input-field pl-11"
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
                    className="input-field pl-11"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full text-base">
                {submitting ? 'Signing in...' : 'Sign In to PADP Staff Portal'}
                {!submitting && <ArrowRight className="h-5 w-5" />}
              </button>
            </form>

            <p className="mt-8 border-t border-[#E7E5DF] pt-5 text-sm text-slate-500">
              PADP — Plateau Agricultural Development Programme • Plateau State, Nigeria
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
