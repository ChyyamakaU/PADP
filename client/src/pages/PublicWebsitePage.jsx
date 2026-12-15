import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  MapPin,
  Sprout,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import Modal from '../components/Modal.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';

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

const CATEGORY_BADGE_STYLES = {
  CROP_ADVISORIES: 'bg-emerald-50 text-emerald-800',
  ANNOUNCEMENTS: 'bg-sky-50 text-sky-900',
  FIELD_REPORTS: 'bg-stone-200 text-slate-800',
};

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

function parseSortableTime(value) {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export default function PublicWebsitePage({
  overview = null,
  loading = false,
  error = '',
  onOpenRegister,
  onOpenAskAi,
  onNavigate,
}) {
  const { t } = useLanguage();

  const disciplines = t('mission.disciplines');
  const serviceChain = t('coverage.steps');
  const quickActions = t('quickAccess.items');
  const categoryLabels = t('programmes.categories');
  const statusLabels = t('programmes.statuses');
  const newsTabs = t('advisories.tabs');
  const newsCategoryBadges = t('advisories.categoryBadges');
  const localizedAnnouncements = t('advisories.announcements');
  const localizedFieldReports = t('advisories.fieldReports');

  // Interactive sections
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideTimerKey, setSlideTimerKey] = useState(0);
  const [heroMounted, setHeroMounted] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const statsSectionRef = useRef(null);
  const [activeDisciplineId, setActiveDisciplineId] = useState('crops');
  const [activeQuickAction, setActiveQuickAction] = useState(0);
  const [selectedNewsCategory, setSelectedNewsCategory] = useState('ALL');
  const [readingUpdate, setReadingUpdate] = useState(null);
  const [ussdJumpRequest, setUssdJumpRequest] = useState(null);
  const [programmeScrollPct, setProgrammeScrollPct] = useState(0);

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

  const liveAdvisories = overview?.advisories || [];
  const programmes = overview?.programmes || [];
  const zones = overview?.zones || [];
  const stats = overview?.stats || null;

  const activeDiscipline = useMemo(
    () => disciplines.find((d) => d.id === activeDisciplineId) || disciplines[0],
    [disciplines, activeDisciplineId],
  );

  // Combine live Crop Advisories from /api/public/overview with bilingual Announcements & Field Reports
  const allNewsItems = useMemo(() => {
    const mappedAdvisories = liveAdvisories.map((adv) => ({
      ...adv,
      id: `adv-${adv.id}`,
      category: 'CROP_ADVISORIES',
    }));
    const announcements = Array.isArray(localizedAnnouncements) ? localizedAnnouncements : [];
    const fieldReports = Array.isArray(localizedFieldReports) ? localizedFieldReports : [];
    return [...mappedAdvisories, ...announcements, ...fieldReports].sort(
      (a, b) => parseSortableTime(b.published_at) - parseSortableTime(a.published_at),
    );
  }, [liveAdvisories, localizedAnnouncements, localizedFieldReports]);

  const filteredNewsItems = useMemo(() => {
    if (selectedNewsCategory === 'ALL') return allNewsItems;
    return allNewsItems.filter((item) => item.category === selectedNewsCategory);
  }, [allNewsItems, selectedNewsCategory]);

  const scrollToCropAdvisories = (event) => {
    if (event) event.preventDefault();
    setSelectedNewsCategory('CROP_ADVISORIES');
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/#news');
      const target = document.getElementById('news');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleInternalLink = (event, href) => {
    if (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      if (onNavigate) {
        onNavigate(href);
      }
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

  return (
    <div>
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
              onClick={onOpenRegister}
              className="rounded-xl bg-emerald-700 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-950"
            >
              {t('hero.primaryCta')}
            </button>

            <a
              href="/#news"
              onClick={scrollToCropAdvisories}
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
        <div className="bg-white pt-8">
          <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
            <div className="flex items-start gap-3 rounded-2xl border border-stone-300 bg-stone-50 px-5 py-4 text-base text-slate-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <span>{error === '__OVERVIEW_FALLBACK__' ? t('errors.overviewFallback') : error}</span>
            </div>
          </div>
        </div>
      )}

      {/* CONCISE ABOUT PADP SUMMARY + INTERACTIVE 7-DISCIPLINE SWITCHER */}
      <section id="mission" className="scroll-mt-24 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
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

            <a
              href="/about"
              onClick={(e) => handleInternalLink(e, '/about')}
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-emerald-800 bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              {t('mission.learnMoreCta')}
            </a>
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
                    href="/#news"
                    onClick={scrollToCropAdvisories}
                    className="inline-flex items-center gap-1.5 text-emerald-800 hover:underline"
                  >
                    {t('mission.readAdvisories')}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="/#coverage"
                    onClick={(e) => handleInternalLink(e, '/#coverage')}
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
      <section className="bg-stone-50 py-14 sm:py-16">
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
                            onClick={onOpenRegister}
                            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                          >
                            {selected.ctaLabel} →
                          </button>
                        ) : selected.action === 'ask-ai' ? (
                          <button
                            type="button"
                            onClick={onOpenAskAi}
                            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                          >
                            {selected.ctaLabel} →
                          </button>
                        ) : selected.action === 'news-advisories' ? (
                          <a
                            href="/#news"
                            onClick={scrollToCropAdvisories}
                            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                          >
                            {selected.ctaLabel} →
                          </a>
                        ) : (
                          <a
                            href={selected.href}
                            onClick={(e) => handleInternalLink(e, selected.href)}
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
      <section id="coverage" className="scroll-mt-24 bg-white py-14 sm:py-16">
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

      {/* FILTERABLE NEWS & UPDATES (SUPPORTS BOTH #news AND #advisories) */}
      <section id="news" className="scroll-mt-24 bg-stone-50 py-14 sm:py-16">
        <span id="advisories" className="scroll-mt-24" aria-hidden="true" />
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

          {/* 4 Flat Pill Filter Tabs */}
          <div
            className="mt-6 flex flex-wrap items-center gap-2.5"
            role="tablist"
            aria-label={t('advisories.tabsAria')}
          >
            {newsTabs.map((tab) => {
              const isActive = selectedNewsCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedNewsCategory(tab.id)}
                  className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${
                    isActive
                      ? 'border-emerald-800 bg-emerald-800 font-semibold text-white'
                      : 'border-stone-200 bg-white font-medium text-slate-700 hover:border-stone-300 hover:text-emerald-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            {loading && selectedNewsCategory === 'CROP_ADVISORIES' && liveAdvisories.length === 0 ? (
              Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white p-6"
                />
              ))
            ) : filteredNewsItems.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-base text-slate-500">
                {t('advisories.empty')}
              </div>
            ) : (
              filteredNewsItems.map((item) => {
                const badgeClass =
                  CATEGORY_BADGE_STYLES[item.category] || 'bg-emerald-50 text-emerald-800';
                const badgeLabel =
                  newsCategoryBadges[item.category] || item.topic || t('advisories.modalFallbackTitle');
                return (
                  <article
                    key={item.id}
                    className="flex h-full flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}
                          >
                            {badgeLabel}
                          </span>
                          {item.topic && item.topic !== badgeLabel && (
                            <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              {item.topic}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
                          <MapPin className="h-4 w-4 text-slate-400" />
                          {cleanZoneName(item.zone_name, t('advisories.stateWide'))}
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-bold leading-snug text-slate-900">
                        {item.title}
                      </h3>

                      {item.crop_focus && (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                          <Sprout className="h-4 w-4 shrink-0" />
                          <span>
                            {t('advisories.cropsPrefix')} {item.crop_focus}
                          </span>
                        </p>
                      )}

                      <p className="mt-3 line-clamp-3 text-base leading-relaxed text-slate-600">
                        {item.body}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-4 pt-4">
                      <p className="min-w-0 truncate text-sm text-slate-500">
                        <span className="font-semibold text-slate-800">{item.author_title}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          •
                        </span>
                        <span>{formatDate(item.published_at, t('advisories.upcoming'))}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setReadingUpdate(item)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:border-emerald-700 hover:bg-emerald-50"
                      >
                        {t('advisories.readFull')}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* ACTIVE & UPCOMING PROGRAMMES */}
      <section id="programmes" className="scroll-mt-24 bg-white py-14 sm:py-16">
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
              onClick={onOpenRegister}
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
                  className="h-56 w-[340px] shrink-0 animate-pulse rounded-2xl border border-stone-200 bg-stone-50 p-6 sm:w-[400px] lg:w-[420px]"
                />
              ))}
            </div>
          ) : programmes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-10 text-center text-base text-slate-500">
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
                    className="flex w-[340px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-stone-200 bg-stone-50 p-6 sm:w-[400px] lg:w-[420px]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                          {categoryLabels[prog.category] || prog.category}
                        </span>
                        <span className="inline-flex rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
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
      <section id="ussd" className="scroll-mt-20 bg-stone-50 px-4 py-14 sm:px-6 lg:py-16">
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

      {/* Read Full News / Advisory Modal */}
      <Modal
        isOpen={Boolean(readingUpdate)}
        onClose={() => setReadingUpdate(null)}
        title={readingUpdate?.title || t('advisories.modalFallbackTitle')}
        subtitle={
          readingUpdate
            ? `${newsCategoryBadges[readingUpdate.category] || readingUpdate.topic} • ${cleanZoneName(
                readingUpdate.zone_name,
                t('advisories.stateWide'),
              )} • ${t('advisories.publishedLabel')} ${formatDate(
                readingUpdate.published_at,
                t('advisories.upcoming'),
              )}`
            : ''
        }
        size="lg"
      >
        {readingUpdate && (
          <div className="space-y-5">
            {readingUpdate.crop_focus && (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
                <Sprout className="h-4 w-4" />
                {t('advisories.cropFocusLabel')} {readingUpdate.crop_focus}
              </div>
            )}

            <div className="whitespace-pre-line text-[17px] leading-relaxed text-slate-700">
              {readingUpdate.body}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-slate-500">
              <span>
                {t('advisories.issuedByLabel')}{' '}
                <strong className="text-slate-800">{readingUpdate.author_title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReadingUpdate(null)}
                className="btn-secondary min-h-[44px] px-5 py-2 text-base"
              >
                {t('advisories.closeAdvisory')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
