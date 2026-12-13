import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Info,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  Signal,
  Smartphone,
  Sprout,
  Sun,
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
  { href: '#coverage', label: 'LGAs & Zones' },
  { href: '#advisories', label: 'Advisories' },
  { href: '#programmes', label: 'Programmes' },
  { href: '#ussd', label: 'Register via Phone' },
];

const HERO_IMAGE_CANDIDATES = [
  '/image/hero-farmer.jpeg',
  '/images/hero-farmer.jpg',
  '/images/hero-farmer.jpeg',
  '/image/hero-farmer.jpg',
];

const QUICK_ACTIONS = [
  {
    href: '#advisories',
    title: 'Read Crop Advisories',
    description: 'Seasonal planting advice and crop health alerts for Plateau farmers.',
    icon: Megaphone,
    accent: 'bg-padp-50 text-padp-600 ring-padp-600/15',
  },
  {
    href: '#programmes',
    title: 'View Training & WIA Programmes',
    description: 'Workshops, Women in Agriculture clinics, and demonstration plots.',
    icon: BookOpen,
    accent: 'bg-harvest-50 text-harvest-600 ring-harvest-600/20',
  },
  {
    href: '#coverage',
    title: 'Find Your Zone & LGA Office',
    description: 'See agricultural zones, LGAs covered, and extension block offices.',
    icon: MapPin,
    accent: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  },
  {
    href: '#ussd',
    title: 'Register via USSD *384*7237#',
    description: 'No smartphone or internet needed — register from any keypad phone.',
    icon: Smartphone,
    accent: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  },
];

