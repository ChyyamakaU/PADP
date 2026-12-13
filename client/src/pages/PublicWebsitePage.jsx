import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Info,
  Lock,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  ShieldCheck,
  Smartphone,
  Sprout,
  Target,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const NAV_LINKS = [
  { href: '#about', label: 'About PADP' },
  { href: '#coverage', label: 'Coverage' },
  { href: '#advisories', label: 'Advisories' },
  { href: '#programmes', label: 'Programmes' },
  { href: '#ussd', label: 'USSD' },
];

const QUICK_ACTIONS = [
  {
    href: '#advisories',
    title: 'Read Crop Advisories',
    description: 'Latest seasonal guidance and crop health alerts for Plateau farmers.',
    icon: Megaphone,
    accent: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  },
  {
    href: '#programmes',
    title: 'Training & WIA Programmes',
    description: 'Workshops, Women in Agriculture clinics, and demonstration plots.',
    icon: BookOpen,
    accent: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/15',
  },
  {
    href: '#coverage',
    title: 'Find Your Zone & LGA Office',
    description: 'View agricultural zones, LGAs covered, and extension block offices.',
    icon: MapPin,
    accent: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  },
  {
    href: '#ussd',
    title: 'Register via USSD *384*7237#',
    description: 'No smartphone or internet needed — register from any keypad phone.',
    icon: Smartphone,
    accent: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  },
];

const SERVICE_CHAIN = [
  {
    step: '01',
    title: 'State HQ',
    subtitle: 'Programme Manager & 7 Directorates',
  },
  {
    step: '02',
    title: 'Zonal Office',
    subtitle: 'ZPM & Zonal Extension Officers',
  },
  {
    step: '03',
    title: 'Block Supervision',
    subtitle: 'LGA-level Technical Oversight',
  },
  {
    step: '04',
    title: 'Extension Cell',
    subtitle: 'Village Extension Agent (VEA)',
  },
  {
    step: '05',
    title: 'Farming Communities',
    subtitle: 'Villages, WIA Groups & Farmers',
  },
];

const CATEGORY_LABELS = {
  TRAINING_WORKSHOP: 'Training Workshop',
  WIA_INITIATIVE: 'WIA Initiative',
  CROP_DEMONSTRATION: 'Crop Demo Plot',
  ON_FARM_TRIAL: 'On-Farm Trial',
  COMMUNITY_OUTREACH: 'Community Outreach',
};

