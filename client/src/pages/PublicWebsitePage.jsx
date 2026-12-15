import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Menu,
  ShieldCheck,
  Smartphone,
  Sprout,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import amaAvatar from '../assets/ama-avatar.svg';
import AskPadpAiDrawer from '../components/AskPadpAiDrawer.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  formatLocalizedValidationBanner,
  translateValidationMessage,
} from '../i18n/translations.js';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';
import VillageCombobox from '../components/VillageCombobox.jsx';
import { formatLgaDisplayName, getVillagesForLga } from '../data/plateauVillages.js';
import {
  PUBLIC_FIELD_ORDER,
  extractServerFieldErrors,
  focusFirstInvalidField,
  getRegistrationInputClass,
  hasImmediateInvalidInput,
  normalizePhoneForValidation,
  validatePublicRegistrationField,
  validatePublicRegistrationForm,
} from '../utils/farmerRegistrationValidation.js';

const HERO_SLIDES = [
  { src: '/hero/slide-1-farmer.jpg', position: 'object-top' },
  { src: '/hero/slide-2-extension.jpg', position: 'object-center' },
  { src: '/hero/slide-3-harvest.jpg', position: 'object-center' },
];

const HERO_SLIDE_INTERVAL_MS = 5500;

const INSTITUTIONAL_PARTNERS = [
  {
    name: 'Plateau State Government',
    alt: 'Plateau State Government logo',
    logo: '/partnerLogo/plateau%20state%20government.webp',
  },
  {
    name: 'Federal Government of Nigeria',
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
];

function AnimatedStatNumber({ target, active }) {
  const safeTarget = Number.isFinite(Number(target)) ? Math.max(0, Math.round(Number(target))) : 0;
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const startVal = currentRef.current;
    const endVal = safeTarget;
    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    const durationMs = 1200;
    const startTime = performance.now();
    let rafId = null;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = nextVal;
      setDisplayValue(nextVal);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [safeTarget, active]);

  return displayValue.toLocaleString('en-NG');
}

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

