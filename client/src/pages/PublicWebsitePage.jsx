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
  ExternalLink,
  Globe,
  Handshake,
  Info,
  Landmark,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Menu,
  Smartphone,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';

const NAV_LINKS = [
  { href: '#mission', label: 'Mission' },
  { href: '#coverage', label: 'Coverage' },
  { href: '#advisories', label: 'Advisories' },
  { href: '#programmes', label: 'Programmes' },
  { href: '#ussd', label: 'USSD' },
];

const QUICK_ACTIONS = [
  {
    href: '#advisories',
    title: 'Read Crop Advisories',
    description: 'Timely seasonal advice and crop health alerts for Plateau farmers.',
    icon: Megaphone,
  },
  {
    href: '#programmes',
    title: 'Training & WIA Programmes',
    description: 'Workshops, Women in Agriculture clinics, and demonstration plots.',
    icon: BookOpen,
  },
  {
    href: '#coverage',
    title: 'Find Your Zone & LGA',
    description: 'See agricultural zones, LGAs covered, and local extension offices.',
    icon: MapPin,
  },
  {
    href: '#ussd',
    title: `Try USSD ${USSD_SERVICE_CODE}`,
    description: 'Watch or tap through our offline phone menu — no data needed.',
    icon: Smartphone,
  },
];

const INSTITUTIONAL_PARTNERS = [
  {
    name: 'Plateau State Government',
    subtitle: 'Ministry of Agriculture & Rural Development',
    icon: Landmark,
  },
  {
    name: 'Federal Government of Nigeria',
    subtitle: 'Federal Ministry of Agriculture & Food Security',
    icon: Building2,
  },
  {
    name: 'African Development Bank (AfDB)',
    subtitle: 'Agricultural Transformation & Rural Infrastructure',
    icon: Globe,
  },
  {
    name: 'Guch Agro',
    subtitle: 'Value Chain & Agribusiness Collaboration',
    icon: Handshake,
  },
  {
    name: 'Riyom & Local Government Councils',
    subtitle: 'Grassroots LGA & Village Extension Delivery',
    icon: Users,
  },
];

const PADP_DISCIPLINES = [
  {
    id: 'crops',
    name: 'Crops',
    headline: 'Modern Climate-Smart Crop Agronomy',
    description:
      'Guiding smallholder farmers across Plateau State to move from guesswork planting to structured ridge alignment, spacing, crop rotation, and timely pest scouting for Irish potato, maize, acha, and rice.',
    highlights: [
      'Contour ridge spacing and drainage layout to protect topsoil during heavy rains',
      'Early-morning field scouting and crop hygiene to prevent blight and pest spread',
      'On-farm demonstration plots where farmers learn directly beside contact farmers',
    ],
  },
  {
    id: 'livestock',
    name: 'Livestock',
    headline: 'Healthy, Productive Smallholder Livestock Systems',
    description:
      'Helping rural households shift from unmanaged free-range keeping to organized housing, hygiene, pasture stewardship, and early disease reporting for cattle, poultry, sheep, and goats.',
    highlights: [
      'Practical livestock housing ventilation, sanitation, and biosecurity routines',
      'Dry-season fodder conservation and crop-residue feeding guidance',
      'Rapid field referral when households observe signs of animal illness',
    ],
  },
  {
    id: 'agroforestry',
    name: 'Agroforestry',
    headline: 'Integrating Trees With Farms for Resilient Landscapes',
    description:
      'Supporting farming communities to protect Plateau slopes and soil health by combining productive trees, windbreaks, and soil-stabilizing vegetation alongside food-crop plots.',
    highlights: [
      'Windbreak and boundary tree planning to reduce wind and water erosion',
      'Watershed protection practices across highland and valley farmlands',
      'Long-term shade and micro-climate stewardship for sustainable yields',
    ],
  },
  {
    id: 'home-economics',
    name: 'Home & Rural Economics',
    headline: 'Women in Agriculture (WIA) & Household Value Addition',
    description:
      'Empowering women farmers and rural households to turn raw harvests into higher-value food products through hygienic processing, solar drying, grading, nutrition education, and group record-keeping.',
    highlights: [
      'Women in Agriculture (WIA) post-harvest processing and packaging clinics',
      'Household nutrition planning using locally grown Plateau staples',
      'Cooperative bookkeeping and collective market readiness training',
    ],
  },
  {
    id: 'horticulture',
    name: 'Horticulture',
    headline: 'Year-Round Highland Vegetable & Fruit Production',
    description:
      'Leveraging Plateau State’s temperate climate to help growers adopt modern nursery management, mulching, and careful harvesting for tomatoes, cabbages, carrots, green beans, and orchard crops.',
    highlights: [
      'Raised-bed layout and mulching to retain soil moisture during dry spells',
      'Gentle harvesting and sorting practices that cut post-harvest spoilage',
      'Seasonal crop scheduling to help farmers catch stronger market windows',
    ],
  },
  {
    id: 'engineering',
    name: 'Engineering',
    headline: 'Practical Land Conservation & Rural Water Management',
    description:
      'Bringing simple engineering solutions to smallholder farms—from graded furrow irrigation layouts and erosion control bunds to clean post-harvest drying structures.',
    highlights: [
      'Gravity-fed furrow grading and dry-season water conservation layouts',
      'Slope stabilization and erosion-control bunding on highland plots',
      'Guidance on hygienic post-harvest threshing and drying floors',
    ],
  },
  {
    id: 'extension',
    name: 'Extension Services Delivery',
    headline: 'Connecting Research Directly to Every Village Farmer',
    description:
      'Shifting farmers’ mindset from old practices to modern agriculture through trusted, regular Village Extension Agent (VEA) visits, farmer field days, and inclusive offline USSD support.',
    highlights: [
      'Structured State HQ → Zone → Block → Cell → Village extension chain',
      'Scheduled farm follow-ups and open support queries tracked by local VEAs',
      'Offline USSD access (*384*7237#) so non-smartphone farmers are never left behind',
    ],
  },
];