function formatDate(value) {
  if (!value) return 'Upcoming';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function PublicWebsitePage({ onOpenPortal }) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive UI states
  const [showDepartments, setShowDepartments] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [readingAdvisory, setReadingAdvisory] = useState(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/public/overview');
      setOverview(data);
    } catch (err) {
      setError(
        err.message ||
          'Unable to load live programme updates right now. Please try refreshing the page.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const advisories = overview?.advisories || [];
  const programmes = overview?.programmes || [];
  const zones = overview?.zones || [];
  const departments = overview?.departments || [];
  const stats = overview?.stats || null;

  const advisoryTopics = useMemo(() => {
    const unique = Array.from(new Set(advisories.map((a) => a.topic).filter(Boolean)));
    return unique;
  }, [advisories]);

  const filteredAdvisories = useMemo(() => {
    if (selectedTopic === 'ALL') return advisories;
    return advisories.filter((a) => a.topic === selectedTopic);
  }, [advisories, selectedTopic]);

  const portalCtaLabel = user ? 'Go to Staff Portal' : 'Staff Portal Login';

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      {/* STICKY NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-padp-800 text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-slate-900">PADP Digital</p>
              <p className="text-[11px] font-medium text-slate-500">
                Plateau Agricultural Development Programme
              </p>
            </div>
          </a>

          {/* Desktop 5 Links */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-700 transition hover:text-padp-700"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop CTA + Mobile Hamburger */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenPortal}
              className="btn-primary hidden sm:inline-flex"
            >
              <Lock className="h-4 w-4" />
              {portalCtaLabel}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
            <nav className="flex flex-col space-y-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-padp-50 hover:text-padp-800"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenPortal();
                }}
                className="btn-primary w-full"
              >
                <Lock className="h-4 w-4" />
                {portalCtaLabel}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-padp-950 via-padp-900 to-padp-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-inset ring-white/15">
              <Sprout className="h-3.5 w-3.5" />
              Plateau State, Nigeria • Official Extension &amp; Information Portal (MVP)
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
              Empowering Plateau State Farmers Through Modern Agricultural Extension
            </h1>

            <p className="mt-5 text-base leading-relaxed text-padp-100 sm:text-lg">
              PADP Digital connects smallholder farmers, cooperatives, and rural communities across
              Plateau State to verified field extension agents, adaptive on-farm research, Women in
              Agriculture (WIA) programmes, and timely crop advisories.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#advisories"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-padp-900 shadow-sm transition hover:bg-padp-50"
              >
                Explore Farmer Advisories
                <ArrowRight className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={onOpenPortal}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Lock className="h-4 w-4" />
                {portalCtaLabel}
              </button>
            </div>
          </div>

          {/* Compact Live Stats Bar */}
          <div className="mt-12 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-xs">
              <p className="text-xs font-medium text-padp-200">Zones &amp; LGAs Covered</p>
              <p className="mt-1.5 text-2xl font-bold text-white">
                {stats ? `${stats.zones_count} Zones • ${stats.lgas_count} LGAs` : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-xs">
              <p className="text-xs font-medium text-padp-200">Extension Cells</p>
              <p className="mt-1.5 text-2xl font-bold text-white">
                {stats ? stats.cells_count : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-xs">
              <p className="text-xs font-medium text-padp-200">Registered Farmers</p>
              <p className="mt-1.5 text-2xl font-bold text-white">
                {stats ? stats.registered_farmers_count : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-xs">
              <p className="text-xs font-medium text-padp-200">Active Programmes</p>
              <p className="mt-1.5 text-2xl font-bold text-white">
                {stats ? stats.active_programmes_count : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACTION BAR */}
      <section className="relative z-10 -mt-6 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-7">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                What would you like to do today?
              </h2>
              <p className="text-sm text-slate-500">
                Choose a quick shortcut below to jump straight to what you need.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_ACTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-padp-600/40 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ring-1 ring-inset ${item.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-padp-800">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-padp-700">
                    Open section
                    <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* ABOUT PADP — VISION, MANDATE & HOW WE WORK */}
      <section id="about" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-padp-700">
              About PADP
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Vision, Mandate &amp; How We Serve Plateau Farmers
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              The Plateau Agricultural Development Programme bridges agricultural research and
              everyday smallholder farming through structured village-level extension delivery.
            </p>
          </div>

          {/* Vision & Mandate Side-by-Side */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-padp-200 bg-padp-50/60 p-6 sm:p-7">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-padp-700 text-white">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Our Vision</h3>
                  <p className="text-xs font-medium text-padp-800">
                    Working Institutional Statement
                  </p>
                </div>
              </div>
              <p className="mt-4 text-base leading-relaxed text-slate-700">
                A food-secure Plateau State where every smallholder farmer—across every zone,
                block, cell, and village—has timely access to practical agricultural knowledge,
                extension support, and community programmes.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Core Mandate</h3>
                  <p className="text-xs font-medium text-slate-500">
                    Four Pillars of Extension Delivery
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-padp-700" />
                  <span>Increasing food-crop production &amp; smallholder farm incomes.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-padp-700" />
                  <span>Adaptive on-farm research, demonstration plots &amp; technology transfer.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-padp-700" />
                  <span>Village-level agricultural extension delivery through trained VEAs.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-padp-700" />
                  <span>
                    Timely agricultural information dissemination &amp; Women in Agriculture (WIA)
                    empowerment.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* 5-Step Service Chain */}
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <h3 className="text-base font-bold text-slate-900">
              How PADP Reaches Every Farming Village
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              From headquarters strategy to face-to-face farm visits in rural communities.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-5">
              {SERVICE_CHAIN.map((node, index) => (
                <div key={node.step} className="relative flex flex-col">
                  <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <span className="inline-flex w-fit rounded-md bg-padp-700 px-2 py-0.5 font-mono text-xs font-bold text-white">
                      {node.step}
                    </span>
                    <p className="mt-3 text-sm font-bold text-slate-900">{node.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{node.subtitle}</p>
                  </div>
                  {index < SERVICE_CHAIN.length - 1 && (
                    <ChevronRight className="pointer-events-none absolute -right-3.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-padp-600 md:block" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* HQ Directorates Grid (Expandable) */}
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-padp-700" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Headquarters Directorates ({departments.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Specialist divisions reporting to the Programme Manager at PADP HQ.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDepartments((prev) => !prev)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {showDepartments ? (
                  <>
                    Hide Directorates
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    View All Directorates
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>

            {showDepartments && (
              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {departments.map((dept) => (
                  <div
                    key={dept.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{dept.name}</h4>
                      <span className="rounded bg-padp-100 px-2 py-0.5 font-mono text-[10px] font-bold text-padp-800">
                        {dept.code}
                      </span>
                    </div>
                    {dept.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {dept.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* COVERAGE & LOCAL GOVERNMENTS */}
      <section id="coverage" className="scroll-mt-20 border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-padp-700">
              Statewide Coverage
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Plateau State Agricultural Zones &amp; Local Governments
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Find your agricultural zone, headquarters town, and Local Government Areas (LGAs)
              currently configured in the PADP Digital extension directory.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {loading && zones.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-6"
                />
              ))
            ) : (
              zones.map((zone) => (
                <div
                  key={zone.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-6 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded bg-padp-100 px-2 py-0.5 font-mono text-xs font-bold text-padp-900">
                        {zone.code}
                      </span>
                      {zone.is_demo && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                          Demo Zone Setup
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900">{zone.name}</h3>
                    {zone.headquarters_town && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                        <MapPin className="h-4 w-4 text-padp-700" />
                        Zonal HQ: <strong className="text-slate-900">{zone.headquarters_town}</strong>
                      </p>
                    )}

                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        LGAs Covered
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {zone.lgas?.length > 0 ? (
                          zone.lgas.map((lga) => (
                            <span
                              key={lga}
                              className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-padp-900 ring-1 ring-inset ring-padp-600/20"
                            >
                              {lga}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">LGAs pending assignment</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs font-semibold text-slate-600">
                    <span>{zone.blocks_count} Extension Blocks</span>
                    <span>{zone.cells_count} Extension Cells</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-padp-200 bg-padp-50/70 p-4 text-sm text-padp-950">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-padp-700" />
            <p className="leading-relaxed">
              PADP serves farming communities across all <strong>17 Local Government Areas</strong>{' '}
              of Plateau State. The zones above represent our working demo setup pending official
              PADP boundary sign-off — the Programme Manager can add or update official LGAs,
              Blocks, and Cells directly inside the Staff Portal.
            </p>
          </div>
        </div>
      </section>

      {/* AGRICULTURAL INFORMATION CENTRE — LIVE ADVISORIES */}
      <section id="advisories" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-padp-700">
                Agricultural Information Centre
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Latest Farmer Advisories &amp; Seasonal Alerts
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Practical, verified agronomic and crop-health guidance published by PADP extension
                specialists.
              </p>
            </div>

            {advisoryTopics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTopic('ALL')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedTopic === 'ALL'
                      ? 'bg-padp-700 text-white'
                      : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  All Topics ({advisories.length})
                </button>
                {advisoryTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selectedTopic === topic
                        ? 'bg-padp-700 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading && advisories.length === 0 ? (
              Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                />
              ))
            ) : filteredAdvisories.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No published advisories match this topic right now.
              </div>
            ) : (
              filteredAdvisories.map((adv) => (
                <article
                  key={adv.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-padp-600/30 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-padp-50 px-2.5 py-0.5 text-xs font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                        {adv.topic}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {adv.zone_name}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold leading-snug text-slate-900">
                      {adv.title}
                    </h3>

                    {adv.crop_focus && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-padp-700">
                        <Sprout className="h-3.5 w-3.5" />
                        Crops: {adv.crop_focus}
                      </p>
                    )}

                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {adv.body}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="text-xs text-slate-500">
                      <p className="font-semibold text-slate-700">{adv.author_title}</p>
                      <p>{formatDate(adv.published_at)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReadingAdvisory(adv)}
                      className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                    >
                      Read Full Advisory
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ACTIVE PADP PROGRAMMES */}
      <section
        id="programmes"
        className="scroll-mt-20 border-y border-slate-200 bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-padp-700">
              Community &amp; Technical Initiatives
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Active &amp; Upcoming PADP Extension Programmes
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Practical field workshops, Women in Agriculture (WIA) processing clinics, crop
              demonstrations, and on-farm research trials open to Plateau State farming communities.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading && programmes.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-6"
                />
              ))
            ) : programmes.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                No active or upcoming programmes listed at this time.
              </div>
            ) : (
              programmes.map((prog) => (
                <div
                  key={prog.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-6 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-padp-50 px-2.5 py-0.5 text-xs font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                        {CATEGORY_LABELS[prog.category] || prog.category}
                      </span>
                      <StatusBadge value={prog.status} />
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold leading-snug text-slate-900">
                      {prog.title}
                    </h3>

                    {prog.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {prog.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-padp-700" />
                      Scope: <strong className="text-slate-800">{prog.zone_name}</strong>
                    </p>
                    {prog.department_name && (
                      <p className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        Lead Unit: {prog.department_name}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Starts: {formatDate(prog.start_date)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-padp-200 bg-padp-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-padp-700" />
              <p className="text-sm font-medium text-padp-950">
                Contact your Cell Village Extension Agent (VEA) or dial{' '}
                <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-padp-800 ring-1 ring-padp-200">
                  *384*7237#
                </span>{' '}
                to learn how to participate.
              </p>
            </div>
            <a href="#ussd" className="btn-primary shrink-0 text-xs">
              How to Dial *384*7237#
            </a>
          </div>
        </div>
      </section>

      {/* USSD RURAL ACCESS GUIDE */}
      <section id="ussd" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-padp-900 text-white shadow-xl lg:grid lg:grid-cols-12">
            <div className="p-7 sm:p-10 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-400/30">
                <Phone className="h-3.5 w-3.5" />
                Works on Any Basic Keypad Phone • 2G Ready
              </span>

              <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                No Smartphone? No Internet? Use USSD{' '}
                <span className="font-mono text-emerald-300">*384*7237#</span>
              </h2>

              <p className="mt-3 text-base leading-relaxed text-padp-100">
                Farmers across rural Plateau State can register with PADP, request an extension
                agent visit, check verification status, or view active programmes in seconds — with
                zero mobile data required.
              </p>

              <div className="mt-7 space-y-4">
                <div className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-extrabold text-padp-950">
                    1
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">Dial *384*7237# on Your Phone</h3>
                    <p className="mt-1 text-xs leading-relaxed text-padp-200">
                      Open the call dialer on any MTN, Airtel, Glo, or 9mobile phone — no smartphone
                      app or internet bundle needed.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-extrabold text-padp-950">
                    2
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">Choose a Service (1 to 4)</h3>
                    <p className="mt-1 text-xs leading-relaxed text-padp-200">
                      Press <strong>1</strong> to Register as a Farmer, <strong>2</strong> to
                      Request an Extension Visit / Help, <strong>3</strong> to Check Registration
                      Status, or <strong>4</strong> to see Active Programmes.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-extrabold text-padp-950">
                    3
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Receive Instant PADP Reference &amp; Local VEA Follow-Up
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-padp-200">
                      You immediately get your unique <span className="font-mono">PADP-PL-</span> ID
                      or <span className="font-mono">QRY-</span> reference, routed straight to your
                      zonal extension supervisor.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right visual handset card */}
            <div className="flex items-center justify-center bg-padp-950/70 p-8 lg:col-span-5">
              <div className="w-full max-w-xs rounded-[2rem] border-4 border-slate-700 bg-slate-900 p-4 shadow-2xl">
                <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-700" />
                <div className="rounded-xl border border-emerald-600/40 bg-[#0e2d1f] p-4 font-mono text-xs leading-relaxed text-emerald-100">
                  <p className="border-b border-emerald-500/20 pb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    USSD MENU • *384*7237#
                  </p>
                  <p className="mt-2.5 font-semibold text-white">
                    Welcome to PADP Digital (Plateau State)
                  </p>
                  <ul className="mt-2 space-y-1 text-emerald-100">
                    <li>1. Register as a Farmer</li>
                    <li>2. Request Extension Visit / Help</li>
                    <li>3. Check My Registration Status</li>
                    <li>4. Active PADP Programmes</li>
                  </ul>
                  <div className="mt-4 rounded bg-emerald-500/15 px-2.5 py-1.5 text-[11px] text-emerald-200">
                    Reply with 1, 2, 3, or 4
                  </div>
                </div>
                <p className="mt-3 text-center text-[11px] text-slate-400">
                  Staff can also test this live inside the Staff Portal USSD Simulator.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN INSTITUTIONAL FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-padp-700 text-white">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-bold text-white">PADP Digital</p>
                  <p className="text-xs text-slate-400">
                    Plateau Agricultural Development Programme
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Supporting smallholder farmers across Plateau State, Nigeria with modern extension
                advisory services, Women in Agriculture initiatives, adaptive research, and
                inclusive offline USSD access.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-slate-400 transition hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Staff Access &amp; Governance
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Authorized PADP Programme Managers, Zonal Supervisors, and Village Extension Agents
                can sign in to manage farmer records, field visits, and live M&amp;E analytics.
              </p>
              <button
                type="button"
                onClick={onOpenPortal}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-padp-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-padp-600"
              >
                <ShieldCheck className="h-4 w-4" />
                {portalCtaLabel}
              </button>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-800 pt-6 text-xs leading-relaxed text-slate-500">
            <p>
              <strong className="text-slate-400">Prototype / MVP Notice:</strong> This web portal is
              an MVP digital prototype demonstrating PADP extension management and public
              information delivery. Demo zones and sample records are displayed pending official
              PADP Plateau State boundary validation and administrative sign-off. In accordance with
              NDPA 2023 data-protection principles, no personal farmer or staff contact details are
              published on this public portal.
            </p>
          </div>
        </div>
      </footer>

      {/* Read Full Advisory Modal */}
      <Modal
        isOpen={Boolean(readingAdvisory)}
        onClose={() => setReadingAdvisory(null)}
        title={readingAdvisory?.title || 'Farmer Advisory'}
        subtitle={
          readingAdvisory
            ? `${readingAdvisory.topic} • ${readingAdvisory.zone_name} • Published ${formatDate(
                readingAdvisory.published_at,
              )}`
            : ''
        }
        size="lg"
      >
        {readingAdvisory && (
          <div className="space-y-4">
            {readingAdvisory.crop_focus && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-padp-50 px-3 py-1 text-xs font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                <Sprout className="h-3.5 w-3.5" />
                Crop Focus: {readingAdvisory.crop_focus}
              </div>
            )}

            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {readingAdvisory.body}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
              <span>
                Issued by: <strong className="text-slate-700">{readingAdvisory.author_title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReadingAdvisory(null)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Close Advisory
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