function formatDate(value, upcomingLabel = 'Upcoming') {
  if (!value) return upcomingLabel;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function cleanZoneName(name, fallback = 'State-wide') {
  if (!name) return fallback;
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function formatStatusLabel(status, statusMap = {}) {
  const key = String(status || '').toUpperCase();
  if (statusMap[key]) return statusMap[key];
  if (!status) return statusMap.ACTIVE || 'Active';
  return String(status)
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function PublicWebsitePage({ onOpenPortal }) {
  const { lang, setLang, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navLinks = t('nav.links');
  const disciplines = t('mission.disciplines');
  const serviceChain = t('coverage.steps');
  const quickActions = t('quickAccess.items');
  const categoryLabels = t('programmes.categories');
  const statusLabels = t('programmes.statuses');
  const regFieldLabels = t('registration.fieldLabels');

  // Interactive sections
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideTimerKey, setSlideTimerKey] = useState(0);
  const [heroMounted, setHeroMounted] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const statsSectionRef = useRef(null);
  const [activeDisciplineId, setActiveDisciplineId] = useState('crops');
  const [activeQuickAction, setActiveQuickAction] = useState(0);
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [readingAdvisory, setReadingAdvisory] = useState(null);
  const [ussdJumpRequest, setUssdJumpRequest] = useState(null);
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
      setError(err.message || '__OVERVIEW_FALLBACK__');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Trigger smooth Ken Burns transition on Slide 1 after initial paint
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setHeroMounted(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Auto-advance 3-slide hero every 5500ms, pausing when browser tab is hidden
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [slideTimerKey]);

  // Trigger count-up stats animation when Impact Stats strip enters viewport
  useEffect(() => {
    const el = statsSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleSelectHeroSlide = (index) => {
    setActiveSlide(index);
    setSlideTimerKey((k) => k + 1);
  };

  // Pre-warm a sleeping hosted backend silently on initial page mount
  useEffect(() => {
    api.get('/health', undefined, { timeoutMs: 12_000 }).catch(() => {
      // Silent background wake-up ping; ignore errors
    });
  }, []);

  const advisories = overview?.advisories || [];
  const programmes = overview?.programmes || [];
  const zones = overview?.zones || [];
  const stats = overview?.stats || null;

  const activeDiscipline = useMemo(
    () => disciplines.find((d) => d.id === activeDisciplineId) || disciplines[0],
    [disciplines, activeDisciplineId],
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
          : formatLocalizedValidationBanner(
              nextErrors,
              regFieldLabels,
              PUBLIC_FIELD_ORDER,
              lang,
              t('registration.fallbackValidationBanner'),
            ),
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
            : formatLocalizedValidationBanner(
                nextErrors,
                regFieldLabels,
                PUBLIC_FIELD_ORDER,
                lang,
                t('registration.fallbackValidationBanner'),
              ),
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
    regTouched[fieldName] && regFieldErrors[fieldName]
      ? translateValidationMessage(regFieldErrors[fieldName], lang)
      : '';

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
        formatLocalizedValidationBanner(
          validationErrors,
          regFieldLabels,
          PUBLIC_FIELD_ORDER,
          lang,
          t('registration.fallbackValidationBanner'),
        ),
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
          formatLocalizedValidationBanner(
            serverErrors,
            regFieldLabels,
            PUBLIC_FIELD_ORDER,
            lang,
            err.message || t('registration.fallbackValidationBanner'),
          ),
        );
        focusFirstInvalidField(serverErrors, PUBLIC_REG_FIELD_IDS, PUBLIC_FIELD_ORDER);
      } else {
        setRegError(err.message || t('registration.fallbackSubmitError'));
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
      {/* CLEAN TOP NAVIGATION BAR — 5 LINKS + EN/HA SWITCHER + REGISTER CTA */}
      <header className="sticky top-0 z-40 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex shrink-0 items-center gap-3">
            <img
              src="/partnerLogo/plateau%20state%20government.webp"
              alt="Plateau State Government"
              className="h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11"
            />
            <div>
              <p className="text-xl font-bold leading-none tracking-tight text-slate-900">PADP</p>
              <p className="mt-0.5 whitespace-nowrap text-xs font-medium text-slate-500">
                {t('nav.brandSubtitle')}
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap text-sm font-medium text-slate-700 transition hover:text-emerald-700 xl:text-base"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <div
              className="hidden shrink-0 items-center rounded-full border border-stone-200 bg-stone-100 p-0.5 sm:inline-flex"
              role="group"
              aria-label={t('nav.languageSwitcherAria')}
            >
              {[
                { code: 'en', label: 'EN', aria: 'English' },
                { code: 'ha', label: 'HA', aria: 'Hausa' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  aria-label={opt.aria}
                  aria-pressed={lang === opt.code}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    lang === opt.code
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-700 hover:text-emerald-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openRegisterModal}
              className="btn-primary hidden min-h-[42px] shrink-0 whitespace-nowrap px-5 py-2 text-sm sm:inline-flex"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              {t('nav.registerShort')}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-[46px] min-w-[46px] shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-50 lg:hidden"
              aria-label={t('nav.toggleMenuAria')}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="bg-white px-5 py-4 lg:hidden">
            <nav className="flex flex-col space-y-1">
              {navLinks.map((link) => (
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

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-stone-50 px-4 py-3">
              <span className="text-sm font-medium text-slate-600">
                {lang === 'ha' ? 'Harshe' : 'Language'}
              </span>
              <div
                className="inline-flex shrink-0 items-center rounded-full border border-stone-200 bg-stone-100 p-0.5"
                role="group"
                aria-label={t('nav.languageSwitcherAria')}
              >
                {[
                  { code: 'en', label: 'EN', aria: 'English' },
                  { code: 'ha', label: 'HA', aria: 'Hausa' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    aria-label={opt.aria}
                    aria-pressed={lang === opt.code}
                    className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      lang === opt.code
                        ? 'bg-emerald-800 text-white'
                        : 'text-slate-700 hover:text-emerald-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openRegisterModal();
                }}
                className="btn-primary w-full whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                {t('nav.registerFarmer')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* FULL-VIEWPORT-HEIGHT 3-SLIDE LIVING HERO */}
      <section className="relative flex min-h-[max(580px,calc(100svh-76px))] items-center justify-center overflow-hidden bg-emerald-950">
        {/* 3-Slide Crossfade + Subtle Ken Burns Background Layers */}
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeSlide;
          const slideAlts = t('hero.slidesAlt');
          const altText = Array.isArray(slideAlts) ? slideAlts[idx] || '' : '';
          return (
            <img
              key={slide.src}
              src={slide.src}
              alt={altText}
              aria-hidden={!isActive}
              className={`hero-ken-burns absolute inset-0 h-full w-full object-cover ${slide.position} ${
                isActive
                  ? heroMounted
                    ? 'scale-100 opacity-100'
                    : 'scale-105 opacity-100'
                  : 'scale-105 opacity-0'
              }`}
            />
          );
        })}

        {/* Uniform Flat Solid Dark-Emerald Overlay (No Gradients) */}
        <div className="absolute inset-0 bg-emerald-950/75" aria-hidden="true" />

        {/* Centered, Decluttered Hero Content */}
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
          <h1 className="hero-fade-up-1 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[54px]">
            {t('hero.headline')}
          </h1>

          <p className="hero-fade-up-2 mt-5 max-w-2xl text-base leading-relaxed text-stone-100 sm:text-lg">
            {t('hero.subheadline')}
          </p>

          <div className="hero-fade-up-3 mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={openRegisterModal}
              className="rounded-xl bg-emerald-700 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-950"
            >
              {t('hero.primaryCta')}
            </button>

            <a
              href="#advisories"
              className="rounded-xl bg-white px-6 py-3.5 text-base font-semibold text-slate-900 transition-colors hover:bg-stone-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-950"
            >
              {t('hero.secondaryCta')}
            </a>
          </div>
        </div>

        {/* Interactive Timed Slide Progress Indicators */}
        <div
          className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2.5"
          role="tablist"
          aria-label="Hero slides"
        >
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <button
                key={slide.src}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={t('hero.slideAria', { num: idx + 1 })}
                onClick={() => handleSelectHeroSlide(idx)}
                className="h-1.5 w-10 overflow-hidden rounded-full bg-white/35 focus:outline-none focus:ring-2 focus:ring-white"
              >
                {isActive && (
                  <span
                    key={`${activeSlide}-${slideTimerKey}`}
                    className="hero-progress-fill block h-full w-full rounded-full bg-white"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ANIMATED COUNT-UP IMPACT STATS STRIP */}
      <section ref={statsSectionRef} className="bg-white py-10 sm:py-12">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-stone-200 sm:px-6">
          <div className="flex flex-col items-center text-center sm:px-6">
            <p className="text-4xl font-bold tracking-tight text-emerald-800 sm:text-5xl">
              <AnimatedStatNumber
                target={stats?.verified_farmers ?? stats?.total_farmers ?? 7}
                active={statsVisible}
              />
            </p>
            <p className="mt-2 text-base font-bold text-slate-900">
              {t('hero.stats.verifiedFarmersLabel')}
            </p>
            <p className="mt-0.5 text-sm text-slate-500">{t('hero.stats.verifiedFarmersSub')}</p>
          </div>

          <div className="flex flex-col items-center text-center sm:px-6">
            <p className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              <AnimatedStatNumber
                target={stats?.total_zones ?? stats?.zones_count ?? 3}
                active={statsVisible}
              />
            </p>
            <p className="mt-2 text-base font-bold text-slate-900">
              {t('hero.stats.zonesLabel')}
            </p>
            <p className="mt-0.5 text-sm text-slate-500">{t('hero.stats.zonesSub')}</p>
          </div>

          <div className="flex flex-col items-center text-center sm:px-6">
            <p className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              <AnimatedStatNumber target={17} active={statsVisible} />
            </p>
            <p className="mt-2 text-base font-bold text-slate-900">
              {t('hero.stats.lgasLabel')}
            </p>
            <p className="mt-0.5 text-sm text-slate-500">{t('hero.stats.lgasSub')}</p>
          </div>
        </div>
      </section>

      {/* CONTINUOUS MOVING INSTITUTIONAL PARTNERS STRIP */}
      <section className="bg-stone-50 py-10 sm:py-12" aria-label={t('partners.ariaLabel')}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="mb-7 text-center text-sm font-semibold uppercase tracking-widest text-slate-500">
            {t('partners.heading')}
          </p>

          <div className="partner-marquee-group overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,black_6%,black_94%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_6%,black_94%,transparent_100%)]">
            <div className="partner-marquee-track flex w-max items-center">
              {[0, 1].map((copyIndex) => (
                <div
                  key={copyIndex}
                  aria-hidden={copyIndex === 1 ? 'true' : undefined}
                  className={`flex shrink-0 items-center gap-16 pr-16 sm:gap-24 sm:pr-24 lg:gap-28 lg:pr-28 ${
                    copyIndex === 1 ? 'partner-marquee-duplicate' : ''
                  }`}
                >
                  {INSTITUTIONAL_PARTNERS.map((partner) => (
                    <div
                      key={`${copyIndex}-${partner.name}`}
                      className="flex min-w-[140px] shrink-0 flex-col items-center gap-2.5 text-center sm:min-w-[160px]"
                    >
                      {partner.darkSurface ? (
                        <span className="inline-flex h-11 items-center justify-center rounded-xl bg-slate-900 px-3.5 py-2 sm:h-12">
                          <img
                            src={partner.logo}
                            alt={partner.alt || partner.name}
                            className="h-7 w-auto max-w-[140px] object-contain sm:h-8"
                          />
                        </span>
                      ) : (
                        <img
                          src={partner.logo}
                          alt={partner.alt || partner.name}
                          className="h-11 w-auto max-w-[190px] shrink-0 object-contain sm:h-12"
                        />
                      )}
                      <span className="whitespace-nowrap text-xs font-semibold text-slate-700">
                        {partner.name}
                      </span>
                    </div>
                  ))}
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
            <span>{error === '__OVERVIEW_FALLBACK__' ? t('errors.overviewFallback') : error}</span>
          </div>
        </div>
      )}

      {/* AUTHENTIC PADP MISSION & INTERACTIVE 7-DISCIPLINE SWITCHER */}
      <section id="mission" className="scroll-mt-24 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {t('mission.eyebrow')}
            </p>
            <h2 className="mt-2 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {t('mission.headline')}
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
              {t('mission.subheadline')}
            </p>
          </div>

          {/* Interactive 7-Discipline Switcher */}
          <div
            className="mb-6 mt-7 flex flex-wrap gap-2.5"
            role="tablist"
            aria-label={t('mission.tabsAria')}
          >
            {disciplines.map((disc) => {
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
                    {t('mission.activeDisciplinePill')}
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
                    {t('mission.keyGuidanceLabel')}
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
                    {t('mission.farmerGuidanceHeading')}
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
                    {t('mission.readAdvisories')}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#coverage"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-emerald-800 hover:underline"
                  >
                    {t('mission.findZoneOffice')}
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
              {t('quickAccess.eyebrow')}
            </p>
            <h2 className="mb-7 mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('quickAccess.heading')}
            </h2>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              {/* Left Column — Interactive Numbered Action List */}
              <div
                className="flex flex-col space-y-2.5 lg:col-span-5"
                role="tablist"
                aria-label={t('quickAccess.tablistAria')}
              >
                {quickActions.map((item, index) => {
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
                            {t('quickAccess.activeBadge')}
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
                  const selected = quickActions[activeQuickAction] || quickActions[0];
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
              {t('coverage.eyebrow')}
            </p>
            <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('coverage.heading')}
            </h2>
            <p className="mt-2 max-w-2xl text-base text-slate-600">
              {t('coverage.description')}
            </p>
          </div>

          {/* Connected 4-Step Field Delivery Pipeline */}
          <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {serviceChain.map((node) => (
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

          {zones.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-4 text-base font-bold text-slate-900">
                {t('coverage.directoryHeading')}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {zones.map((zone) => (
                  <div
                    key={zone.id}
                    className="rounded-2xl border border-stone-200 bg-stone-50 p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-bold text-slate-900">
                        {cleanZoneName(zone.name, t('advisories.stateWide'))}
                      </h4>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {zone.blocks_count ?? zone.blocks?.length ?? 0} {t('coverage.blocksLabel')}
                      </span>
                    </div>
                    {zone.headquarters_town && (
                      <p className="mt-1.5 text-sm text-slate-600">
                        <span className="font-semibold text-slate-800">
                          {t('coverage.headquartersLabel')}
                        </span>{' '}
                        {zone.headquarters_town}
                      </p>
                    )}
                    {Array.isArray(zone.lgas) && zone.lgas.length > 0 && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        <span className="font-semibold text-slate-800">
                          {t('coverage.lgasLabel')}
                        </span>{' '}
                        {zone.lgas.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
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
              {t('advisories.eyebrow')}
            </p>
            <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('advisories.heading')}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-slate-600">
              {t('advisories.description')}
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
                {t('advisories.allTopics')}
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
                {t('advisories.empty')}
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
                        {cleanZoneName(adv.zone_name, t('advisories.stateWide'))}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-bold leading-snug text-slate-900">
                      {adv.title}
                    </h3>

                    {adv.crop_focus && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                        <Sprout className="h-4 w-4" />
                        {t('advisories.cropsPrefix')} {adv.crop_focus}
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
                      <span>{formatDate(adv.published_at, t('advisories.upcoming'))}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setReadingAdvisory(adv)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:border-emerald-700 hover:bg-emerald-50"
                    >
                      {t('advisories.readFull')}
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
                {t('programmes.eyebrow')}
              </p>
              <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {t('programmes.heading')}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-slate-600">
                {t('programmes.description')}
              </p>
            </div>

            <button
              type="button"
              onClick={openRegisterModal}
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              {t('programmes.registerCta')}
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
              {t('programmes.empty')}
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
                          {categoryLabels[prog.category] || prog.category}
                        </span>
                        <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {formatStatusLabel(prog.status, statusLabels)}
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
                        {t('programmes.scopeLabel')}{' '}
                        <strong className="font-semibold text-slate-900">
                          {cleanZoneName(prog.zone_name, t('advisories.stateWide'))}
                        </strong>
                      </span>
                      {prog.department_name && (
                        <>
                          <span aria-hidden="true" className="text-stone-300">
                            •
                          </span>
                          <span>
                            {t('programmes.leadUnitLabel')}{' '}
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
                {t('ussd.eyebrow')}
              </p>

              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:leading-[1.15]">
                {t('ussd.headlinePrefix')}{' '}
                <span className="font-mono text-emerald-300">{USSD_SERVICE_CODE}</span>.
              </h2>

              <p className="mt-4 text-[17px] leading-relaxed text-emerald-100">
                {t('ussd.description')}
              </p>

              <div className="mt-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300/90">
                  {t('ussd.jumpLabel')}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {t('ussd.features').map((feat) => (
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

              <p className="mt-6 text-sm text-emerald-200/75">{t('ussd.note')}</p>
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
                <img
                  src="/partnerLogo/plateau%20state%20government.webp"
                  alt="Plateau State Government"
                  className="h-10 w-10 shrink-0 object-contain"
                />
                <div>
                  <p className="text-lg font-bold text-white">PADP</p>
                  <p className="text-sm text-slate-400">{t('footer.brandSubtitle')}</p>
                </div>
              </div>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">
                {t('footer.tagline')}
              </p>
            </div>

            {/* Column 2 — Explore PADP */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                {t('footer.exploreHeading')}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {navLinks.map((link) => (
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
                {t('footer.officeHeading')}
              </h3>
              <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-400">
                <p className="font-semibold text-white">{t('footer.hqTitle')}</p>
                <p>{t('footer.hqAddress')}</p>
                <p>{t('footer.hqOffices')}</p>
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
                {t('footer.facebookLabel')}
              </a>
            </div>

            {/* Column 4 — Administration */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                {t('footer.adminHeading')}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                {t('footer.adminDesc')}
              </p>
              <a
                href="/staff"
                onClick={handlePortalLinkClick}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-white hover:decoration-white"
              >
                {t('footer.staffPortal')}
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-12 text-sm leading-relaxed text-slate-400">
            <p className="max-w-4xl">
              <strong className="text-slate-300">{t('footer.noticeLabel')}</strong>{' '}
              {t('footer.noticeBody')}
            </p>
          </div>
        </div>
      </footer>

      {/* Public Web Farmer Registration Modal */}
      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title={t('registration.modalTitle')}
        subtitle={t('registration.modalSubtitle')}
        size="lg"
      >
        {regReceipt ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <h3 className="text-lg font-bold">{t('registration.receiptHeading')}</h3>
              </div>

              <p className="mt-3 text-base leading-relaxed text-slate-700">
                {lang === 'ha'
                  ? t('registration.receiptDefaultMessage')
                  : regReceipt.message || t('registration.receiptDefaultMessage')}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-white px-5 py-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('registration.referenceIdLabel')}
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
                {t('registration.registerAnother')}
              </button>
              <button
                type="button"
                onClick={() => setRegisterOpen(false)}
                className="btn-primary min-h-[44px] px-5 py-2 text-sm"
              >
                {t('registration.done')}
              </button>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={handlePublicRegister} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-950">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
              <span>{t('registration.ussdFallbackNotice')}</span>
            </div>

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
                <label
                  htmlFor="public-reg-full-name"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.fullName')}
                </label>
                <input
                  id="public-reg-full-name"
                  type="text"
                  required
                  value={regForm.full_name}
                  onChange={(e) => handleRegFieldChange('full_name', e.target.value)}
                  onBlur={() => validateRegField('full_name', regForm)}
                  aria-invalid={Boolean(getRegFieldError('full_name'))}
                  aria-describedby={
                    getRegFieldError('full_name') ? 'public-reg-full-name-error' : undefined
                  }
                  placeholder={t('registration.fields.fullNamePlaceholder')}
                  className={getRegInputClass('full_name')}
                />
                {getRegFieldError('full_name') && (
                  <p
                    id="public-reg-full-name-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('full_name')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-phone"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.phone')}
                </label>
                <input
                  id="public-reg-phone"
                  type="tel"
                  required
                  value={regForm.phone_number}
                  onChange={(e) => handleRegFieldChange('phone_number', e.target.value)}
                  onBlur={() => validateRegField('phone_number', regForm)}
                  aria-invalid={Boolean(getRegFieldError('phone_number'))}
                  aria-describedby={
                    getRegFieldError('phone_number') ? 'public-reg-phone-error' : undefined
                  }
                  placeholder={t('registration.fields.phonePlaceholder')}
                  className={getRegInputClass('phone_number')}
                />
                {getRegFieldError('phone_number') && (
                  <p
                    id="public-reg-phone-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('phone_number')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-zone"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.zone')}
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
                  <option value="">{t('registration.fields.zonePlaceholder')}</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                {getRegFieldError('zone_id') && (
                  <p
                    id="public-reg-zone-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('zone_id')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-block"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.block')}
                </label>
                <select
                  id="public-reg-block"
                  required
                  disabled={!selectedRegZone || !selectedRegZone.blocks?.length}
                  value={regForm.block_id}
                  onChange={(e) => handleRegFieldChange('block_id', e.target.value)}
                  onBlur={() => validateRegField('block_id', regForm)}
                  aria-invalid={Boolean(getRegFieldError('block_id'))}
                  aria-describedby={
                    getRegFieldError('block_id') ? 'public-reg-block-error' : undefined
                  }
                  className={getRegInputClass('block_id')}
                >
                  <option value="">{t('registration.fields.blockPlaceholder')}</option>
                  {(selectedRegZone?.blocks || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.lga ? `(${b.lga} ${t('registration.fields.lgaSuffix')})` : ''}
                    </option>
                  ))}
                </select>
                {getRegFieldError('block_id') && (
                  <p
                    id="public-reg-block-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('block_id')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-village"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.village')}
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
                  disabledPlaceholder={t('registration.fields.villageDisabledPlaceholder')}
                  placeholder={
                    selectedRegLgaLabel
                      ? t('registration.fields.villagePlaceholderWithLga', {
                          lga: selectedRegLgaLabel,
                        })
                      : t('registration.fields.villagePlaceholder')
                  }
                  isInvalid={Boolean(getRegFieldError('village_name'))}
                  errorId="public-reg-village-error"
                  marginClass="mt-1.5"
                />
                {getRegFieldError('village_name') && (
                  <p
                    id="public-reg-village-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('village_name')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-gender"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.gender')}
                </label>
                <select
                  id="public-reg-gender"
                  value={regForm.gender}
                  onChange={(e) => handleRegFieldChange('gender', e.target.value)}
                  onBlur={() => validateRegField('gender', regForm)}
                  aria-invalid={Boolean(getRegFieldError('gender'))}
                  aria-describedby={
                    getRegFieldError('gender') ? 'public-reg-gender-error' : undefined
                  }
                  className={getRegInputClass('gender')}
                >
                  <option value="Not Specified">
                    {t('registration.fields.genderOptions.Not Specified')}
                  </option>
                  <option value="Female">{t('registration.fields.genderOptions.Female')}</option>
                  <option value="Male">{t('registration.fields.genderOptions.Male')}</option>
                </select>
                {getRegFieldError('gender') && (
                  <p
                    id="public-reg-gender-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('gender')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-crops"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.crops')}
                </label>
                <input
                  id="public-reg-crops"
                  type="text"
                  required
                  value={regForm.primary_crop}
                  onChange={(e) => handleRegFieldChange('primary_crop', e.target.value)}
                  onBlur={() => validateRegField('primary_crop', regForm)}
                  aria-invalid={Boolean(getRegFieldError('primary_crop'))}
                  aria-describedby={
                    getRegFieldError('primary_crop') ? 'public-reg-crops-error' : undefined
                  }
                  placeholder={t('registration.fields.cropsPlaceholder')}
                  className={getRegInputClass('primary_crop')}
                />
                {getRegFieldError('primary_crop') && (
                  <p
                    id="public-reg-crops-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('primary_crop')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-farm-size"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.farmSize')}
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
                    getRegFieldError('farm_size_hectares')
                      ? 'public-reg-farm-size-error'
                      : undefined
                  }
                  placeholder={t('registration.fields.farmSizePlaceholder')}
                  className={getRegInputClass('farm_size_hectares')}
                />
                {getRegFieldError('farm_size_hectares') && (
                  <p
                    id="public-reg-farm-size-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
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
                      {t('registration.ndpaTitle')}
                    </strong>{' '}
                    {t('registration.ndpaBody')}
                  </span>
                </label>
              </div>
              {getRegFieldError('consent_given') && (
                <p
                  id="public-reg-consent-error"
                  className="mt-1.5 text-xs font-medium text-red-600"
                  role="alert"
                >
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
                {t('registration.cancel')}
              </button>
              <button
                type="submit"
                disabled={regSubmitting}
                className="btn-primary min-h-[44px] px-6 py-2 text-sm"
              >
                {regSubmitting ? t('registration.submitting') : t('registration.submit')}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Read Full Advisory Modal */}
      <Modal
        isOpen={Boolean(readingAdvisory)}
        onClose={() => setReadingAdvisory(null)}
        title={readingAdvisory?.title || t('advisories.modalFallbackTitle')}
        subtitle={
          readingAdvisory
            ? `${readingAdvisory.topic} • ${cleanZoneName(
                readingAdvisory.zone_name,
                t('advisories.stateWide'),
              )} • ${t('advisories.publishedLabel')} ${formatDate(
                readingAdvisory.published_at,
                t('advisories.upcoming'),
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
                {t('advisories.cropFocusLabel')} {readingAdvisory.crop_focus}
              </div>
            )}

            <div className="whitespace-pre-line text-[17px] leading-relaxed text-slate-700">
              {readingAdvisory.body}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-slate-500">
              <span>
                {t('advisories.issuedByLabel')}{' '}
                <strong className="text-slate-800">{readingAdvisory.author_title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReadingAdvisory(null)}
                className="btn-secondary min-h-[44px] px-5 py-2 text-base"
              >
                {t('advisories.closeAdvisory')}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <button
        type="button"
        onClick={() => setAskAiOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-emerald-800 py-2 pl-2 pr-4 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
        aria-label={t('floatingAi.ariaLabel')}
      >
        <img
          src={amaAvatar}
          alt=""
          aria-hidden="true"
          className="h-8 w-8 rounded-full border border-emerald-600 bg-emerald-100 object-cover"
        />
        <span>{t('floatingAi.label')}</span>
      </button>

      <AskPadpAiDrawer
        open={askAiOpen}
        onClose={() => setAskAiOpen(false)}
        initialLanguage={lang}
        zones={overview?.zones || []}
      />
    </div>
  );
}