const SERVICE_CHAIN = [
  { step: '1', title: 'State HQ', subtitle: 'Programme Manager & 7 Directorates' },
  { step: '2', title: 'Zonal Office', subtitle: 'ZPM & Zonal Extension Officers' },
  { step: '3', title: 'Block Supervision', subtitle: 'LGA-level Field Oversight' },
  { step: '4', title: 'Extension Cell', subtitle: 'Village Extension Agent (VEA)' },
  { step: '5', title: 'Farming Communities', subtitle: 'Villages, WIA Groups & Farmers' },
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

function SmartPhoto({ candidates, alt, className, fallbackTitle, fallbackSubtitle, fallbackTag }) {
  const [idx, setIdx] = useState(0);
  const src = idx < candidates.length ? candidates[idx] : null;

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setIdx((prev) => prev + 1)}
        className={className}
      />
    );
  }

  return (
    <div
      className={`flex flex-col justify-between bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-8 text-white ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
          {fallbackTag || 'Plateau State Agriculture'}
        </span>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-emerald-200 ring-1 ring-white/15">
          <Sprout className="h-6 w-6" />
        </div>
      </div>
      <div className="mt-8">
        <p className="text-2xl font-semibold leading-snug text-white">{fallbackTitle}</p>
        <p className="mt-3 text-base leading-relaxed text-emerald-100">{fallbackSubtitle}</p>
      </div>
    </div>
  );
}

export default function PublicWebsitePage({ onOpenPortal }) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive section states
  const [activeDisciplineId, setActiveDisciplineId] = useState(PADP_DISCIPLINES[0].id);
  const [showDepartments, setShowDepartments] = useState(false);
  const [selectedZoneTab, setSelectedZoneTab] = useState('ALL');
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [readingAdvisory, setReadingAdvisory] = useState(null);
  const [ussdJumpRequest, setUssdJumpRequest] = useState(null);

  const handleUssdJump = (key) => {
    setUssdJumpRequest({ key, seq: Date.now() });
  };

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

  const activeDiscipline = useMemo(
    () => PADP_DISCIPLINES.find((d) => d.id === activeDisciplineId) || PADP_DISCIPLINES[0],
    [activeDisciplineId],
  );

  const advisoryTopics = useMemo(
    () => Array.from(new Set(advisories.map((a) => a.topic).filter(Boolean))),
    [advisories],
  );

  const filteredAdvisories = useMemo(() => {
    if (selectedTopic === 'ALL') return advisories;
    return advisories.filter((a) => a.topic === selectedTopic);
  }, [advisories, selectedTopic]);

  const visibleZones = useMemo(() => {
    if (selectedZoneTab === 'ALL') return zones;
    return zones.filter((z) => String(z.id) === String(selectedZoneTab));
  }, [zones, selectedZoneTab]);

  const handlePortalLinkClick = (event) => {
    event.preventDefault();
    onOpenPortal();
  };

  return (
    <div id="top" className="min-h-screen bg-white text-slate-900">
      {/* CLEAN TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xl font-bold leading-none tracking-tight text-slate-900">PADP</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Plateau Agricultural Development Programme
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-base font-medium text-slate-700 transition hover:text-emerald-700"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {user && (
              <button
                type="button"
                onClick={onOpenPortal}
                className="btn-secondary hidden min-h-[42px] px-4 py-2 text-sm sm:inline-flex"
              >
                <LayoutDashboard className="h-4 w-4 text-emerald-700" />
                Return to Staff Portal
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-50 lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-stone-200 bg-white px-5 py-4 lg:hidden">
            <nav className="flex flex-col space-y-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-base font-medium text-slate-800 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            {user && (
              <div className="mt-3 border-t border-stone-200 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPortal();
                  }}
                  className="btn-secondary w-full"
                >
                  <LayoutDashboard className="h-4 w-4 text-emerald-700" />
                  Return to Staff Portal
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* HERO SECTION — SPACIOUS, HIGH-CONTRAST, GREEN & NEUTRAL */}
      <section className="bg-gradient-to-b from-stone-50 via-white to-emerald-50/40 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Plateau State, Nigeria
              </p>

              <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
                Helping Plateau farmers move to modern agriculture.
              </h1>

              <p className="mt-6 text-lg leading-relaxed text-slate-600 sm:text-[19px]">
                PADP works directly with farming communities across Plateau State—teaching modern
                methods in crops, livestock, agroforestry, horticulture, rural economics,
                engineering, and village extension delivery.
              </p>

              <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <a href="#mission" className="btn-primary px-7 py-3.5 text-base">
                  Explore Our Mission
                  <ArrowRight className="h-5 w-5" />
                </a>

                <a href="#ussd" className="btn-secondary px-7 py-3.5 text-base">
                  <Smartphone className="h-5 w-5 text-emerald-700" />
                  Try USSD {USSD_SERVICE_CODE}
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-[15px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Free public crop advisories
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Village Extension Agents
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Works on basic keypad phones
                </span>
              </div>
            </div>

            {/* Right Farmer Photo with Clean Frame & Floating Live Counter */}
            <div className="relative lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl">
                <SmartPhoto
                  candidates={[
                    '/image/hero-farmer.jpeg',
                    '/images/hero-farmer.jpg',
                    '/images/hero-farmer.jpeg',
                    '/image/hero-farmer.jpg',
                  ]}
                  alt="Plateau State farmer smiling on a lush green farm"
                  className="h-[360px] w-full object-cover object-center sm:h-[460px]"
                  fallbackTag="Plateau State Agriculture"
                  fallbackTitle="Modern Farming Across Every Community"
                  fallbackSubtitle="Partnering with smallholder farmers, cooperatives, and Women in Agriculture groups."
                />
              </div>

              <div className="relative z-10 mx-4 -mt-12 rounded-2xl border border-stone-200 bg-white/95 p-5 shadow-lg backdrop-blur-md sm:mx-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold leading-none text-slate-900">
                        {stats ? stats.registered_farmers_count : '—'} Farmers
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Registered in live PADP directory
                      </p>
                    </div>
                  </div>
                  <div className="border-l border-stone-200 pl-5">
                    <p className="text-2xl font-bold leading-none text-emerald-800">
                      {stats ? `${stats.zones_count} Zones` : '—'}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {stats ? `${stats.lgas_count} LGAs • ${stats.cells_count} Cells` : 'Plateau State'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEEP FOREST GREEN IMPACT STRIP */}
      <section className="bg-emerald-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            <div className="border-l-2 border-emerald-500 pl-5">
              <p className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {stats ? `${stats.zones_count} / ${stats.lgas_count}` : '—'}
              </p>
              <p className="mt-1.5 text-base font-medium text-emerald-200">Zones &amp; LGAs</p>
            </div>
            <div className="border-l-2 border-emerald-500 pl-5">
              <p className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {stats ? stats.cells_count : '—'}
              </p>
              <p className="mt-1.5 text-base font-medium text-emerald-200">Extension Cells</p>
            </div>
            <div className="border-l-2 border-emerald-500 pl-5">
              <p className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {stats ? stats.registered_farmers_count : '—'}
              </p>
              <p className="mt-1.5 text-base font-medium text-emerald-200">Registered Farmers</p>
            </div>
            <div className="border-l-2 border-emerald-500 pl-5">
              <p className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {stats ? stats.active_programmes_count : '—'}
              </p>
              <p className="mt-1.5 text-base font-medium text-emerald-200">Active Programmes</p>
            </div>
          </div>
        </div>
      </section>

      {/* UNDERSTATED INSTITUTIONAL & DEVELOPMENT PARTNERS STRIP */}
      <section className="border-y border-stone-200 bg-stone-50/70 py-8" aria-label="Institutional and Development Partners">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Institutional &amp; Development Partners
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {INSTITUTIONAL_PARTNERS.map((partner) => {
              const Icon = partner.icon;
              return (
                <div
                  key={partner.name}
                  className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug text-slate-800 sm:text-[15px]">
                      {partner.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-slate-500">
                      {partner.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* QUICK ACTION BAR */}
      <section className="border-b border-stone-200 bg-stone-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Quick Access
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              What would you like to do?
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_ACTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-emerald-700/40"
                >
                  <div>
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-emerald-800">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-base font-medium text-emerald-700">
                    Open
                    <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 rounded-2xl border border-stone-300 bg-stone-50 px-5 py-4 text-base text-slate-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* AUTHENTIC PADP MISSION & INTERACTIVE 7-DISCIPLINE SWITCHER */}
      <section id="mission" className="scroll-mt-24 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Our Mission
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Shifting farmers’ mindset from old habits to modern agriculture.
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-slate-600 sm:text-lg">
                PADP teaches practical, modern farming across seven core disciplines—empowering
                Plateau State households to raise yields, protect their land, and grow stronger
                rural livelihoods.
              </p>
            </div>

            <a
              href="https://www.facebook.com/adpjos/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary shrink-0 text-base"
            >
              Follow PADP on Facebook
              <ExternalLink className="h-4 w-4 text-emerald-700" />
            </a>
          </div>

          {/* Interactive 7-Discipline Pill Switcher */}
          <div
            className="mt-10 flex flex-wrap gap-2.5"
            role="tablist"
            aria-label="PADP agricultural focus areas"
          >
            {PADP_DISCIPLINES.map((disc) => {
              const isActive = disc.id === activeDiscipline.id;
              return (
                <button
                  key={disc.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveDisciplineId(disc.id)}
                  className={`min-h-[48px] rounded-xl px-5 py-2.5 text-base font-medium transition ${
                    isActive
                      ? 'bg-emerald-700 text-white'
                      : 'border border-stone-200 bg-stone-50 text-slate-700 hover:border-emerald-700/40 hover:bg-emerald-50 hover:text-emerald-900'
                  }`}
                >
                  {disc.name}
                </button>
              );
            })}
          </div>

          {/* Active Discipline Split Editorial Card */}
          <div className="mt-8 grid grid-cols-1 items-center gap-8 rounded-3xl border border-stone-200 bg-stone-50 p-7 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Focus Area • {activeDiscipline.name}
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {activeDiscipline.headline}
              </h3>
              <p className="mt-4 text-[17px] leading-relaxed text-slate-600">
                {activeDiscipline.description}
              </p>

              <ul className="mt-6 space-y-3.5 text-[17px] text-slate-800">
                {activeDiscipline.highlights.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-700" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <SmartPhoto
                  candidates={[
                    '/images/extension-visit.jpg',
                    '/images/extension-visit.jpeg',
                    '/image/extension-visit.jpeg',
                    '/image/extension-visit.jpg',
                  ]}
                  alt="PADP field extension officers working with Plateau farmers"
                  className="h-[320px] w-full object-cover object-center sm:h-[360px]"
                  fallbackTag={activeDiscipline.name}
                  fallbackTitle="Hands-On Village Extension"
                  fallbackSubtitle="Village Extension Agents bring practical field demonstrations and modern techniques directly to Plateau State communities."
                />
              </div>
            </div>
          </div>

          {/* 5-Step Service Delivery Chain */}
          <div className="mt-12 rounded-3xl border border-stone-200 bg-white p-7 sm:p-9">
            <h3 className="text-2xl font-semibold text-slate-900">
              How PADP reaches every farming village
            </h3>
            <p className="mt-2 text-[17px] text-slate-600">
              Five connected levels link state headquarters straight to rural households.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-5">
              {SERVICE_CHAIN.map((node, index) => (
                <div key={node.step} className="relative flex flex-col">
                  <div className="flex h-full flex-col rounded-2xl border border-stone-200 bg-stone-50 p-5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 text-base font-semibold text-white">
                      {node.step}
                    </span>
                    <p className="mt-4 text-base font-semibold text-slate-900">{node.title}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                      {node.subtitle}
                    </p>
                  </div>
                  {index < SERVICE_CHAIN.length - 1 && (
                    <ChevronRight className="pointer-events-none absolute -right-3.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-emerald-700 md:block" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Expandable 7 HQ Directorates */}
          <div className="mt-6 rounded-3xl border border-stone-200 bg-stone-50 p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-700/15">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Headquarters Directorates ({departments.length})
                  </h3>
                  <p className="text-[15px] text-slate-600">
                    Specialist divisions reporting to the Programme Manager.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDepartments((prev) => !prev)}
                className="btn-secondary min-h-[44px] px-5 py-2 text-base"
              >
                {showDepartments ? (
                  <>
                    Hide Directorates
                    <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    View All {departments.length} Directorates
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
                    className="rounded-2xl border border-stone-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-semibold text-slate-900">{dept.name}</h4>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                        {dept.code}
                      </span>
                    </div>
                    {dept.description && (
                      <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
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

      {/* INTERACTIVE PLATEAU STATE COVERAGE */}
      <section id="coverage" className="scroll-mt-24 border-y border-stone-200 bg-stone-50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Coverage
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
                Agricultural zones &amp; local governments.
              </h2>
              <p className="mt-3 text-[17px] leading-relaxed text-slate-600">
                Select a zone to see its headquarters town, LGAs covered, and local extension
                blocks.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Select agricultural zone">
              <button
                type="button"
                role="tab"
                aria-selected={selectedZoneTab === 'ALL'}
                onClick={() => setSelectedZoneTab('ALL')}
                className={`min-h-[48px] rounded-xl px-5 py-2.5 text-base font-medium transition ${
                  selectedZoneTab === 'ALL'
                    ? 'bg-emerald-800 text-white'
                    : 'border border-stone-300 bg-white text-slate-700 hover:border-stone-400'
                }`}
              >
                All Zones ({zones.length})
              </button>
              {zones.map((zone) => {
                const shortName = zone.name.replace(/\s*\(Demo\)\s*/i, '');
                const active = String(selectedZoneTab) === String(zone.id);
                return (
                  <button
                    key={zone.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedZoneTab(String(zone.id))}
                    className={`min-h-[48px] rounded-xl px-5 py-2.5 text-base font-medium transition ${
                      active
                        ? 'bg-emerald-700 text-white'
                        : 'border border-stone-300 bg-white text-slate-700 hover:border-emerald-700/40 hover:text-emerald-900'
                    }`}
                  >
                    {shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`mt-10 grid grid-cols-1 gap-6 ${
              visibleZones.length === 1 ? 'max-w-3xl' : 'md:grid-cols-3'
            }`}
          >
            {loading && zones.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-3xl border border-stone-200 bg-white p-7"
                />
              ))
            ) : (
              visibleZones.map((zone) => (
                <div
                  key={zone.id}
                  className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-7 transition hover:border-stone-300"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-emerald-50 px-3 py-1 font-mono text-sm font-semibold text-emerald-800">
                        {zone.code}
                      </span>
                      {zone.is_demo && (
                        <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-medium text-slate-600">
                          Demo Setup
                        </span>
                      )}
                    </div>

                    <h3 className="mt-5 text-2xl font-semibold text-slate-900">{zone.name}</h3>
                    {zone.headquarters_town && (
                      <p className="mt-2 flex items-center gap-2 text-base text-slate-600">
                        <MapPin className="h-5 w-5 shrink-0 text-emerald-700" />
                        Zonal HQ:{' '}
                        <strong className="font-semibold text-slate-900">
                          {zone.headquarters_town}
                        </strong>
                      </p>
                    )}

                    <div className="mt-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        LGAs Covered
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {zone.lgas?.length > 0 ? (
                          zone.lgas.map((lga) => (
                            <span
                              key={lga}
                              className="inline-flex rounded-full border border-emerald-200 bg-emerald-50/70 px-4 py-1.5 text-[15px] font-medium text-emerald-900"
                            >
                              {lga}
                            </span>
                          ))
                        ) : (
                          <span className="text-base text-slate-500">LGAs pending assignment</span>
                        )}
                      </div>
                    </div>

                    {visibleZones.length === 1 && zone.blocks?.length > 0 && (
                      <div className="mt-6 border-t border-stone-200 pt-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Extension Blocks
                        </p>
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {zone.blocks.map((block) => (
                            <div
                              key={block.id}
                              className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-base"
                            >
                              <p className="font-semibold text-slate-900">{block.name} Block</p>
                              {block.lga && (
                                <p className="text-sm text-slate-600">LGA: {block.lga}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-7 flex items-center justify-between border-t border-stone-200 pt-5 text-[15px] font-semibold text-slate-700">
                    <span>{zone.blocks_count} Extension Blocks</span>
                    <span>{zone.cells_count} Extension Cells</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 text-[16px] text-slate-800 lg:col-span-7">
              <Info className="mt-1 h-5 w-5 shrink-0 text-emerald-700" />
              <p className="leading-relaxed">
                PADP serves farming communities across all{' '}
                <strong>17 Local Government Areas</strong> of Plateau State. Farmers can connect
                through their nearest Zonal Office or Cell Village Extension Agent (VEA), and
                official LGAs, Blocks, and Cells can be updated directly by the Programme Manager in
                the Staff Portal.
              </p>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl border border-stone-200 bg-white p-6 text-[15px] text-slate-800 lg:col-span-5">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  PADP Headquarters
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  PMB 2119, Dogon Dutse, Jos, Plateau State, Nigeria
                </p>
                <a
                  href="https://www.facebook.com/adpjos/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800"
                >
                  Official Facebook: @adpjos
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AGRICULTURAL INFORMATION CENTRE — LIVE ADVISORIES */}
      <section id="advisories" className="scroll-mt-24 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Advisories
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
                Latest farmer advisories &amp; field alerts.
              </h2>
              <p className="mt-3 text-[17px] leading-relaxed text-slate-600">
                Clear, verified agronomic guidance written by PADP technical specialists.
              </p>
            </div>

            {advisoryTopics.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedTopic('ALL')}
                  className={`min-h-[48px] rounded-xl px-5 py-2.5 text-base font-medium transition ${
                    selectedTopic === 'ALL'
                      ? 'bg-emerald-700 text-white'
                      : 'border border-stone-300 bg-stone-50 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  All Topics ({advisories.length})
                </button>
                {advisoryTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className={`min-h-[48px] rounded-xl px-5 py-2.5 text-base font-medium transition ${
                      selectedTopic === topic
                        ? 'bg-emerald-700 text-white'
                        : 'border border-stone-300 bg-stone-50 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading && advisories.length === 0 ? (
              Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 animate-pulse rounded-3xl border border-stone-200 bg-stone-50 p-7"
                />
              ))
            ) : filteredAdvisories.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-stone-300 bg-stone-50 p-12 text-center text-lg text-slate-500">
                No published advisories match this topic right now.
              </div>
            ) : (
              filteredAdvisories.map((adv) => (
                <article
                  key={adv.id}
                  className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-stone-50/70 p-7 transition hover:-translate-y-0.5 hover:border-emerald-700/40 hover:bg-white"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-emerald-50 px-3.5 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
                        {adv.topic}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {adv.zone_name}
                      </span>
                    </div>

                    <h3 className="mt-5 text-xl font-semibold leading-snug text-slate-900">
                      {adv.title}
                    </h3>

                    {adv.crop_focus && (
                      <p className="mt-2.5 inline-flex items-center gap-2 text-[15px] font-semibold text-emerald-700">
                        <Sprout className="h-4 w-4" />
                        Crops: {adv.crop_focus}
                      </p>
                    )}

                    <p className="mt-3 line-clamp-3 text-[17px] leading-relaxed text-slate-600">
                      {adv.body}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-stone-200 pt-5">
                    <div className="text-sm text-slate-500">
                      <p className="font-semibold text-slate-800">{adv.author_title}</p>
                      <p>{formatDate(adv.published_at)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReadingAdvisory(adv)}
                      className="btn-secondary min-h-[44px] shrink-0 px-4 py-2 text-base"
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

      {/* ACTIVE & UPCOMING PROGRAMMES */}
      <section id="programmes" className="scroll-mt-24 border-t border-stone-200 bg-stone-50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Programmes
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
                Active &amp; upcoming community programmes.
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-slate-600 sm:text-lg">
                Hands-on workshops, Women in Agriculture (WIA) clinics, crop demonstration plots,
                and on-farm research trials open to farming communities across Plateau State.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <SmartPhoto
                  candidates={[
                    '/images/plateau-harvest.jpg',
                    '/images/plateau-harvest.jpeg',
                    '/image/plateau-harvest.jpeg',
                    '/image/plateau-harvest.jpg',
                  ]}
                  alt="Fresh Plateau State highland harvest"
                  className="h-[230px] w-full object-cover object-center sm:h-[250px]"
                  fallbackTag="Plateau Harvest"
                  fallbackTitle="Irish Potato, Acha, Maize & Vegetables"
                  fallbackSubtitle="Demonstrating climate-resilient agronomy, post-harvest handling, and WIA value addition."
                />
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading && programmes.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 animate-pulse rounded-3xl border border-stone-200 bg-white p-7"
                />
              ))
            ) : programmes.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center text-lg text-slate-500">
                No active or upcoming programmes listed at this time.
              </div>
            ) : (
              programmes.map((prog) => (
                <div
                  key={prog.id}
                  className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-7 transition hover:-translate-y-0.5 hover:border-emerald-700/40"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-emerald-50 px-3.5 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
                        {CATEGORY_LABELS[prog.category] || prog.category}
                      </span>
                      <StatusBadge value={prog.status} />
                    </div>

                    <h3 className="mt-5 text-xl font-semibold leading-snug text-slate-900">
                      {prog.title}
                    </h3>

                    {prog.description && (
                      <p className="mt-3 text-[17px] leading-relaxed text-slate-600">
                        {prog.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 space-y-2.5 border-t border-stone-200 pt-5 text-[15px] text-slate-600">
                    <p className="flex items-center gap-2 font-medium">
                      <MapPin className="h-4 w-4 text-emerald-700" />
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

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Users className="mt-1 h-5 w-5 shrink-0 text-emerald-700" />
              <p className="text-[17px] font-medium text-slate-800">
                Contact your Cell Village Extension Agent (VEA) or try{' '}
                <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono font-semibold text-emerald-800 ring-1 ring-emerald-200">
                  {USSD_SERVICE_CODE}
                </span>{' '}
                below to see how farmers participate.
              </p>
            </div>
            <a href="#ussd" className="btn-primary shrink-0 text-base">
              Try USSD Phone
            </a>
          </div>
        </div>
      </section>

      {/* COMPACT, WELL-PROPORTIONED AUTO-PLAYING USSD SECTION */}
      <section id="ussd" className="scroll-mt-20 bg-white px-4 py-12 sm:px-6 lg:py-14">
        <div className="mx-auto max-w-5xl rounded-3xl bg-emerald-950 px-6 py-10 text-white sm:px-10 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Plain-English Copy + Interactive Feature Jump Pills */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Offline Phone Access
              </p>

              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:leading-[1.15]">
                No smartphone? No internet? Dial{' '}
                <span className="font-mono text-emerald-300">{USSD_SERVICE_CODE}</span>.
              </h2>

              <p className="mt-4 text-[17px] leading-relaxed text-emerald-100">
                Watch a sample farmer registration play automatically on the phone, or tap any
                option on the screen to explore.
              </p>

              {/* Feature Jump Pills neatly placed in left column to balance the phone */}
              <div className="mt-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300/90">
                  Jump directly to a feature
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {[
                    { key: '1', label: '1. Register' },
                    { key: '2', label: '2. Extension Help' },
                    { key: '3', label: '3. Check Status' },
                    { key: '4', label: '4. Programmes' },
                  ].map((feat) => (
                    <button
                      key={feat.key}
                      type="button"
                      onClick={() => handleUssdJump(feat.key)}
                      className="min-h-[46px] rounded-xl border border-emerald-400/25 bg-emerald-900/70 px-4 py-2.5 text-left text-[15px] font-medium text-emerald-50 transition hover:border-emerald-300 hover:bg-emerald-800/80"
                    >
                      {feat.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-6 text-sm text-emerald-200/75">
                Demo shortcode — ready for MTN &amp; Airtel network activation.
              </p>
            </div>

            {/* Right Column: Compact Auto-Playing + Interactive Phone */}
            <div className="flex justify-center lg:col-span-6">
              <InteractiveUssdPhone
                mode="demo"
                autoPlayDefault
                hideFeatureJumps
                jumpRequest={ussdJumpRequest}
                phoneNumber="08095550192"
                zones={zones}
                programmes={programmes}
                darkBackdrop
              />
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN INSTITUTIONAL FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-bold text-white">PADP</p>
                  <p className="text-sm text-slate-400">
                    Plateau Agricultural Development Programme
                  </p>
                </div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
                Teaching and shifting Plateau State farmers from old practices to modern agriculture
                across Crops, Livestock, Agroforestry, Home &amp; Rural Economics, Horticulture,
                Engineering, and Extension Services Delivery.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Office &amp; Contact
              </h3>
              <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-400">
                <p className="font-semibold text-white">PADP Headquarters</p>
                <p>PMB 2119, Dogon Dutse, Jos, Plateau State, Nigeria</p>
                <p className="text-slate-400">
                  Farmers can also connect through their nearest Zonal Office or Cell Village
                  Extension Agent (VEA).
                </p>
                <a
                  href="https://www.facebook.com/adpjos/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Official Facebook: @adpjos
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Explore PADP
              </h3>
              <ul className="mt-4 space-y-2.5 text-[15px]">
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
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Administration
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Internal data management and M&amp;E workspace for authorized PADP staff.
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

          <div className="mt-10 border-t border-slate-800 pt-6 text-sm leading-relaxed text-slate-400">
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
          <div className="space-y-5">
            {readingAdvisory.crop_focus && (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
                <Sprout className="h-4 w-4" />
                Crop Focus: {readingAdvisory.crop_focus}
              </div>
            )}

            <div className="whitespace-pre-line text-[17px] leading-relaxed text-slate-700">
              {readingAdvisory.body}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4 text-sm text-slate-500">
              <span>
                Issued by:{' '}
                <strong className="text-slate-800">{readingAdvisory.author_title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReadingAdvisory(null)}
                className="btn-secondary min-h-[44px] px-5 py-2 text-base"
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
