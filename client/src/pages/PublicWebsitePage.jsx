import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Sprout,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import AskPadpAiDrawer from '../components/AskPadpAiDrawer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';
import VillageCombobox from '../components/VillageCombobox.jsx';
import { formatLgaDisplayName, getVillagesForLga } from '../data/plateauVillages.js';
import {
  PUBLIC_FIELD_LABELS,
  PUBLIC_FIELD_ORDER,
  extractServerFieldErrors,
  focusFirstInvalidField,
  formatValidationBannerMessage,
  getRegistrationInputClass,
  hasImmediateInvalidInput,
  normalizePhoneForValidation,
  validatePublicRegistrationField,
  validatePublicRegistrationForm,
} from '../utils/farmerRegistrationValidation.js';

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
      'Practical guidance on ridge spacing, crop rotation, and field scouting for Irish potato, maize, acha, and rice.',
    highlights: [
      'Contour ridge spacing and drainage for heavy rains',
      'Early-morning scouting to spot blight and pests early',
      'Hands-on learning at contact-farmer demonstration plots',
    ],
    seasonalGuidance:
      'Field demonstrations on ridge drainage and early pest scouting are running across Northern, Central, and Southern zones.',
  },
  {
    id: 'livestock',
    name: 'Livestock',
    headline: 'Productive Smallholder Livestock Systems',
    description:
      'Hands-on support for organized housing, shelter hygiene, pasture care, and early disease reporting for cattle, poultry, sheep, and goats.',
    highlights: [
      'Clean livestock housing ventilation and biosecurity routines',
      'Dry-season fodder conservation and residue feeding',
      'Early field referral for signs of animal illness',
    ],
    seasonalGuidance:
      'Zonal officers are holding dry-season fodder planning and shelter hygiene sessions across all three agricultural zones.',
  },
  {
    id: 'agroforestry',
    name: 'Agroforestry',
    headline: 'Trees & Farms for Resilient Landscapes',
    description:
      'Combining productive trees, windbreaks, and soil-holding vegetation alongside food crops to protect Plateau highland slopes.',
    highlights: [
      'Boundary windbreaks to reduce soil and water erosion',
      'Watershed protection on highland and valley plots',
      'Long-term shade and micro-climate farm stewardship',
    ],
    seasonalGuidance:
      'Slope-protection and boundary tree walk-throughs are active across Northern, Central, and Southern farming communities.',
  },
  {
    id: 'home-economics',
    name: 'Home & Rural Economics',
    headline: 'Women in Agriculture (WIA) & Value Addition',
    description:
      'Helping women farmers and rural households add value through hygienic processing, solar drying, grading, and group record-keeping.',
    highlights: [
      'WIA post-harvest processing and clean packaging clinics',
      'Household nutrition planning using local Plateau staples',
      'Cooperative bookkeeping and collective market readiness',
    ],
    seasonalGuidance:
      'WIA extension desks are running post-harvest sorting, solar drying, and cooperative record-keeping clinics statewide.',
  },
  {
    id: 'horticulture',
    name: 'Horticulture',
    headline: 'Year-Round Highland Vegetable & Fruit Care',
    description:
      'Raised-bed nursery care, mulching, and careful harvesting for tomatoes, cabbages, carrots, green beans, and orchard crops.',
    highlights: [
      'Raised beds and mulching to retain soil moisture',
      'Gentle harvesting and sorting to cut spoilage',
      'Seasonal scheduling for stronger market windows',
    ],
    seasonalGuidance:
      'Extension agents are demonstrating raised-bed moisture retention and gentle vegetable handling across all three zones.',
  },
  {
    id: 'engineering',
    name: 'Engineering',
    headline: 'Land Conservation & Rural Water Management',
    description:
      'Simple farm engineering practices covering graded furrow layouts, erosion-control bunds, and hygienic post-harvest drying floors.',
    highlights: [
      'Graded furrow layouts for dry-season water conservation',
      'Contour bunding to stabilize sloped highland plots',
      'Clean threshing and drying floor setup guidance',
    ],
    seasonalGuidance:
      'Technical extension teams are guiding farmer groups on contour bunding and clean drying-floor layouts statewide.',
  },
  {
    id: 'extension',
    name: 'Extension Services Delivery',
    headline: 'Research Connected Directly to Every Village',
    description:
      'Regular Village Extension Agent (VEA) visits, farmer field days, and offline USSD access connecting every village to PADP.',
    highlights: [
      'Five-level State HQ to Village extension chain',
      'Scheduled farm follow-ups and tracked support queries',
      'Offline *384*7237# USSD access for basic phones',
    ],
    seasonalGuidance:
      'Scheduled village visits and contact-farmer field days run year-round across Northern, Central, and Southern zones.',
  },
];