const SERVICE_CHAIN = [
  {
    step: '1',
    title: 'State HQ',
    subtitle: 'Programme Manager & 7 Directorates',
  },
  {
    step: '2',
    title: 'Zonal Office',
    subtitle: 'ZPM & Zonal Extension Officers',
  },
  {
    step: '3',
    title: 'Block Supervision',
    subtitle: 'LGA-level Field Oversight',
  },
  {
    step: '4',
    title: 'Extension Cell',
    subtitle: 'Village Extension Agent (VEA)',
  },
  {
    step: '5',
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

  // Hero photo fallback index
  const [heroImgIdx, setHeroImgIdx] = useState(0);
  const heroImageSrc =
    heroImgIdx < HERO_IMAGE_CANDIDATES.length ? HERO_IMAGE_CANDIDATES[heroImgIdx] : null;

  // Interactive sections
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
          'Unable to load live programme updates right now. Please refresh in a moment.',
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
    return Array.from(new Set(advisories.map((a) => a.topic).filter(Boolean)));
  }, [advisories]);

  const filteredAdvisories = useMemo(() => {
    if (selectedTopic === 'ALL') return advisories;
    return advisories.filter((a) => a.topic === selectedTopic);
  }, [advisories, selectedTopic]);

  const handlePortalLinkClick = (event) => {
    event.preventDefault();
    onOpenPortal();
  };

  return (
    <div id="top" className="min-h-screen bg-[#FAF9F5] text-slate-800">
      {/* CLEAN STICKY NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#E7E5DF] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-padp-600 text-white shadow-sm">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-tight tracking-tight text-slate-900">
                PADP
              </p>
              <p className="text-[13px] font-medium text-slate-500">
                Plateau Agricultural Development Programme
              </p>
            </div>
          </a>

          {/* Desktop 5 Clean Links */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[15px] font-semibold text-slate-700 transition hover:text-padp-600"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Subtle Return button ONLY when staff user is already authenticated + Mobile Menu */}
          <div className="flex items-center gap-2.5">
            {user && (
              <button
                type="button"
                onClick={onOpenPortal}
                className="btn-secondary hidden min-h-[40px] px-3.5 py-2 text-sm sm:inline-flex"
              >
                <LayoutDashboard className="h-4 w-4 text-padp-600" />
                Return to Staff Portal
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D6D3CB] bg-white text-slate-700 hover:bg-[#FAF9F5] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E7E5DF] bg-white px-4 py-4 shadow-lg lg:hidden">
            <nav className="flex flex-col space-y-1.5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-base font-semibold text-slate-800 hover:bg-padp-50 hover:text-padp-700"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            {user && (
              <div className="mt-3 border-t border-[#E7E5DF] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPortal();
                  }}
                  className="btn-secondary w-full"
                >
                  <LayoutDashboard className="h-4 w-4 text-padp-600" />
                  Return to Staff Portal
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* SUNLIT 2-COLUMN HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E7E5DF] bg-gradient-to-br from-[#FAF9F5] via-harvest-50/50 to-padp-50/70">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Welcoming Headline & Public CTAs */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-harvest-200 bg-harvest-50 px-4 py-1.5 text-sm font-semibold text-harvest-700">
                <Sun className="h-4 w-4 text-harvest-600" />
                Plateau State, Nigeria
              </span>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Supporting Plateau Farmers Every Season
              </h1>

              <p className="mt-5 text-lg leading-relaxed text-slate-700">
                The Plateau Agricultural Development Programme (PADP) connects smallholder farmers
                across Plateau State to friendly Village Extension Agents, Women in Agriculture
                (WIA) clinics, adaptive farm research, and timely crop advisories.
              </p>

              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <a href="#advisories" className="btn-primary px-6 py-3.5 text-base">
                  Read Crop Advisories
                  <ArrowRight className="h-5 w-5" />
                </a>

                <a href="#ussd" className="btn-secondary px-6 py-3.5 text-base">
                  <Smartphone className="h-5 w-5 text-harvest-600" />
                  How to Register (USSD)
                </a>
              </div>

              {/* Quick Trust Summary */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-padp-600" />
                  Free public crop guidance
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-padp-600" />
                  Village-level extension support
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-padp-600" />
                  Works on basic keypad phones
                </span>
              </div>
            </div>

            {/* Right Column: Cheerful Farmer Photo + Floating Live Stats Card */}
            <div className="relative lg:col-span-6">
              <div className="relative overflow-hidden rounded-3xl border border-[#E7E5DF] bg-white shadow-xl">
                {heroImageSrc ? (
                  <img
                    src={heroImageSrc}
                    alt="Plateau State farmer smiling on a lush green highland farm"
                    onError={() => setHeroImgIdx((idx) => idx + 1)}
                    className="h-[340px] w-full object-cover object-center sm:h-[430px]"
                  />
                ) : (
                  <div className="flex h-[340px] flex-col items-center justify-center bg-gradient-to-br from-padp-50 via-white to-harvest-50 p-8 text-center sm:h-[430px]">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-padp-600 text-white shadow-md">
                      <Sprout className="h-10 w-10" />
                    </div>
                    <p className="mt-5 text-xl font-bold text-slate-900">
                      Growing Stronger Farms Together
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-slate-600">
                      Serving smallholder farmers, cooperatives, and Women in Agriculture groups
                      across Plateau State.
                    </p>
                  </div>
                )}

                {/* Subtle bottom gradient for clean floating card contrast */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900/45 to-transparent" />
              </div>

              {/* Floating Live Stats Card */}
              <div className="relative z-10 mx-4 -mt-12 rounded-2xl border border-[#E7E5DF] bg-white/95 p-4 shadow-lg backdrop-blur-md sm:mx-6 sm:p-5">
                <div className="grid grid-cols-3 divide-x divide-[#E7E5DF] text-center">
                  <div className="px-2">
                    <p className="text-xl font-extrabold text-padp-700 sm:text-2xl">
                      {stats ? stats.registered_farmers_count : '—'}
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-slate-600">
                      Registered Farmers
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-xl font-extrabold text-harvest-600 sm:text-2xl">
                      {stats ? `${stats.zones_count} / ${stats.lgas_count}` : '—'}
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-slate-600">
                      Zones / LGAs
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-xl font-extrabold text-padp-700 sm:text-2xl">
                      {stats ? stats.active_programmes_count : '—'}
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-slate-600">
                      Active Programmes
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACTION BAR ("What would you like to do?") */}
      <section className="py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#E7E5DF] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  What would you like to do?
                </h2>
                <p className="mt-1 text-[15px] text-slate-600">
                  Pick any option below to go straight to the information you need.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_ACTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-5 transition hover:border-padp-600/40 hover:bg-white hover:shadow-md"
                  >
                    <div>
                      <div
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ring-1 ring-inset ${item.accent}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-padp-700">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-padp-600">
                      Open section
                      <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto mb-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 rounded-2xl border border-harvest-200 bg-harvest-50 px-5 py-4 text-[15px] text-harvest-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-harvest-600" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* ABOUT PADP — VISION, MANDATE & HOW WE WORK */}
      <section id="about" className="scroll-mt-24 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex rounded-full bg-padp-50 px-3.5 py-1 text-sm font-bold text-padp-700 ring-1 ring-inset ring-padp-600/20">
              About PADP
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Vision, Mandate &amp; How We Reach Every Village
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
              The Plateau Agricultural Development Programme brings practical farming knowledge,
              adaptive field research, and Women in Agriculture programmes directly to rural
              communities.
            </p>
          </div>

          {/* Vision & Mandate Side-by-Side */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-padp-200 bg-padp-50/70 p-7">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-padp-600 text-white shadow-sm">
                  <Compass className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Our Vision</h3>
                  <p className="text-sm font-medium text-padp-700">
                    Working Institutional Statement
                  </p>
                </div>
              </div>
              <p className="mt-5 text-base leading-relaxed text-slate-700">
                A food-secure Plateau State where every smallholder farmer—across every zone,
                block, cell, and village—has timely access to practical agricultural knowledge,
                extension support, and community programmes.
              </p>
            </div>

            <div className="rounded-3xl border border-[#E7E5DF] bg-white p-7 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-harvest-50 text-harvest-600 ring-1 ring-inset ring-harvest-600/20">
                  <Target className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Core Mandate</h3>
                  <p className="text-sm font-medium text-slate-500">
                    Four Pillars of Extension Support
                  </p>
                </div>
              </div>
              <ul className="mt-5 space-y-3 text-[15px] text-slate-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-padp-600" />
                  <span>Increasing food-crop production and smallholder farmer incomes.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-padp-600" />
                  <span>Adaptive on-farm research, demo plots, and practical technology transfer.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-padp-600" />
                  <span>Village-level agricultural extension delivery through trained VEAs.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-padp-600" />
                  <span>
                    Timely agricultural information dissemination and Women in Agriculture (WIA)
                    empowerment.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* 5-Step Service Chain */}
          <div className="mt-8 rounded-3xl border border-[#E7E5DF] bg-white p-7 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">
              How PADP Reaches Every Farming Village
            </h3>
            <p className="mt-1 text-[15px] text-slate-600">
              A clear five-step chain connecting state headquarters directly to village farmers.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-5">
              {SERVICE_CHAIN.map((node, index) => (
                <div key={node.step} className="relative flex flex-col">
                  <div className="flex h-full flex-col rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-padp-600 text-sm font-bold text-white">
                      {node.step}
                    </span>
                    <p className="mt-3 text-[15px] font-bold text-slate-900">{node.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{node.subtitle}</p>
                  </div>
                  {index < SERVICE_CHAIN.length - 1 && (
                    <ChevronRight className="pointer-events-none absolute -right-3.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-padp-600 md:block" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* HQ Directorates */}
          <div className="mt-8 rounded-3xl border border-[#E7E5DF] bg-white p-7 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-padp-50 text-padp-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Headquarters Directorates ({departments.length})
                  </h3>
                  <p className="text-sm text-slate-600">
                    Specialist divisions reporting to the Programme Manager at PADP HQ.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDepartments((prev) => !prev)}
                className="btn-secondary min-h-[42px] px-4 py-2 text-sm"
              >
                {showDepartments ? (
                  <>
                    Hide Directorates
                    <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Show Directorates
                    <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {showDepartments && (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {departments.map((dept) => (
                  <div
                    key={dept.id}
                    className="rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[15px] font-bold text-slate-900">{dept.name}</h4>
                      <span className="rounded-lg bg-padp-100 px-2.5 py-0.5 font-mono text-[13px] font-bold text-padp-800">
                        {dept.code}
                      </span>
                    </div>
                    {dept.description && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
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
      <section
        id="coverage"
        className="scroll-mt-24 border-y border-[#E7E5DF] bg-white py-14 sm:py-18"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex rounded-full bg-harvest-50 px-3.5 py-1 text-sm font-bold text-harvest-700 ring-1 ring-inset ring-harvest-600/20">
              LGAs &amp; Agricultural Zones
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Find Your Zone &amp; Local Government Office
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
              Explore Plateau State&apos;s agricultural zones, zonal headquarters towns, and Local
              Government Areas (LGAs) configured in the PADP extension directory.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {loading && zones.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-60 animate-pulse rounded-3xl border border-[#E7E5DF] bg-[#FAF9F5] p-6"
                />
              ))
            ) : (
              zones.map((zone) => (
                <div
                  key={zone.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#E7E5DF] bg-[#FAF9F5] p-6 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-padp-100 px-2.5 py-1 font-mono text-[13px] font-bold text-padp-800">
                        {zone.code}
                      </span>
                      {zone.is_demo && (
                        <span className="rounded-full bg-harvest-50 px-3 py-1 text-[13px] font-semibold text-harvest-700 ring-1 ring-inset ring-harvest-600/25">
                          Demo Setup
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-slate-900">{zone.name}</h3>
                    {zone.headquarters_town && (
                      <p className="mt-1.5 flex items-center gap-2 text-[15px] text-slate-700">
                        <MapPin className="h-4 w-4 shrink-0 text-padp-600" />
                        Zonal HQ: <strong className="text-slate-900">{zone.headquarters_town}</strong>
                      </p>
                    )}

                    <div className="mt-5">
                      <p className="text-[13px] font-bold uppercase tracking-wide text-slate-500">
                        LGAs Covered
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {zone.lgas?.length > 0 ? (
                          zone.lgas.map((lga) => (
                            <span
                              key={lga}
                              className="inline-flex rounded-full bg-white px-3.5 py-1 text-sm font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/25"
                            >
                              {lga}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-slate-500">LGAs pending assignment</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#E7E5DF] pt-4 text-sm font-semibold text-slate-700">
                    <span>{zone.blocks_count} Extension Blocks</span>
                    <span>{zone.cells_count} Extension Cells</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-7 flex items-start gap-3.5 rounded-2xl border border-padp-200 bg-padp-50/70 p-5 text-[15px] text-slate-800">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-padp-600" />
            <p className="leading-relaxed">
              PADP serves farming communities across all <strong>17 Local Government Areas</strong>{' '}
              of Plateau State. The zones displayed above are our working demo setup pending
              official PADP boundary sign-off — the Programme Manager can add or update LGAs,
              Blocks, and Cells directly inside the Staff Portal.
            </p>
          </div>
        </div>
      </section>

      {/* AGRICULTURAL INFORMATION CENTRE — LIVE ADVISORIES */}
      <section id="advisories" className="scroll-mt-24 py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full bg-padp-50 px-3.5 py-1 text-sm font-bold text-padp-700 ring-1 ring-inset ring-padp-600/20">
                Agricultural Information Centre
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Latest Farmer Advisories &amp; Crop Alerts
              </h2>
              <p className="mt-2.5 text-base text-slate-600 sm:text-lg">
                Clear, verified agronomic advice published by PADP technical specialists.
              </p>
            </div>

            {advisoryTopics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTopic('ALL')}
                  className={`min-h-[42px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                    selectedTopic === 'ALL'
                      ? 'bg-padp-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 ring-1 ring-inset ring-[#D6D3CB] hover:bg-padp-50'
                  }`}
                >
                  All Topics ({advisories.length})
                </button>
                {advisoryTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className={`min-h-[42px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                      selectedTopic === topic
                        ? 'bg-padp-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 ring-1 ring-inset ring-[#D6D3CB] hover:bg-padp-50'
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
                  className="h-64 animate-pulse rounded-3xl border border-[#E7E5DF] bg-white p-6"
                />
              ))
            ) : filteredAdvisories.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-[#D6D3CB] bg-white p-12 text-center text-base text-slate-500">
                No published advisories match this topic right now.
              </div>
            ) : (
              filteredAdvisories.map((adv) => (
                <article
                  key={adv.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#E7E5DF] bg-white p-6 shadow-sm transition hover:border-padp-600/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-padp-50 px-3 py-1 text-[13px] font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                        {adv.topic}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {adv.zone_name}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900">
                      {adv.title}
                    </h3>

                    {adv.crop_focus && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-padp-700">
                        <Sprout className="h-4 w-4" />
                        Crops: {adv.crop_focus}
                      </p>
                    )}

                    <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-slate-600">
                      {adv.body}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#E7E5DF] pt-4">
                    <div className="text-[13px] text-slate-500">
                      <p className="font-semibold text-slate-700">{adv.author_title}</p>
                      <p>{formatDate(adv.published_at)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReadingAdvisory(adv)}
                      className="btn-secondary min-h-[40px] shrink-0 px-3.5 py-1.5 text-sm"
                    >
                      Read Full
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
        className="scroll-mt-24 border-y border-[#E7E5DF] bg-white py-14 sm:py-18"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex rounded-full bg-harvest-50 px-3.5 py-1 text-sm font-bold text-harvest-700 ring-1 ring-inset ring-harvest-600/20">
              Community &amp; Training Programmes
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Active &amp; Upcoming PADP Programmes
            </h2>
            <p className="mt-3 text-base text-slate-600 sm:text-lg">
              Hands-on field workshops, Women in Agriculture (WIA) processing clinics, crop
              demonstrations, and on-farm trials open to Plateau State farming communities.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading && programmes.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-3xl border border-[#E7E5DF] bg-[#FAF9F5] p-6"
                />
              ))
            ) : programmes.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-[#D6D3CB] bg-[#FAF9F5] p-12 text-center text-base text-slate-500">
                No active or upcoming programmes listed at this time.
              </div>
            ) : (
              programmes.map((prog) => (
                <div
                  key={prog.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#E7E5DF] bg-[#FAF9F5] p-6 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-padp-50 px-3 py-1 text-[13px] font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                        {CATEGORY_LABELS[prog.category] || prog.category}
                      </span>
                      <StatusBadge value={prog.status} />
                    </div>

                    <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900">
                      {prog.title}
                    </h3>

                    {prog.description && (
                      <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
                        {prog.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 space-y-2 border-t border-[#E7E5DF] pt-4 text-sm text-slate-600">
                    <p className="flex items-center gap-2 font-medium">
                      <MapPin className="h-4 w-4 text-padp-600" />
                      Scope: <strong className="text-slate-900">{prog.zone_name}</strong>
                    </p>
                    {prog.department_name && (
                      <p className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-slate-400" />
                        Lead Unit: {prog.department_name}
                      </p>
                    )}
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      Starts: {formatDate(prog.start_date)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-padp-200 bg-padp-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-padp-600" />
              <p className="text-[15px] font-medium text-slate-800">
                Contact your Cell Village Extension Agent (VEA) or dial{' '}
                <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono font-bold text-padp-800 ring-1 ring-padp-200">
                  *384*7237#
                </span>{' '}
                to learn how to participate.
              </p>
            </div>
            <a href="#ussd" className="btn-primary shrink-0 text-sm">
              See USSD Steps
            </a>
          </div>
        </div>
      </section>

      {/* USSD RURAL ACCESS GUIDE — TRANSPARENT DEMO SHORTCODE + MODERN DIALOG PREVIEW */}
      <section id="ussd" className="scroll-mt-24 py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-[#E7E5DF] bg-white shadow-lg lg:grid lg:grid-cols-12">
            <div className="p-7 sm:p-10 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-50 px-3.5 py-1.5 text-[13px] font-bold text-harvest-700 ring-1 ring-inset ring-harvest-600/25">
                  <Phone className="h-3.5 w-3.5 text-harvest-600" />
                  Demo Shortcode • Ready for MTN/Airtel Activation via Africa&apos;s Talking
                </span>
              </div>

              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                No Smartphone? No Internet? Register with{' '}
                <span className="font-mono text-padp-700">*384*7237#</span>
              </h2>

              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Our interactive simulator runs the live PADP USSD backend engine today, and will
                work offline on any GSM phone as soon as PADP activates its live telecom shortcode.
              </p>

              <div className="mt-7 space-y-4">
                <div className="flex items-start gap-4 rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-padp-600 text-base font-bold text-white">
                    1
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Dial *384*7237# on Any Basic Phone
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      Open the normal call dialer on any keypad or smartphone — no internet bundle
                      or mobile app is required.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-padp-600 text-base font-bold text-white">
                    2
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Choose a Service (1 to 4)
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      Reply <strong>1</strong> to Register as a Farmer, <strong>2</strong> to
                      Request an Extension Visit, <strong>3</strong> to Check Status, or{' '}
                      <strong>4</strong> to see Active Programmes.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-2xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-padp-600 text-base font-bold text-white">
                    3
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Get Your PADP ID &amp; Local Extension Support
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      Receive an instant <span className="font-mono font-semibold">PADP-PL-</span>{' '}
                      ID or <span className="font-mono font-semibold">QRY-</span> reference routed
                      directly to your zonal extension office.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Modern Clean White USSD Popup Preview */}
            <div className="flex items-center justify-center bg-gradient-to-br from-padp-50/80 via-[#FAF9F5] to-harvest-50/70 p-8 lg:col-span-5">
              <div className="w-full max-w-[300px] rounded-[2.25rem] border-[6px] border-slate-800 bg-slate-900 p-3 shadow-2xl">
                <div className="mx-auto mb-2.5 h-1.5 w-14 rounded-full bg-slate-700" />

                {/* Modern Phone Screen with Dimmed Wallpaper + White USSD Dialog */}
                <div className="overflow-hidden rounded-[1.5rem] bg-gradient-to-b from-slate-800 to-slate-700">
                  {/* Status Bar */}
                  <div className="flex items-center justify-between px-3.5 py-2 text-[12px] font-medium text-slate-200">
                    <span>09:41</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Signal className="h-3.5 w-3.5 text-emerald-400" />
                      <span>2G GSM</span>
                      <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                    </span>
                  </div>

                  {/* White USSD Dialog Card */}
                  <div className="px-3 pb-5 pt-3">
                    <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
                      <p className="text-[13px] font-bold text-padp-700">
                        PADP USSD • *384*7237#
                      </p>
                      <p className="mt-2.5 text-[15px] font-semibold text-slate-900">
                        Welcome to PADP (Plateau State)
                      </p>
                      <ol className="mt-2 space-y-1 text-[14px] leading-relaxed text-slate-700">
                        <li>1. Register as a Farmer</li>
                        <li>2. Request Extension Visit / Help</li>
                        <li>3. Check My Registration Status</li>
                        <li>4. Active PADP Programmes</li>
                      </ol>

                      <div className="mt-4 border-b-2 border-padp-600 pb-1 text-sm text-slate-400">
                        Enter option (1–4)...
                      </div>

                      <div className="mt-3.5 flex items-center justify-end gap-4 text-sm font-bold">
                        <span className="text-slate-500">Cancel</span>
                        <span className="text-padp-600">Send</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN INSTITUTIONAL FOOTER WITH DISCREET STAFF PORTAL LINK */}
      <footer className="border-t border-[#E7E5DF] bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-padp-600 text-white">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-white">PADP</p>
                  <p className="text-[13px] text-slate-400">
                    Plateau Agricultural Development Programme
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-400">
                Supporting smallholder farmers across Plateau State, Nigeria with modern extension
                advisory services, Women in Agriculture initiatives, adaptive research, and
                inclusive offline USSD access.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Explore PADP
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-[15px]">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-slate-400 transition hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Administration
              </h3>
              <p className="mt-3.5 text-sm leading-relaxed text-slate-400">
                Internal data management and monitoring workspace for authorized PADP personnel.
              </p>
              <a
                href="/staff"
                onClick={handlePortalLinkClick}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-white hover:decoration-white"
              >
                Staff Portal
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-slate-800 pt-6 text-[13px] leading-relaxed text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-4xl">
              <strong className="text-slate-300">Prototype / MVP Notice:</strong> This portal is an
              MVP prototype for PADP extension management and public agricultural information. Demo
              zones and sample records are shown pending official Plateau State boundary validation.
              In line with NDPA 2023 privacy rules, no personal farmer or staff contact details are
              published here.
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
              <div className="inline-flex items-center gap-2 rounded-full bg-padp-50 px-3.5 py-1.5 text-sm font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                <Sprout className="h-4 w-4" />
                Crop Focus: {readingAdvisory.crop_focus}
              </div>
            )}

            <div className="whitespace-pre-line text-base leading-relaxed text-slate-700">
              {readingAdvisory.body}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5DF] pt-4 text-sm text-slate-500">
              <span>
                Issued by:{' '}
                <strong className="text-slate-800">{readingAdvisory.author_title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReadingAdvisory(null)}
                className="btn-secondary min-h-[40px] px-4 py-1.5 text-sm"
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
