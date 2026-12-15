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
    level: 'Level 1 (HQ) — HQ Admin / Programme Manager (Statewide)',
    summary:
      'Statewide read/write across all zones, Org & Audit administration, CSV export, and statewide farmer verification.',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
    accounts: [
      {
        label: 'Dr. Bitrus Gyang Pam • Programme Manager (HQ)',
        scope: 'All Plateau State Zones',
        email: 'pm@padp.demo',
      },
    ],
  },
  {
    level: 'Level 2 (Zone) — Zonal Manager / Supervisor (Zone-Scoped)',
    summary:
      'Zone-scoped farmer registration & verification/escalation, zonal programmes, zonal advisories, and zone CSV export.',
    badgeClass: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-700/20',
    accounts: [
      {
        label: 'Engr. Hauwa Danjuma • Zonal Manager (Northern)',
        scope: 'Northern Zone',
        email: 'zonal.north@padp.demo',
      },
      {
        label: 'Engr. Nankpak Goar • Zonal Supervisor (Central)',
        scope: 'Central Zone',
        email: 'zonal.central@padp.demo',
      },
    ],
  },
  {
    level: 'Level 3 (Block / LGA) — Block Extension Supervisor / BES (Block-Scoped)',
    summary:
      'Primary frontline farmer verifier (Pending → Verified) for assigned Block/LGA; reviews visits, follow-ups, queries, AI cases, and participants.',
    badgeClass: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-700/20',
    accounts: [
      {
        label: 'Mr. Dung Pam Gyang • BES-BLD (Block Supervisor)',
        scope: 'Northern › Barkin Ladi Block',
        email: 'bes.barkinladi@padp.demo',
      },
    ],
  },
  {
    level: 'Level 4 (Field / VEA) — Field Officer / VEA (Cell & Village-Scoped)',
    summary:
      'Cell-scoped farmer registration (submitted as Pending), field visits, follow-ups, queries, VEA AI cases, and attendance (cannot self-verify).',
    badgeClass: 'bg-stone-100 text-slate-800 ring-1 ring-inset ring-stone-500/20',
    accounts: [
      {
        label: 'Mrs. Talatu Dalyop • VEA-GSH (Field Officer)',
        scope: 'Northern › Barkin Ladi › Gashish Cell',
        email: 'vea.gashish@padp.demo',
      },
      {
        label: 'Chuwang Davou Dalyop • VEA-HPG (Field Officer)',
        scope: 'Northern › Barkin Ladi › Heipang Cell',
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
    <div className="flex min-h-screen flex-col justify-center bg-stone-50 px-4 py-10 sm:px-6 lg:px-8">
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

        <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
          {/* Top Brand Banner */}
          <div className="bg-padp-700 px-7 py-6 text-white sm:px-9">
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
            <div className="mt-7 pt-2">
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
                <span>4-tier hierarchical RBAC (HQ → Zone → Block → Field/VEA) &amp; geographic isolation enforced server-side.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