const SERVICE_CHAIN = [
  {
    step: '01',
    title: 'Zonal Coordination',
    subtitle: 'Northern Zone — Jos • Central Zone — Pankshin • Southern Zone — Shendam',
  },
  { step: '02', title: 'Block Supervision', subtitle: 'LGA-level Field Oversight' },
  { step: '03', title: 'Extension Cell', subtitle: 'Village Extension Agent (VEA)' },
  { step: '04', title: 'Farming Communities', subtitle: 'Villages, WIA Groups & Farmers' },
];

const QUICK_ACTIONS = [
  {
    number: '01',
    title: 'Register as a Farmer',
    pill: 'ONLINE PORTAL & OFFLINE USSD',
    summary:
      'Submit your farm profile online to join Plateau State’s official farmer database and receive your PADP reference ID for extension support and crop advisories.',
    highlights: [
      'Free online registration taking less than 5 minutes',
      'PADP Reference ID issued upon submission',
      'Offline USSD access via *384*7237# for non-smartphone users',
    ],
    ctaLabel: 'Start registration',
    action: 'register',
  },
  {
    number: '02',
    title: 'Read Crop Advisories',
    pill: 'SEASONAL EXTENSION BULLETINS',
    summary:
      'Browse timely agronomic guidance, planting calendars, and pest or weather alerts tailored to Plateau State’s ecological zones.',
    highlights: [
      'Updated seasonal guidance for Irish potato, maize, rice, and acha',
      'Early pest scouting and disease prevention alerts',
      'Practical field recommendations from PADP subject-matter specialists',
    ],
    ctaLabel: 'Open advisories',
    href: '#advisories',
  },
  {
    number: '03',
    title: 'Training & WIA Programmes',
    pill: 'FIELD DEMONSTRATIONS & WOMEN IN AGRICULTURE',
    summary:
      'Explore upcoming farmer field schools, Women in Agriculture (WIA) nutrition and processing clinics, and on-farm demonstration schedules.',
    highlights: [
      'Hands-on plot demonstrations led by Village Extension Agents',
      'Dedicated Women in Agriculture (WIA) value-addition workshops',
      'Open to registered smallholder groups across all 17 LGAs',
    ],
    ctaLabel: 'View programmes',
    href: '#programmes',
  },
  {
    number: '04',
    title: 'Find Your Zone & LGA',
    pill: '3 AGRICULTURAL ZONES • 17 LGAS',
    summary:
      'Locate your agricultural zone, zonal headquarters, and local Village Extension Agent coverage across Northern, Central, and Southern Plateau.',
    highlights: [
      'Northern Zone (Jos), Central Zone (Pankshin), and Southern Zone (Shendam)',
      'Full directory of all 17 Local Government Areas',
      'Direct connection to zonal extension coordination offices',
    ],
    ctaLabel: 'Explore coverage',
    href: '#coverage',
  },
  {
    number: '05',
    title: 'Get Help',
    pill: '24/7 BILINGUAL AI EXTENSION DESK',
    summary:
      'Ask farming questions in English or Hausa, upload a crop photo for instant pest and disease guidance, or escalate complex field issues to your Block Village Extension Agent (VEA).',
    highlights: [
      'Instant bilingual farming support in English and Hausa',
      'Crop pest and disease photo diagnosis with immediate field actions',
      'One-click escalation to your Block Village Extension Agent (VEA)',
    ],
    ctaLabel: 'Get help now',
    action: 'ask-ai',
  },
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

const PUBLIC_REG_FIELD_IDS = {
  full_name: 'public-reg-full-name',
  phone_number: 'public-reg-phone',
  zone_id: 'public-reg-zone',
  block_id: 'public-reg-block',
  village_name: 'public-reg-village',
  gender: 'public-reg-gender',
  primary_crop: 'public-reg-crops',
  farm_size_hectares: 'public-reg-farm-size',
  consent_given: 'public-reg-consent',
};

function formatDate(value) {
  if (!value) return 'Upcoming';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function cleanZoneName(name) {
  if (!name) return 'State-wide';
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function formatStatusLabel(status) {
  if (!status) return 'Active';
  return String(status)
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function PublicWebsitePage({ onOpenPortal }) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive sections
  const [activeDisciplineId, setActiveDisciplineId] = useState(PADP_DISCIPLINES[0].id);
  const [activeQuickAction, setActiveQuickAction] = useState(0);
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [readingAdvisory, setReadingAdvisory] = useState(null);
  const [ussdJumpRequest, setUssdJumpRequest] = useState(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [programmeScrollPct, setProgrammeScrollPct] = useState(0);
  const [askAiOpen, setAskAiOpen] = useState(false);

  // Public Web Farmer Registration Modal
  const [registerOpen, setRegisterOpen] = useState(false);
  const [regForm, setRegForm] = useState(INITIAL_REG_FORM);
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regError, setRegError] = useState('');
  const [regFieldErrors, setRegFieldErrors] = useState({});
  const [regTouched, setRegTouched] = useState({});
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

  const selectedRegZone = useMemo(
    () => zones.find((z) => String(z.id) === String(regForm.zone_id)) || null,
    [zones, regForm.zone_id],
  );

  const selectedRegBlock = useMemo(
    () =>
      (selectedRegZone?.blocks || []).find((b) => String(b.id) === String(regForm.block_id)) ||
      null,
    [selectedRegZone, regForm.block_id],
  );

  const selectedRegLgaName = selectedRegBlock?.lga || selectedRegBlock?.name || '';
  const selectedRegLgaLabel = selectedRegLgaName ? formatLgaDisplayName(selectedRegLgaName) : '';

  const publicVillageOptions = useMemo(
    () =>
      selectedRegBlock
        ? getVillagesForLga(selectedRegLgaName, selectedRegBlock.villages || [])
        : [],
    [selectedRegBlock, selectedRegLgaName],
  );

  const openRegisterModal = () => {
    setRegError('');
    setRegFieldErrors({});
    setRegTouched({});
    setRegReceipt(null);
    setRegForm({
      ...INITIAL_REG_FORM,
      zone_id: zones[0] ? String(zones[0].id) : '',
    });
    setRegisterOpen(true);
  };

  const getPublicValidationContext = (formSnapshot) => {
    const matchedZone = zones.find((z) => String(z.id) === String(formSnapshot.zone_id));
    const blocks = matchedZone?.blocks || [];
    const matchedBlock = blocks.find((b) => String(b.id) === String(formSnapshot.block_id)) || null;
    return {
      zones,
      blocks,
      selectedLgaName: matchedBlock?.lga || matchedBlock?.name || '',
      extraAllowedVillages: matchedBlock?.villages || [],
    };
  };

  const validateRegField = (fieldName, formSnapshot, clearedFields = []) => {
    const context = getPublicValidationContext(formSnapshot);
    const message = validatePublicRegistrationField(fieldName, formSnapshot, context);
    setRegTouched((prev) => (prev[fieldName] ? prev : { ...prev, [fieldName]: true }));

    const nextErrors = { ...regFieldErrors };
    for (const cleared of clearedFields) {
      delete nextErrors[cleared];
    }
    if (!message) {
      delete nextErrors[fieldName];
    } else {
      nextErrors[fieldName] = message;
    }
    setRegFieldErrors(nextErrors);

    if (regError) {
      const remainingKeys = Object.keys(nextErrors);
      setRegError(
        remainingKeys.length === 0
          ? ''
          : formatValidationBannerMessage(nextErrors, PUBLIC_FIELD_LABELS, PUBLIC_FIELD_ORDER),
      );
    }
    return message;
  };

  const handleRegFieldChange = (fieldName, value) => {
    const nextForm =
      fieldName === 'zone_id'
        ? { ...regForm, zone_id: value, block_id: '', village_name: '' }
        : { ...regForm, [fieldName]: value };

    setRegForm(nextForm);

    const context = getPublicValidationContext(nextForm);

    if (fieldName === 'block_id') {
      const nextTouched = { ...regTouched, block_id: true };
      const nextErrors = { ...regFieldErrors };

      const blockMsg = validatePublicRegistrationField('block_id', nextForm, context);
      if (blockMsg) {
        nextErrors.block_id = blockMsg;
      } else {
        delete nextErrors.block_id;
      }

      if (nextForm.village_name.trim()) {
        nextTouched.village_name = true;
        const villageMsg = validatePublicRegistrationField('village_name', nextForm, context);
        if (villageMsg) {
          nextErrors.village_name = villageMsg;
        } else {
          delete nextErrors.village_name;
        }
      } else {
        delete nextErrors.village_name;
      }

      setRegTouched(nextTouched);
      setRegFieldErrors(nextErrors);

      if (regError) {
        const remainingKeys = Object.keys(nextErrors);
        setRegError(
          remainingKeys.length === 0
            ? ''
            : formatValidationBannerMessage(nextErrors, PUBLIC_FIELD_LABELS, PUBLIC_FIELD_ORDER),
        );
      }
      return;
    }

    const clearedFields = fieldName === 'zone_id' ? ['block_id', 'village_name'] : [];
    const shouldValidateNow =
      Boolean(regTouched[fieldName]) ||
      Boolean(regFieldErrors[fieldName]) ||
      hasImmediateInvalidInput(fieldName, value, context);

    if (shouldValidateNow) {
      validateRegField(fieldName, nextForm, clearedFields);
    } else if (clearedFields.some((k) => regFieldErrors[k])) {
      const nextErrors = { ...regFieldErrors };
      for (const cleared of clearedFields) {
        delete nextErrors[cleared];
      }
      setRegFieldErrors(nextErrors);
    }
  };

  const getRegFieldError = (fieldName) =>
    regTouched[fieldName] && regFieldErrors[fieldName] ? regFieldErrors[fieldName] : '';

  const getRegInputClass = (fieldName) =>
    getRegistrationInputClass(Boolean(getRegFieldError(fieldName)), 'mt-1.5');

  const handlePublicRegister = async (event) => {
    event.preventDefault();
    setRegError('');

    const allTouched = PUBLIC_FIELD_ORDER.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setRegTouched(allTouched);

    const validationErrors = validatePublicRegistrationForm(
      regForm,
      getPublicValidationContext(regForm),
    );

    if (Object.keys(validationErrors).length > 0) {
      setRegFieldErrors(validationErrors);
      setRegError(
        formatValidationBannerMessage(validationErrors, PUBLIC_FIELD_LABELS, PUBLIC_FIELD_ORDER),
      );
      focusFirstInvalidField(validationErrors, PUBLIC_REG_FIELD_IDS, PUBLIC_FIELD_ORDER);
      return;
    }

    setRegFieldErrors({});
    setRegSubmitting(true);
    try {
      const res = await api.post('/public/register', {
        full_name: regForm.full_name.trim(),
        phone_number: normalizePhoneForValidation(regForm.phone_number),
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
      const serverErrors = extractServerFieldErrors(err);
      if (Object.keys(serverErrors).length > 0) {
        setRegFieldErrors(serverErrors);
        setRegTouched((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(serverErrors)) {
            next[key] = true;
          }
          return next;
        });
        setRegError(
          formatValidationBannerMessage(
            serverErrors,
            PUBLIC_FIELD_LABELS,
            PUBLIC_FIELD_ORDER,
            err.message || 'Please correct the highlighted registration fields.',
          ),
        );
        focusFirstInvalidField(serverErrors, PUBLIC_REG_FIELD_IDS, PUBLIC_FIELD_ORDER);
      } else {
        setRegError(err.message || 'Could not complete registration. Please check your details.');
      }
    } finally {
      setRegSubmitting(false);
    }
  };

  const handleUssdJump = (key) => {
    setUssdJumpRequest({ key, seq: Date.now() });
  };

  const handleProgrammesScroll = (event) => {
    const el = event.currentTarget;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setProgrammeScrollPct(0);
      return;
    }
    setProgrammeScrollPct(Math.min(1, Math.max(0, el.scrollLeft / maxScroll)));
  };

  const handlePortalLinkClick = (event) => {
    event.preventDefault();
    onOpenPortal();
  };

  return (
    <div id="top" className="min-h-screen bg-white text-slate-900">
      {/* CLEAN TOP NAVIGATION BAR — 5 LINKS + REGISTER CTA */}
      <header className="sticky top-0 z-40 bg-white">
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
          <div className="bg-white px-5 py-4 lg:hidden">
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
            <div className="mt-3 space-y-2 pt-3">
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

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 text-sm font-medium text-slate-600 lg:flex-nowrap lg:whitespace-nowrap">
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

      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 rounded-2xl border border-stone-300 bg-stone-50 px-5 py-4 text-base text-slate-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* AUTHENTIC PADP MISSION & INTERACTIVE 7-DISCIPLINE SWITCHER */}
      <section id="mission" className="scroll-mt-24 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              OUR MISSION
            </p>
            <h2 className="mt-2 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Shifting farmers’ mindset from old habits to modern agriculture.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
              PADP delivers practical training and extension across seven core agricultural
              disciplines in Plateau State.
            </p>
          </div>

          {/* Interactive 7-Discipline Switcher */}
          <div
            className="mb-6 mt-7 flex flex-wrap gap-2.5"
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
                  className={`rounded-xl border px-4 py-2.5 text-sm transition ${
                    isActive
                      ? 'border-emerald-800 bg-emerald-800 font-semibold text-white'
                      : 'border-stone-200 bg-white font-medium text-slate-700 hover:border-stone-300'
                  }`}
                >
                  {disc.name}
                </button>
              );
            })}
          </div>

          {/* Structured Two-Column Detail Card */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <span className="inline-flex w-fit items-center rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    ACTIVE DISCIPLINE FOCUS
                  </span>
                  <h3 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
                    {activeDiscipline.headline}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-slate-600">
                    {activeDiscipline.description}
                  </p>
                </div>

                <div>
                  <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-wider text-slate-900">
                    KEY GUIDANCE
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 sm:text-[15px]">
                    {activeDiscipline.highlights.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 font-bold leading-none text-emerald-700"
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-stone-200/80 bg-stone-50 p-6 lg:col-span-5">
                <div>
                  <h4 className="text-base font-bold text-slate-900 sm:text-lg">
                    Plateau State Farmer Guidance
                  </h4>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                    {activeDiscipline.seasonalGuidance}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 text-sm font-semibold">
                  <a
                    href="#advisories"
                    className="inline-flex items-center gap-1.5 text-emerald-800 hover:underline"
                  >
                    Read Crop Advisories
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#coverage"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-emerald-800 hover:underline"
                  >
                    Find Your Zone Office
                    <ChevronRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS — INTERACTIVE TWO-COLUMN SPLIT SELECTOR */}
      <section className="bg-stone-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              QUICK ACCESS
            </p>
            <h2 className="mb-7 mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              What would you like to do?
            </h2>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              {/* Left Column — Interactive Numbered Action List */}
              <div
                className="flex flex-col space-y-2.5 lg:col-span-5"
                role="tablist"
                aria-label="Quick access actions"
              >
                {QUICK_ACTIONS.map((item, index) => {
                  const isActive = index === activeQuickAction;
                  return (
                    <button
                      key={item.number}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveQuickAction(index)}
                      onFocus={() => setActiveQuickAction(index)}
                      className={`flex w-full flex-1 items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-left transition-colors ${
                        isActive
                          ? 'border-emerald-800 bg-emerald-800 text-white'
                          : 'border-stone-200 bg-white text-slate-900 hover:bg-stone-50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={`font-mono text-xs font-bold ${
                            isActive ? 'text-emerald-200' : 'text-slate-400'
                          }`}
                        >
                          {item.number}
                        </span>
                        <span className="truncate text-sm font-semibold sm:text-[15px]">
                          {item.title}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-2.5">
                        {isActive && (
                          <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-medium text-emerald-50">
                            Active
                          </span>
                        )}
                        <span
                          aria-hidden="true"
                          className={`text-sm font-semibold ${
                            isActive ? 'text-white' : 'text-slate-400'
                          }`}
                        >
                          →
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Column — Live Action Preview */}
              <div className="flex lg:col-span-7">
                {(() => {
                  const selected = QUICK_ACTIONS[activeQuickAction] || QUICK_ACTIONS[0];
                  return (
                    <div className="flex h-full w-full flex-col justify-between rounded-xl border border-stone-200/80 bg-stone-50 p-6 sm:p-8">
                      <div>
                        <span className="inline-flex w-fit items-center rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          {selected.pill}
                        </span>
                        <h3 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
                          {selected.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                          {selected.summary}
                        </p>

                        <ul className="mt-5 space-y-2.5 text-sm text-slate-700 sm:text-[15px]">
                          {selected.highlights.map((point) => (
                            <li key={point} className="flex items-start gap-2.5">
                              <span
                                className="mt-0.5 font-bold leading-none text-emerald-700"
                                aria-hidden="true"
                              >
                                ✓
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-7">
                        {selected.action === 'register' ? (
                          <button
                            type="button"
                            onClick={openRegisterModal}
                            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                          >
                            {selected.ctaLabel} →
                          </button>
                        ) : selected.action === 'ask-ai' ? (
                          <button
                            type="button"
                            onClick={() => setAskAiOpen(true)}
                            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                          >
                            {selected.ctaLabel} →
                          </button>
                        ) : (
                          <a
                            href={selected.href}
                            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                          >
                            {selected.ctaLabel} →
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COVERAGE & FIELD DELIVERY PIPELINE */}
      <section id="coverage" className="scroll-mt-24 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              COVERAGE &amp; DELIVERY
            </p>
            <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              How PADP reaches every farming village
            </h2>
            <p className="mt-2 max-w-2xl text-base text-slate-600">
              A connected field extension network linking zonal coordination straight to rural
              households across all 17 LGAs.
            </p>
          </div>

          {/* Connected 4-Step Field Delivery Pipeline */}
          <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICE_CHAIN.map((node) => (
                <div key={node.step} className="flex flex-col">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-800 font-mono text-xs font-bold text-white">
                    {node.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{node.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{node.subtitle}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* AGRICULTURAL INFORMATION CENTRE — LIVE ADVISORIES */}
      <section
        id="advisories"
        className="scroll-mt-24 bg-white py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              ADVISORIES
            </p>
            <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Latest farmer advisories &amp; field alerts.
            </h2>
            <p className="mt-2 text-base leading-relaxed text-slate-600">
              Clear, verified agronomic guidance written by PADP technical specialists.
            </p>
          </div>

          {advisoryTopics.length > 0 && (
            <div className="mt-6 flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
              <button
                type="button"
                onClick={() => setSelectedTopic('ALL')}
                className={`whitespace-nowrap rounded-xl border px-4 py-2 text-sm transition ${
                  selectedTopic === 'ALL'
                    ? 'border-emerald-800 bg-emerald-800 font-semibold text-white'
                    : 'border-stone-200 bg-white font-medium text-slate-700 hover:border-stone-300'
                }`}
              >
                All Topics
              </button>
              {advisoryTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`whitespace-nowrap rounded-xl border px-4 py-2 text-sm transition ${
                    selectedTopic === topic
                      ? 'border-emerald-800 bg-emerald-800 font-semibold text-white'
                      : 'border-stone-200 bg-white font-medium text-slate-700 hover:border-stone-300'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            {loading && advisories.length === 0 ? (
              Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-stone-50 p-6"
                />
              ))
            ) : filteredAdvisories.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-10 text-center text-base text-slate-500">
                No published advisories match this topic right now.
              </div>
            ) : (
              filteredAdvisories.map((adv) => (
                <article
                  key={adv.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        {adv.topic}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {cleanZoneName(adv.zone_name)}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-bold leading-snug text-slate-900">
                      {adv.title}
                    </h3>

                    {adv.crop_focus && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                        <Sprout className="h-4 w-4" />
                        Crops: {adv.crop_focus}
                      </p>
                    )}

                    <p className="mt-3 line-clamp-3 text-base leading-relaxed text-slate-600">
                      {adv.body}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4 pt-4">
                    <p className="min-w-0 truncate text-sm text-slate-500">
                      <span className="font-semibold text-slate-800">{adv.author_title}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        •
                      </span>
                      <span>{formatDate(adv.published_at)}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setReadingAdvisory(adv)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:border-emerald-700 hover:bg-emerald-50"
                    >
                      Read Full →
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ACTIVE & UPCOMING PROGRAMMES */}
      <section id="programmes" className="scroll-mt-24 bg-stone-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                PROGRAMMES
              </p>
              <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Active &amp; upcoming community programmes.
              </h2>
              <p className="mt-2 text-base leading-relaxed text-slate-600">
                Workshops, Women in Agriculture clinics, and field demonstrations across Plateau
                State.
              </p>
            </div>

            <button
              type="button"
              onClick={openRegisterModal}
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              Register as a Farmer →
            </button>
          </div>

          {loading && programmes.length === 0 ? (
            <div className="flex gap-5 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-56 w-[340px] shrink-0 animate-pulse rounded-2xl border border-stone-200 bg-white p-6 sm:w-[400px] lg:w-[420px]"
                />
              ))}
            </div>
          ) : programmes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-base text-slate-500">
              No active or upcoming programmes listed at this time.
            </div>
          ) : (
            <>
              <div
                onScroll={handleProgrammesScroll}
                className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {programmes.map((prog) => (
                  <article
                    key={prog.id}
                    className="flex w-[340px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 sm:w-[400px] lg:w-[420px]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                          {CATEGORY_LABELS[prog.category] || prog.category}
                        </span>
                        <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {formatStatusLabel(prog.status)}
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-bold leading-snug text-slate-900">
                        {prog.title}
                      </h3>

                      {prog.description && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                          {prog.description}
                        </p>
                      )}
                    </div>

                    <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                      <span>
                        Scope:{' '}
                        <strong className="font-semibold text-slate-900">
                          {cleanZoneName(prog.zone_name)}
                        </strong>
                      </span>
                      {prog.department_name && (
                        <>
                          <span aria-hidden="true" className="text-stone-300">
                            •
                          </span>
                          <span>
                            Lead Unit:{' '}
                            <strong className="font-semibold text-slate-900">
                              {prog.department_name}
                            </strong>
                          </span>
                        </>
                      )}
                    </p>
                  </article>
                ))}
              </div>

              <div
                className="mx-auto mt-4 h-1.5 w-28 overflow-hidden rounded-full bg-stone-200"
                aria-hidden="true"
              >
                <div
                  className="h-full w-1/3 rounded-full bg-emerald-800 transition-all duration-150"
                  style={{ transform: `translateX(${programmeScrollPct * 200}%)` }}
                />
              </div>
            </>
          )}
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
      <footer className="bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            {/* Column 1 — Brand */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3">
                <img src="/favicon.svg" alt="PADP emblem" className="h-10 w-10 rounded-xl" />
                <div>
                  <p className="text-lg font-bold text-white">PADP</p>
                  <p className="text-sm text-slate-400">
                    Plateau Agricultural Development Programme
                  </p>
                </div>
              </div>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">
                Agricultural extension and farmer advisory services across Plateau State.
              </p>
            </div>

            {/* Column 2 — Explore PADP */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Explore PADP
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-slate-400 transition hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3 — Office & Contact */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Office &amp; Contact
              </h3>
              <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-400">
                <p className="font-semibold text-white">PADP Headquarters</p>
                <p>PMB 2119, Dogon Dutse, Jos, Plateau State, Nigeria</p>
                <p>Zonal Offices &amp; Cell Village Extension Agents (VEAs)</p>
              </div>
              <a
                href="https://www.facebook.com/adpjos/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-400 transition hover:text-emerald-300"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.77l-.44 2.91h-2.33V22c4.78-.76 8.43-4.92 8.43-9.94z" />
                </svg>
                Official Facebook: @adpjos
              </a>
            </div>

            {/* Column 4 — Administration */}
            <div className="lg:col-span-3">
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

          <div className="mt-12 text-sm leading-relaxed text-slate-400">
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

            <div className="flex justify-end gap-3 pt-4">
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
          <form noValidate onSubmit={handlePublicRegister} className="space-y-4">
            {regError && (
              <div
                className="flex items-start gap-2.5 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{regError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="public-reg-full-name" className="block text-sm font-semibold text-slate-800">
                  Full Name *
                </label>
                <input
                  id="public-reg-full-name"
                  type="text"
                  required
                  value={regForm.full_name}
                  onChange={(e) => handleRegFieldChange('full_name', e.target.value)}
                  onBlur={() => validateRegField('full_name', regForm)}
                  aria-invalid={Boolean(getRegFieldError('full_name'))}
                  aria-describedby={getRegFieldError('full_name') ? 'public-reg-full-name-error' : undefined}
                  placeholder="e.g. Musa Gyang"
                  className={getRegInputClass('full_name')}
                />
                {getRegFieldError('full_name') && (
                  <p id="public-reg-full-name-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('full_name')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-phone" className="block text-sm font-semibold text-slate-800">
                  Phone Number *
                </label>
                <input
                  id="public-reg-phone"
                  type="tel"
                  required
                  value={regForm.phone_number}
                  onChange={(e) => handleRegFieldChange('phone_number', e.target.value)}
                  onBlur={() => validateRegField('phone_number', regForm)}
                  aria-invalid={Boolean(getRegFieldError('phone_number'))}
                  aria-describedby={getRegFieldError('phone_number') ? 'public-reg-phone-error' : undefined}
                  placeholder="08031234567 or +2348031234567"
                  className={getRegInputClass('phone_number')}
                />
                {getRegFieldError('phone_number') && (
                  <p id="public-reg-phone-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('phone_number')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-zone" className="block text-sm font-semibold text-slate-800">
                  Agricultural Zone *
                </label>
                <select
                  id="public-reg-zone"
                  required
                  value={regForm.zone_id}
                  onChange={(e) => handleRegFieldChange('zone_id', e.target.value)}
                  onBlur={() => validateRegField('zone_id', regForm)}
                  aria-invalid={Boolean(getRegFieldError('zone_id'))}
                  aria-describedby={getRegFieldError('zone_id') ? 'public-reg-zone-error' : undefined}
                  className={getRegInputClass('zone_id')}
                >
                  <option value="">Select your zone</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                {getRegFieldError('zone_id') && (
                  <p id="public-reg-zone-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('zone_id')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-block" className="block text-sm font-semibold text-slate-800">
                  LGA / Extension Block *
                </label>
                <select
                  id="public-reg-block"
                  required
                  disabled={!selectedRegZone || !selectedRegZone.blocks?.length}
                  value={regForm.block_id}
                  onChange={(e) => handleRegFieldChange('block_id', e.target.value)}
                  onBlur={() => validateRegField('block_id', regForm)}
                  aria-invalid={Boolean(getRegFieldError('block_id'))}
                  aria-describedby={getRegFieldError('block_id') ? 'public-reg-block-error' : undefined}
                  className={getRegInputClass('block_id')}
                >
                  <option value="">Select your LGA / Block</option>
                  {(selectedRegZone?.blocks || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.lga ? `(${b.lga} LGA)` : ''}
                    </option>
                  ))}
                </select>
                {getRegFieldError('block_id') && (
                  <p id="public-reg-block-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('block_id')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-village" className="block text-sm font-semibold text-slate-800">
                  Village / Community *
                </label>
                <VillageCombobox
                  id="public-reg-village"
                  required
                  disabled={!regForm.block_id}
                  value={regForm.village_name}
                  onChange={(val) => handleRegFieldChange('village_name', val)}
                  onBlur={() => validateRegField('village_name', regForm)}
                  options={publicVillageOptions}
                  lgaLabel={selectedRegLgaLabel}
                  disabledPlaceholder="Select an LGA / Block first"
                  placeholder={
                    selectedRegLgaLabel
                      ? `Search or select community in ${selectedRegLgaLabel}`
                      : 'Search or select village / community'
                  }
                  isInvalid={Boolean(getRegFieldError('village_name'))}
                  errorId="public-reg-village-error"
                  marginClass="mt-1.5"
                />
                {getRegFieldError('village_name') && (
                  <p id="public-reg-village-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('village_name')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-gender" className="block text-sm font-semibold text-slate-800">
                  Gender
                </label>
                <select
                  id="public-reg-gender"
                  value={regForm.gender}
                  onChange={(e) => handleRegFieldChange('gender', e.target.value)}
                  onBlur={() => validateRegField('gender', regForm)}
                  aria-invalid={Boolean(getRegFieldError('gender'))}
                  aria-describedby={getRegFieldError('gender') ? 'public-reg-gender-error' : undefined}
                  className={getRegInputClass('gender')}
                >
                  <option value="Not Specified">Not Specified</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
                {getRegFieldError('gender') && (
                  <p id="public-reg-gender-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('gender')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-crops" className="block text-sm font-semibold text-slate-800">
                  Primary Crop(s) *
                </label>
                <input
                  id="public-reg-crops"
                  type="text"
                  required
                  value={regForm.primary_crop}
                  onChange={(e) => handleRegFieldChange('primary_crop', e.target.value)}
                  onBlur={() => validateRegField('primary_crop', regForm)}
                  aria-invalid={Boolean(getRegFieldError('primary_crop'))}
                  aria-describedby={getRegFieldError('primary_crop') ? 'public-reg-crops-error' : undefined}
                  placeholder="e.g. Irish Potato, Maize, Acha"
                  className={getRegInputClass('primary_crop')}
                />
                {getRegFieldError('primary_crop') && (
                  <p id="public-reg-crops-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('primary_crop')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="public-reg-farm-size" className="block text-sm font-semibold text-slate-800">
                  Farm Size (Hectares, Optional)
                </label>
                <input
                  id="public-reg-farm-size"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="10000"
                  value={regForm.farm_size_hectares}
                  onChange={(e) => handleRegFieldChange('farm_size_hectares', e.target.value)}
                  onBlur={() => validateRegField('farm_size_hectares', regForm)}
                  aria-invalid={Boolean(getRegFieldError('farm_size_hectares'))}
                  aria-describedby={
                    getRegFieldError('farm_size_hectares') ? 'public-reg-farm-size-error' : undefined
                  }
                  placeholder="e.g. 2.0"
                  className={getRegInputClass('farm_size_hectares')}
                />
                {getRegFieldError('farm_size_hectares') && (
                  <p id="public-reg-farm-size-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegFieldError('farm_size_hectares')}
                  </p>
                )}
              </div>
            </div>

            {/* NDPA 2023 Explicit Consent Checkbox */}
            <div>
              <div
                className={
                  getRegFieldError('consent_given')
                    ? 'rounded-xl border-2 border-red-600 bg-red-50/60 p-4'
                    : 'rounded-xl border border-stone-200 bg-stone-50 p-4'
                }
              >
                <label
                  className={`flex cursor-pointer items-start gap-3 text-sm leading-relaxed ${
                    getRegFieldError('consent_given') ? 'text-red-700' : 'text-slate-700'
                  }`}
                >
                  <input
                    id="public-reg-consent"
                    type="checkbox"
                    required
                    checked={regForm.consent_given}
                    onChange={(e) => handleRegFieldChange('consent_given', e.target.checked)}
                    onBlur={() => validateRegField('consent_given', regForm)}
                    aria-invalid={Boolean(getRegFieldError('consent_given'))}
                    aria-describedby={
                      getRegFieldError('consent_given') ? 'public-reg-consent-error' : undefined
                    }
                    className={`mt-1 h-4 w-4 shrink-0 rounded ${
                      getRegFieldError('consent_given')
                        ? 'border-red-600 text-red-600 focus:ring-red-600'
                        : 'border-stone-300 text-emerald-700 focus:ring-emerald-700'
                    }`}
                  />
                  <span>
                    <strong
                      className={`inline-flex items-center gap-1 ${
                        getRegFieldError('consent_given') ? 'text-red-700' : 'text-slate-900'
                      }`}
                    >
                      <ShieldCheck
                        className={`h-4 w-4 ${
                          getRegFieldError('consent_given') ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      />
                      NDPA 2023 Data Consent:
                    </strong>{' '}
                    I consent to PADP securely storing my registration details solely for agricultural
                    extension visits, verification by my local Zonal Office, and programme outreach.
                    My personal details will never be published publicly.
                  </span>
                </label>
              </div>
              {getRegFieldError('consent_given') && (
                <p id="public-reg-consent-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegFieldError('consent_given')}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setRegisterOpen(false)}
                className="btn-secondary min-h-[44px] px-5 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={regSubmitting}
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
            ? `${readingAdvisory.topic} • ${cleanZoneName(readingAdvisory.zone_name)} • Published ${formatDate(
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-slate-500">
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

      <button
        type="button"
        onClick={() => setAskAiOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-800 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
        aria-label="Ask PADP AI"
      >
        <MessageCircle className="h-5 w-5" />
        <span>Ask PADP AI</span>
      </button>

      <AskPadpAiDrawer
        open={askAiOpen}
        onClose={() => setAskAiOpen(false)}
        zones={overview?.zones || []}
      />
    </div>
  );
}
