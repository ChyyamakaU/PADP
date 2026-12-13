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
  Info,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Menu,
  ShieldCheck,
  Smartphone,
  Sprout,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';

const NAV_LINKS = [
  { href: '#top', label: 'Home' },
  { href: '#mission', label: 'Mission' },
  { href: '#coverage', label: 'Coverage' },
  { href: '#advisories', label: 'Advisories' },
  { href: '#programmes', label: 'Programmes' },
];

const INSTITUTIONAL_PARTNERS = [
  {
    name: 'Plateau State',
    alt: 'Plateau State Government logo',
    logo: '/partnerLogo/plateau%20state%20government.webp',
  },
  {
    name: 'Federal Government',
    alt: 'Federal Government of Nigeria logo',
    logo: '/partnerLogo/Nigerian-Government.webp',
  },
  {
    name: 'African Development Bank',
    alt: 'African Development Bank logo',
    logo: '/partnerLogo/afdb-logo-en_1.webp',
  },
  {
    name: 'Afar Data Farm',
    alt: 'Afar Data Farm logo',
    logo: '/partnerLogo/Afar.webp',
    darkSurface: true,
  },
  {
    name: 'IITA',
    alt: 'International Institute of Tropical Agriculture (IITA) logo',
    logo: '/partnerLogo/IITA-Logo-finalll-1.png',
  },
  {
    name: 'Guch Agro',
    logo: null,
  },
  {
    name: 'Riyom & Local Government Councils',
    logo: null,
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

const INITIAL_REG_FORM = {
  full_name: '',
  phone_number: '',
  gender: 'Not Specified',
  zone_id: '',
  block_id: '',
  village_name: '',
  primary_crop: '',
  farm_size_hectares: '',
  consent_given: false,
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

  // Interactive sections
  const [activeDisciplineId, setActiveDisciplineId] = useState(PADP_DISCIPLINES[0].id);
  const [showDepartments, setShowDepartments] = useState(false);
  const [selectedZoneTab, setSelectedZoneTab] = useState('ALL');
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [readingAdvisory, setReadingAdvisory] = useState(null);
  const [ussdJumpRequest, setUssdJumpRequest] = useState(null);
  const [heroImgError, setHeroImgError] = useState(false);

  // Public Web Farmer Registration Modal
  const [registerOpen, setRegisterOpen] = useState(false);
  const [regForm, setRegForm] = useState(INITIAL_REG_FORM);
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regError, setRegError] = useState('');
  const [regReceipt, setRegReceipt] = useState(null);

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

  const selectedRegZone = useMemo(
    () => zones.find((z) => String(z.id) === String(regForm.zone_id)) || null,
    [zones, regForm.zone_id],
  );

  const openRegisterModal = () => {
    setRegError('');
    setRegReceipt(null);
    setRegForm({
      ...INITIAL_REG_FORM,
      zone_id: zones[0] ? String(zones[0].id) : '',
    });
    setRegisterOpen(true);
  };

  const handlePublicRegister = async (event) => {
    event.preventDefault();
    setRegError('');
    setRegSubmitting(true);
    try {
      const res = await api.post('/public/register', {
        full_name: regForm.full_name.trim(),
        phone_number: regForm.phone_number.trim(),
        gender: regForm.gender,
        zone_id: Number(regForm.zone_id),
        block_id: regForm.block_id ? Number(regForm.block_id) : null,
        village_name: regForm.village_name.trim(),
        primary_crop: regForm.primary_crop.trim(),
        farm_size_hectares:
          regForm.farm_size_hectares === '' ? null : Number(regForm.farm_size_hectares),
        consent_given: regForm.consent_given,
      });
      setRegReceipt(res);
      await loadOverview();
    } catch (err) {
      setRegError(err.message || 'Could not complete registration. Please check your details.');
    } finally {
      setRegSubmitting(false);
    }
  };

  const handleUssdJump = (key) => {
    setUssdJumpRequest({ key, seq: Date.now() });
  };

  const handlePortalLinkClick = (event) => {
    event.preventDefault();
    onOpenPortal();
  };

  return (
    <div id="top" className="min-h-screen bg-white text-slate-900">
      {/* CLEAN TOP NAVIGATION BAR — 5 LINKS + REGISTER CTA */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
            <img src="/favicon.svg" alt="PADP emblem" className="h-10 w-10 rounded-xl" />
            <div>
              <p className="text-xl font-bold leading-none tracking-tight text-slate-900">PADP</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Plateau Agricultural Development Programme
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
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

          <div className="flex items-center gap-2.5">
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
              onClick={openRegisterModal}
              className="btn-primary hidden min-h-[42px] px-5 py-2 text-sm sm:inline-flex"
            >
              <UserPlus className="h-4 w-4" />
              Register
            </button>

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
            <div className="mt-3 space-y-2 border-t border-stone-200 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openRegisterModal();
                }}
                className="btn-primary w-full"
              >
                <UserPlus className="h-4 w-4" />
                Register as a Farmer
              </button>
              {user && (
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
              )}
            </div>
          </div>
        )}
      </header>

      {/* FLAT INSTITUTIONAL HERO SECTION */}
      <section className="flex min-h-[calc(100vh-4.5rem)] items-center bg-stone-50">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 px-5 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              PLATEAU STATE AGRICULTURAL DEVELOPMENT PROGRAMME • JOS
            </p>

            <h1 className="mt-3 text-3xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
              Helping Plateau farmers move to modern agriculture.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              PADP connects farming communities across Plateau State with trained Village Extension
              Agents, Women in Agriculture (WIA) groups, and practical field demonstrations.
              Register online or explore timely seasonal crop advisories built for local conditions.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={openRegisterModal}
                className="btn-primary px-6 py-3 text-base"
              >
                <UserPlus className="h-5 w-5" />
                Register as a Farmer
              </button>

              <a href="#advisories" className="btn-secondary px-6 py-3 text-base">
                Read Crop Advisories
                <ArrowRight className="h-5 w-5 text-emerald-700" />
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200 pt-5 text-sm font-medium text-slate-600 lg:flex-nowrap lg:whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" aria-hidden="true" />
                Free Crop Advisories
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" aria-hidden="true" />
                Village Extension Agents
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" aria-hidden="true" />
                {USSD_SERVICE_CODE} Offline Access
              </span>
            </div>
          </div>

          {/* Right Hero Farmer Photo & Solid Flat Verified-Farmers Stat Card */}
          <div className="lg:col-span-6">
            <div className="relative">
              {!heroImgError ? (
                <img
                  src="/image/hero-farmer.jpeg"
                  alt="Plateau State farmer in the field supported by PADP agricultural extension"
                  onError={() => setHeroImgError(true)}
                  className="h-[380px] w-full rounded-2xl border border-stone-200 object-cover object-top sm:h-[420px]"
                />
              ) : (
                <div className="flex h-[380px] w-full flex-col items-center justify-center rounded-2xl border border-stone-200 bg-stone-100 p-6 text-center text-slate-500 sm:h-[420px]">
                  <Sprout className="h-10 w-10 text-emerald-700" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    Plateau State Agricultural Extension
                  </p>
                </div>
              )}

              {/* Solid White Verified-Farmers Stat Card */}
              <div className="absolute bottom-4 left-4 right-4 grid grid-cols-2 divide-x divide-stone-200 rounded-xl border border-stone-200 bg-white px-5 py-3.5 shadow-sm sm:right-auto sm:min-w-[300px]">
                <div className="pr-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    VERIFIED FARMERS
                  </p>
                  <p className="mt-1 text-2xl font-bold leading-none text-emerald-800">
                    {stats?.verified_farmers ?? stats?.total_farmers ?? 0}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">Across Plateau State</p>
                </div>
                <div className="pl-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    AGRICULTURAL ZONES
                  </p>
                  <p className="mt-1 text-2xl font-bold leading-none text-slate-900">
                    {stats?.total_zones ?? stats?.zones_count ?? 3}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Northern, Central &amp; Southern
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INSTITUTIONAL & DEVELOPMENT PARTNERS MARQUEE STRIP */}
      <section
        className="bg-stone-50 py-8 sm:py-10"
        aria-label="Institutional and Development Partners"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <p className="mb-5 text-center text-xs font-extrabold uppercase tracking-[0.14em] text-slate-900 sm:text-sm">
            Institutional &amp; Development Partners
          </p>

          <div className="partner-marquee-container overflow-hidden">
            <div className="partner-marquee-track items-center">
              {[0, 1].map((copyIndex) => (
                <div
                  key={copyIndex}
                  aria-hidden={copyIndex === 1 ? 'true' : undefined}
                  className={`flex shrink-0 items-center gap-10 pr-10 sm:gap-12 sm:pr-12 lg:gap-14 lg:pr-14 ${
                    copyIndex === 1 ? 'partner-marquee-duplicate' : ''
                  }`}
                >
                  {INSTITUTIONAL_PARTNERS.map((partner) =>
                    partner.logo ? (
                      partner.darkSurface ? (
                        <span
                          key={`${copyIndex}-${partner.name}`}
                          className="inline-flex shrink-0 items-center rounded-lg bg-slate-900 px-3.5 py-2"
                        >
                          <img
                            src={partner.logo}
                            alt={partner.alt || partner.name}
                            className="h-8 w-auto max-w-[150px] shrink-0 object-contain sm:h-9"
                          />
                        </span>
                      ) : (
                        <img
                          key={`${copyIndex}-${partner.name}`}
                          src={partner.logo}
                          alt={partner.alt || partner.name}
                          className="h-10 w-auto max-w-[160px] shrink-0 object-contain sm:h-12"
                        />
                      )
                    ) : (
                      <span
                        key={`${copyIndex}-${partner.name}`}
                        className="shrink-0 whitespace-nowrap text-sm font-semibold tracking-wide text-slate-700 sm:text-base"
                      >
                        {partner.name}
                      </span>
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACTION BAR */}
      <section className="border-b border-stone-200 bg-stone-50 py-14 sm:py-16">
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
            <button
              type="button"
              onClick={openRegisterModal}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 text-left transition hover:border-emerald-700/40"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <UserPlus className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-emerald-800">
                  Register as a Farmer
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-600">
                  Submit your farm profile online and receive your PADP reference ID.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-base font-medium text-emerald-700">
                Start registration
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </button>

            <a
              href="#advisories"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-emerald-700/40"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Megaphone className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-emerald-800">
                  Read Crop Advisories
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-600">
                  Timely seasonal advice and crop health alerts for Plateau farmers.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-base font-medium text-emerald-700">
                Open advisories
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </a>

            <a
              href="#programmes"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-emerald-700/40"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-emerald-800">
                  Training &amp; WIA Programmes
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-600">
                  Workshops, Women in Agriculture clinics, and demonstration plots.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-base font-medium text-emerald-700">
                View programmes
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </a>

            <a
              href="#coverage"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-emerald-700/40"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <MapPin className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-emerald-800">
                  Find Your Zone &amp; LGA
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-600">
                  See agricultural zones, LGAs covered, and local extension offices.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-base font-medium text-emerald-700">
                Explore coverage
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </a>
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
      <section id="mission" className="scroll-mt-24 bg-white py-20 sm:py-24">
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
              Official Facebook: @adpjos
              <ExternalLink className="h-4 w-4 text-emerald-700" />
            </a>
          </div>

          {/* Interactive 7-Discipline Switcher */}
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

          {/* Active Discipline Card — Crisp Flat Institutional Layout */}
          <div className="mt-8 grid grid-cols-1 gap-8 rounded-3xl border border-stone-200 bg-stone-50 p-7 sm:p-10 lg:grid-cols-12">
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
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Key Field Practices
              </p>
              <ul className="mt-4 space-y-3.5 text-base text-slate-800">
                {activeDiscipline.highlights.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5-Step Service Delivery Chain */}
          <div className="mt-10 rounded-3xl border border-stone-200 bg-white p-7 sm:p-9">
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
                    Specialist divisions reporting to the Programme Manager at Dogon Dutse HQ.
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
      <section
        id="coverage"
        className="scroll-mt-24 border-y border-stone-200 bg-stone-50 py-20 sm:py-24"
      >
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
                              className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-[15px] font-medium text-emerald-900"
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
            <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-base text-slate-800 lg:col-span-7">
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
      <section id="advisories" className="scroll-mt-24 bg-white py-20 sm:py-24">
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
                  className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-stone-50 p-7 transition hover:border-emerald-700/40 hover:bg-white"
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
      <section
        id="programmes"
        className="scroll-mt-24 border-t border-stone-200 bg-stone-50 py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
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

            <button
              type="button"
              onClick={openRegisterModal}
              className="btn-primary shrink-0 text-base"
            >
              <UserPlus className="h-5 w-5" />
              Register as a Farmer
            </button>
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
                  className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-7 transition hover:border-emerald-700/40"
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

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Users className="mt-1 h-5 w-5 shrink-0 text-emerald-700" />
              <p className="text-[17px] font-medium text-slate-800">
                Register online above or contact your local Village Extension Agent (VEA) to join
                upcoming workshops and demonstrations.
              </p>
            </div>
            <button
              type="button"
              onClick={openRegisterModal}
              className="btn-secondary shrink-0 text-base"
            >
              Register Online
            </button>
          </div>
        </div>
      </section>

      {/* COMPACT, FLAT SOLID-COLOR USSD SECTION FOR BASIC NON-INTERNET PHONES */}
      <section id="ussd" className="scroll-mt-20 bg-white px-4 py-12 sm:px-6 lg:py-14">
        <div className="mx-auto max-w-5xl rounded-3xl bg-emerald-950 px-6 py-10 text-white sm:px-10 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Column */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Offline Phone Access
              </p>

              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:leading-[1.15]">
                No smartphone? No internet? Dial{' '}
                <span className="font-mono text-emerald-300">{USSD_SERVICE_CODE}</span>.
              </h2>

              <p className="mt-4 text-[17px] leading-relaxed text-emerald-100">
                Built specifically for farmers using basic GSM keypad phones without internet
                access. Watch a sample registration play automatically, or tap any option to
                explore.
              </p>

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
                      className="min-h-[46px] rounded-xl border border-emerald-400/25 bg-emerald-900 px-4 py-2.5 text-left text-[15px] font-medium text-emerald-50 transition hover:border-emerald-300 hover:bg-emerald-800"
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
                <img src="/favicon.svg" alt="PADP emblem" className="h-10 w-10 rounded-xl" />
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

      {/* Public Web Farmer Registration Modal */}
      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register as a Plateau State Farmer"
        subtitle="Submit your details to join the PADP extension directory. A Zonal Supervisor or VEA will verify your registration."
        size="lg"
      >
        {regReceipt ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <h3 className="text-lg font-bold">Registration Received</h3>
              </div>

              <p className="mt-3 text-base leading-relaxed text-slate-700">
                {regReceipt.message}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-white px-5 py-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Your PADP Reference ID
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-800">
                    {regReceipt.farmer_code}
                  </p>
                </div>
                <StatusBadge value={regReceipt.verification_status || 'PENDING'} />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-stone-200 pt-4">
              <button
                type="button"
                onClick={openRegisterModal}
                className="btn-secondary min-h-[44px] px-4 py-2 text-sm"
              >
                Register Another Farmer
              </button>
              <button
                type="button"
                onClick={() => setRegisterOpen(false)}
                className="btn-primary min-h-[44px] px-5 py-2 text-sm"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePublicRegister} className="space-y-4">
            {regError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{regError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-800">Full Name *</label>
                <input
                  type="text"
                  required
                  value={regForm.full_name}
                  onChange={(e) => setRegForm((f) => ({ ...f, full_name: e.target.value }))}
                  placeholder="e.g. Musa Gyang"
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={regForm.phone_number}
                  onChange={(e) => setRegForm((f) => ({ ...f, phone_number: e.target.value }))}
                  placeholder="0803... or +234..."
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Agricultural Zone *
                </label>
                <select
                  required
                  value={regForm.zone_id}
                  onChange={(e) =>
                    setRegForm((f) => ({ ...f, zone_id: e.target.value, block_id: '' }))
                  }
                  className="input-field mt-1.5"
                >
                  <option value="">Select your zone</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  LGA / Extension Block
                </label>
                <select
                  disabled={!selectedRegZone || !selectedRegZone.blocks?.length}
                  value={regForm.block_id}
                  onChange={(e) => setRegForm((f) => ({ ...f, block_id: e.target.value }))}
                  className="input-field mt-1.5"
                >
                  <option value="">Select LGA / Block (Optional)</option>
                  {(selectedRegZone?.blocks || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.lga ? `(${b.lga} LGA)` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Village / Community *
                </label>
                <input
                  type="text"
                  required
                  value={regForm.village_name}
                  onChange={(e) => setRegForm((f) => ({ ...f, village_name: e.target.value }))}
                  placeholder="e.g. Heipang, Mangu Halle, Yelwa"
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">Gender</label>
                <select
                  value={regForm.gender}
                  onChange={(e) => setRegForm((f) => ({ ...f, gender: e.target.value }))}
                  className="input-field mt-1.5"
                >
                  <option value="Not Specified">Not Specified</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Primary Crop(s) *
                </label>
                <input
                  type="text"
                  required
                  value={regForm.primary_crop}
                  onChange={(e) => setRegForm((f) => ({ ...f, primary_crop: e.target.value }))}
                  placeholder="e.g. Irish Potato, Maize, Acha"
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Farm Size (Hectares, Optional)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={regForm.farm_size_hectares}
                  onChange={(e) =>
                    setRegForm((f) => ({ ...f, farm_size_hectares: e.target.value }))
                  }
                  placeholder="e.g. 2.0"
                  className="input-field mt-1.5"
                />
              </div>
            </div>

            {/* NDPA 2023 Explicit Consent Checkbox */}
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-700">
                <input
                  type="checkbox"
                  required
                  checked={regForm.consent_given}
                  onChange={(e) => setRegForm((f) => ({ ...f, consent_given: e.target.checked }))}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
                />
                <span>
                  <strong className="inline-flex items-center gap-1 text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" />
                    NDPA 2023 Data Consent:
                  </strong>{' '}
                  I consent to PADP securely storing my registration details solely for agricultural
                  extension visits, verification by my local Zonal Office, and programme outreach.
                  My personal details will never be published publicly.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-stone-200 pt-4">
              <button
                type="button"
                onClick={() => setRegisterOpen(false)}
                className="btn-secondary min-h-[44px] px-5 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={regSubmitting || !regForm.consent_given}
                className="btn-primary min-h-[44px] px-6 py-2 text-sm"
              >
                {regSubmitting ? 'Submitting...' : 'Submit Registration'}
              </button>
            </div>
          </form>
        )}
      </Modal>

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
