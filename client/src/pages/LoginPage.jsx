import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Lock,
  Mail,
  ShieldCheck,
  Sprout,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const HIERARCHY_DEMO_GROUPS = [
  {
    level: 'Level 1 — Programme Manager (State-wide Admin)',
    summary:
      'Full state oversight, staff management, geography setup, CSV export, and audit trail.',
    badgeClass: 'bg-padp-100 text-padp-900',
    accounts: [
      {
        label: 'Programme Manager (HQ)',
        scope: 'All Plateau State Zones',
        email: 'pm@padp.demo',
      },
    ],
  },
  {
    level: 'Level 2 — Zonal Supervisor (Assigned Zone Only)',
    summary:
      'Verify farmers in zone, publish zone advisories, create zone programmes, zone CSV export (no staff creation or other zones).',
    badgeClass: 'bg-sky-100 text-sky-900',
    accounts: [
      {
        label: 'Zonal Supervisor — Northern Zone',
        scope: 'Northern Zone (Demo)',
        email: 'zonal.north@padp.demo',
      },
      {
        label: 'Zonal Supervisor — Central Zone',
        scope: 'Central Zone (Demo)',
        email: 'zonal.central@padp.demo',
      },
    ],
  },
  {
    level: 'Level 3 — Field Extension Officer (Assigned Block/Cell Only)',
    summary:
      'Assisted farmer registration (pending review), field visits, query responses, programme enrollment (no verification, publishing, exports, or admin/logs).',
    badgeClass: 'bg-harvest-100 text-harvest-700',
    accounts: [
      {
        label: 'Field Officer — Heipang Cell',
        scope: 'Northern › Barkin Ladi › Heipang',
        email: 'officer.heipang@padp.demo',
      },
    ],
  },
];

export default function LoginPage({ onBackToPublic }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showDemoCredentials, setShowDemoCredentials] = useState(false);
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
      <div className="mx-auto w-full max-w-2xl">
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

        <div className="overflow-hidden rounded-3xl border border-[#E7E5DF] bg-white shadow-xl">
          {/* Top Brand Banner */}
          <div className="border-b border-[#E7E5DF] bg-padp-700 px-7 py-6 text-white sm:px-9">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25">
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

          {/* Main Sign-In Form */}
          <div className="p-7 sm:p-9">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-[15px] text-slate-600">
                Enter your official PADP email address and password. Role and geographic permissions
                are enforced automatically on the server.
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
                    placeholder="Enter your PADP email address"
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

            {/* Collapsed-by-Default Team Testing Credentials */}
            <div className="mt-7 border-t border-[#E7E5DF] pt-5">
              <button
                type="button"
                onClick={() => setShowDemoCredentials((open) => !open)}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] px-4 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-padp-50 hover:text-padp-800"
              >
                <span className="inline-flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-padp-600" />
                  MVP Demo Credentials (For Team Testing)
                </span>
                {showDemoCredentials ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>

              {showDemoCredentials && (
                <div className="mt-4 space-y-4 rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
                  <p className="text-[13px] text-slate-600">
                    Click any account below to fill the sign-in form (demo password:{' '}
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-slate-900 ring-1 ring-[#E7E5DF]">
                      PadpDemo2026!
                    </span>
                    ).
                  </p>

                  {HIERARCHY_DEMO_GROUPS.map((group) => (
                    <div
                      key={group.level}
                      className="rounded-xl border border-[#E7E5DF] bg-white p-4"
                    >
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-[13px] font-bold ${group.badgeClass}`}
                      >
                        {group.level}
                      </span>
                      <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                        {group.summary}
                      </p>

                      <div className="mt-3 space-y-2">
                        {group.accounts.map((acct) => (
                          <button
                            key={acct.email}
                            type="button"
                            onClick={() => handleFillDemo(acct.email)}
                            className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] px-3.5 py-2 text-left transition hover:border-padp-600/40 hover:bg-padp-50/50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {acct.label}
                              </p>
                              <p className="truncate text-[13px] text-slate-500">
                                {acct.email} • {acct.scope}
                              </p>
                            </div>
                            <span className="shrink-0 text-[13px] font-semibold text-padp-700">
                              Use
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center gap-2 text-[13px] text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-padp-600" />
                <span>3-tier hierarchical RBAC &amp; geographic isolation enforced server-side.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
