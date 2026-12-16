import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Layers,
  MapPin,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';
import FadeInSection from '../components/FadeInSection.jsx';
import { api } from '../api/client.js';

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
  CROP_ADVISORIES: 'bg-emerald-100 text-emerald-800',
  ANNOUNCEMENTS: 'bg-sky-100 text-sky-800',
  FIELD_REPORTS: 'bg-indigo-100 text-indigo-800',
};

const ADVISORY_FALLBACK_IMAGES = [
  '/news/crop-advisory-highland.jpg',
  '/news/demo-farm-field-day.jpg',
  '/news/southern-rice-bunding.jpg',
  '/news/plateau-harvest-produce.jpg',
  '/news/extension-field-walk.jpg',
  '/news/wia-processing-workshop.jpg',
];

function resolveNewsImage(item, fallbackIndex = 0) {
  if (item?.imageUrl) return item.imageUrl;
  if (item?.image_url) return item.image_url;
  if (item?.coverImageUrl) return item.coverImageUrl;

  const haystack = `${item?.crop_focus || ''} ${item?.topic || ''} ${item?.title || ''}`.toLowerCase();
  if (/rice|shinkafa|bund|water|irrigat/.test(haystack)) {
    return '/news/southern-rice-bunding.jpg';
  }
  if (/wia|women|mata|process|solar|dry|tomato|tumatir/.test(haystack)) {
    return '/news/wia-processing-workshop.jpg';
  }
  if (/harvest|girbi|storage|sort|post-harvest/.test(haystack)) {
    return '/news/plateau-harvest-produce.jpg';
  }
  if (/demo|ridge|maize|masara|calendar|plant/.test(haystack)) {
    return '/news/demo-farm-field-day.jpg';
  }
  if (/potato|dankali|blight|pest|scout/.test(haystack)) {
    return '/news/crop-advisory-highland.jpg';
  }
  return ADVISORY_FALLBACK_IMAGES[fallbackIndex % ADVISORY_FALLBACK_IMAGES.length];
}

function normalizeNewsCategory(value) {
  const key = String(value || 'ANNOUNCEMENTS')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (key === 'CROP_ADVISORY' || key === 'CROP_ADVISORIES' || key === 'ADVISORY') {
    return 'CROP_ADVISORIES';
  }
  if (key === 'ANNOUNCEMENT' || key === 'ANNOUNCEMENTS' || key === 'NEWS') {
    return 'ANNOUNCEMENTS';
  }
  if (key === 'FIELD_REPORT' || key === 'FIELD_REPORTS' || key === 'REPORT') {
    return 'FIELD_REPORTS';
  }
  return key;
}

function parseCropList(cropFocus) {
  if (!cropFocus) return [];
  return String(cropFocus)
    .split(/[,;&]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const ABOUT_SUMMARY_ICONS = {
  disciplines: Layers,
  'vea-network': Users,
  'demo-farms': Sprout,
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

  const aboutSummaryCards = t('mission.summaryCards');
  const quickActions = t('quickAccess.items');
  const categoryLabels = t('programmes.categories');
  const statusLabels = t('programmes.statuses');
  const newsTabs = t('advisories.tabs');
  const newsCategoryBadges = t('advisories.categoryBadges');
  const newsReadLinks = t('advisories.readLinks');
  const localizedAnnouncements = t('advisories.announcements');
  const localizedFieldReports = t('advisories.fieldReports');

  // Interactive sections
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideTimerKey, setSlideTimerKey] = useState(0);
  const [heroMounted, setHeroMounted] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const statsSectionRef = useRef(null);
  const [activeQuickAction, setActiveQuickAction] = useState(0);
  const [selectedNewsCategory, setSelectedNewsCategory] = useState('ALL');
  const [showAllNews, setShowAllNews] = useState(false);
  const [readingUpdate, setReadingUpdate] = useState(null);
  const [programmePage, setProgrammePage] = useState(0);
  const [selectedProgramme, setSelectedProgramme] = useState(null);
  const [ussdJumpRequest, setUssdJumpRequest] = useState(null);
  const [liveNews, setLiveNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState('');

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

  const totalProgrammePages = Math.max(1, Math.ceil(programmes.length / 3));

  useEffect(() => {
    setProgrammePage((prev) => (prev >= totalProgrammePages ? 0 : prev));
  }, [totalProgrammePages]);

  // Load live PUBLISHED articles from GET /api/news
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await api.get('/news');
        if (cancelled) return;
        setLiveNews(Array.isArray(res?.news) ? res.news : []);
        setNewsError('');
      } catch (err) {
        if (cancelled) return;
        setLiveNews([]);
        setNewsError(err?.message || 'Unable to load live News & Updates.');
      } finally {
        if (!cancelled) setNewsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleProgrammes = useMemo(
    () => programmes.slice(programmePage * 3, programmePage * 3 + 3),
    [programmes, programmePage],
  );

  // Escape-key & body scroll lock for full article / programme details modals
  useEffect(() => {
    if (!readingUpdate && !selectedProgramme) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setReadingUpdate(null);
        setSelectedProgramme(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [readingUpdate, selectedProgramme]);

  // Live published articles from the staff portal (GET /api/news)
  const mappedLiveNews = useMemo(
    () =>
      liveNews.map((item, idx) => {
        const category = normalizeNewsCategory(item.category);
        return {
          ...item,
          id: `news-${item.id}`,
          category,
          topic: item.category,
          zone_name: item.zone || 'State-wide',
          crop_focus: item.cropFocus || '',
          author_title: item.authorTitle || item.authorName || 'PADP Communications Desk',
          author_name: item.authorName || '',
          published_at: item.publishedAt || item.createdAt,
          body: item.content || item.summary || '',
          summary: item.summary || '',
          imageUrl: item.coverImageUrl || resolveNewsImage(item, idx),
        };
      }),
    [liveNews],
  );

  // Combine live News & Updates (or bilingual fallback content) with live Crop
  // Advisories from /api/public/overview
  const allNewsItems = useMemo(() => {
    const mappedAdvisories = liveAdvisories.map((adv, idx) => ({
      ...adv,
      id: `adv-${adv.id}`,
      category: 'CROP_ADVISORIES',
      imageUrl: resolveNewsImage(adv, idx),
    }));

    const useFallbackUpdates = !newsLoading && mappedLiveNews.length === 0;

    const announcements = (
      useFallbackUpdates && Array.isArray(localizedAnnouncements) ? localizedAnnouncements : []
    ).map((item, idx) => ({
      ...item,
      imageUrl: resolveNewsImage(item, idx),
    }));

    const fieldReports = (
      useFallbackUpdates && Array.isArray(localizedFieldReports) ? localizedFieldReports : []
    ).map((item, idx) => ({
      ...item,
      imageUrl: resolveNewsImage(item, idx),
    }));

    return [...mappedAdvisories, ...mappedLiveNews, ...announcements, ...fieldReports].sort(
      (a, b) => parseSortableTime(b.published_at) - parseSortableTime(a.published_at),
    );
  }, [
    liveAdvisories,
    mappedLiveNews,
    newsLoading,
    localizedAnnouncements,
    localizedFieldReports,
  ]);

  const filteredNewsItems = useMemo(() => {
    if (selectedNewsCategory === 'ALL') return allNewsItems;
    return allNewsItems.filter((item) => item.category === selectedNewsCategory);
  }, [allNewsItems, selectedNewsCategory]);

  const visibleNewsItems = useMemo(
    () => (showAllNews ? filteredNewsItems : filteredNewsItems.slice(0, 3)),
    [filteredNewsItems, showAllNews],
  );

  const handleSelectNewsCategory = (categoryId) => {
    setSelectedNewsCategory(categoryId);
    setShowAllNews(false);
  };

  const scrollToCropAdvisories = (event) => {
    if (event) event.preventDefault();
    setSelectedNewsCategory('CROP_ADVISORIES');
    setShowAllNews(false);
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
        <div className="absolute inset-0 bg-emerald-950/45" aria-hidden="true" />

        {/* Centered, Decluttered Hero Content */}
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
          <h1 className="hero-fade-up-1 text-3xl font-bold leading-[1.12] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[54px]">
            {t('hero.headline')}
          </h1>

          <p className="hero-fade-up-2 mt-5 max-w-2xl text-base leading-relaxed text-stone-100 drop-shadow-sm sm:text-lg">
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
            <p className="text-4xl font-bold tracking-tight text-emerald-800 sm:text-5xl">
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
            <p className="text-4xl font-bold tracking-tight text-emerald-800 sm:text-5xl">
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

      {/* CONCISE ABOUT PADP SUMMARY */}
      <FadeInSection>
        <section id="mission" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column — Concise Institutional Overview */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
                {t('mission.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                {t('mission.headline')}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                {t('mission.subheadline')}
              </p>

              <a
                href="/about"
                onClick={(e) => handleInternalLink(e, '/about')}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                {t('mission.learnMoreCta')}
              </a>
            </div>

            {/* Right Column — 3 Compact Summary Cards */}
            <div className="space-y-4 lg:col-span-6">
              {aboutSummaryCards.map((card) => {
                const Icon = ABOUT_SUMMARY_ICONS[card.id] || Sprout;
                return (
                  <div
                    key={card.id}
                    className="flex items-start gap-4 rounded-2xl bg-stone-50 p-5"
                  >
                    <span className="shrink-0 rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{card.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {card.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        </section>
      </FadeInSection>

      {/* QUICK ACCESS — INTERACTIVE TWO-COLUMN SPLIT SELECTOR */}
      <FadeInSection>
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
      </FadeInSection>

      {/* FILTERABLE NEWS & UPDATES — CLEAN 3-CARD IMAGE PREVIEW (SUPPORTS #news & #advisories) */}
      <FadeInSection>
        <section id="news" className="scroll-mt-24 bg-white">
        <span id="advisories" className="scroll-mt-24" aria-hidden="true" />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
              {t('advisories.eyebrow')}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('advisories.heading')}
            </h2>
            <p className="mt-3 text-base text-slate-600">
              {t('advisories.description')}
            </p>
          </div>

          {/* 4 Flat Pill Filter Tabs */}
          <div
            className="mt-7 flex flex-wrap items-center gap-2.5"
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
                  onClick={() => handleSelectNewsCategory(tab.id)}
                  className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${
                    isActive
                      ? 'border-emerald-800 bg-emerald-800 font-semibold text-white'
                      : 'border-stone-200 bg-stone-50 font-medium text-slate-700 hover:border-stone-300 hover:text-emerald-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {newsError && !newsLoading && liveNews.length === 0 && (
            <p
              className="mt-5 flex items-start gap-2 rounded-xl bg-stone-50 px-4 py-3 text-sm text-slate-600"
              role="status"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                Live News &amp; Updates are temporarily unavailable. Showing recent archived
                highlights.
              </span>
            </p>
          )}

          {/* 3-Card Image Preview Grid */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {(newsLoading || loading) && allNewsItems.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-stone-50"
                >
                  <div className="aspect-[16/10] w-full animate-pulse bg-emerald-950/10" />
                  <div className="space-y-3 p-6">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-stone-200" />
                    <div className="h-5 w-full animate-pulse rounded bg-stone-200" />
                    <div className="h-4 w-5/6 animate-pulse rounded bg-stone-200" />
                  </div>
                </div>
              ))
            ) : visibleNewsItems.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-10 text-center text-base text-slate-500">
                {t('advisories.empty')}
              </div>
            ) : (
              visibleNewsItems.map((item) => {
                const badgeClass =
                  CATEGORY_BADGE_STYLES[item.category] || 'bg-emerald-100 text-emerald-800';
                const badgeLabel =
                  newsCategoryBadges[item.category] ||
                  item.topic ||
                  t('advisories.modalFallbackTitle');
                const readLinkLabel =
                  newsReadLinks[item.category] || t('advisories.readFull');

                return (
                  <article
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setReadingUpdate(item)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setReadingUpdate(item);
                      }
                    }}
                    className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-stone-50 transition-colors hover:bg-stone-100/80 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                  >
                    {/* Top Card Image */}
                    <div className="aspect-[16/10] w-full overflow-hidden bg-emerald-950/10">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    {/* Card Content */}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center gap-2.5 text-xs">
                          <span
                            className={`rounded-full px-2.5 py-1 font-semibold ${badgeClass}`}
                          >
                            {badgeLabel}
                          </span>
                          <span className="text-slate-500">
                            • {formatDate(item.published_at, t('advisories.upcoming'))}
                          </span>
                        </div>

                        <h3 className="mt-3.5 line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                          {item.title}
                        </h3>

                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {item.summary || item.body}
                        </p>
                      </div>

                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                        {readLinkLabel}
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {filteredNewsItems.length > 3 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllNews((prev) => !prev)}
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-stone-50"
              >
                {showAllNews ? t('advisories.showLessCta') : t('advisories.viewAllCta')}
              </button>
            </div>
          )}
        </div>
        </section>
      </FadeInSection>

      {/* ACTIVE & UPCOMING PROGRAMMES — ALIGNED 3-CARD GRID + ARROW PAGINATION */}
      <FadeInSection>
        <section id="programmes" className="scroll-mt-24 bg-stone-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
                {t('programmes.eyebrow')}
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                {t('programmes.heading')}
              </h2>
              <p className="mt-3 text-base text-slate-600">
                {t('programmes.description')}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setProgrammePage((prev) => Math.max(0, prev - 1))}
                  disabled={programmePage <= 0}
                  aria-label={t('programmes.prevPageAria')}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setProgrammePage((prev) => Math.min(totalProgrammePages - 1, prev + 1))
                  }
                  disabled={programmePage >= totalProgrammePages - 1}
                  aria-label={t('programmes.nextPageAria')}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenRegister}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                {t('programmes.registerCta')}
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {loading && programmes.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-6"
                />
              ))
            ) : visibleProgrammes.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-base text-slate-500">
                {t('programmes.empty')}
              </div>
            ) : (
              visibleProgrammes.map((prog) => {
                const isActiveStatus = String(prog.status || '').toUpperCase() === 'ACTIVE';
                const statusBadgeClass = isActiveStatus
                  ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-700'
                  : 'border border-sky-200/80 bg-sky-50 text-sky-700';

                return (
                  <article
                    key={prog.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedProgramme(prog)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedProgramme(prog);
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 transition-colors hover:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                            {categoryLabels[prog.category] || prog.category}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass}`}
                          >
                            {formatStatusLabel(prog.status, statusLabels)}
                          </span>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-slate-500">
                          {cleanZoneName(prog.zone_name, t('advisories.stateWide'))}
                        </span>
                      </div>

                      <h3 className="mt-4 line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                        {prog.title}
                      </h3>

                      {prog.description && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {prog.description}
                        </p>
                      )}
                    </div>

                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                      {t('programmes.viewDetailsCta')}
                    </span>
                  </article>
                );
              })
            )}
          </div>
        </div>
        </section>
      </FadeInSection>

      {/* COMPACT, FLAT SOLID-COLOR USSD SECTION FOR BASIC NON-INTERNET PHONES */}
      <section id="ussd" className="scroll-mt-20 bg-white px-4 py-14 sm:px-6 lg:py-16">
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

      {/* Click-to-Read Full Article Modal (Zero Horizontal Divider Lines) */}
      {readingUpdate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-article-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setReadingUpdate(null);
            }
          }}
        >
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            {/* Full-Width Top Photograph with Floating Close Button */}
            <div className="relative h-56 w-full shrink-0 bg-emerald-950/10 sm:h-64">
              <img
                src={readingUpdate.imageUrl}
                alt={readingUpdate.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setReadingUpdate(null)}
                aria-label={t('advisories.closeModalAria')}
                className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Article Content */}
            <div className="overflow-y-auto p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span
                  className={`rounded-full px-2.5 py-1 font-semibold ${
                    CATEGORY_BADGE_STYLES[readingUpdate.category] ||
                    'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {newsCategoryBadges[readingUpdate.category] ||
                    readingUpdate.topic ||
                    t('advisories.modalFallbackTitle')}
                </span>
                <span className="text-slate-500">
                  • {formatDate(readingUpdate.published_at, t('advisories.upcoming'))}
                </span>
              </div>

              <h3
                id="news-article-modal-title"
                className="mt-4 text-2xl font-bold leading-snug tracking-tight text-slate-900 sm:text-3xl"
              >
                {readingUpdate.title}
              </h3>

              {/* Issuing Desk & Zone Metadata Block */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-stone-50 px-4 py-3 text-sm text-slate-600">
                <span>
                  {t('advisories.issuedByLabel')}:{' '}
                  <strong className="font-semibold text-slate-900">
                    {readingUpdate.author_title}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0 text-emerald-700" />
                  <strong className="font-semibold text-slate-900">
                    {cleanZoneName(readingUpdate.zone_name, t('advisories.stateWide'))}
                  </strong>
                </span>
              </div>

              {/* Affected Crops as Soft bg-stone-100 Pills */}
              {parseCropList(readingUpdate.crop_focus).length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('advisories.cropFocusLabel')}:
                  </span>
                  {parseCropList(readingUpdate.crop_focus).map((crop) => (
                    <span
                      key={crop}
                      className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-800"
                    >
                      {crop}
                    </span>
                  ))}
                </div>
              )}

              {/* Full Multi-Paragraph Article Text */}
              <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-700">
                {String(readingUpdate.body || '')
                  .split(/\n\s*\n/)
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={() => setReadingUpdate(null)}
                  className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  {t('advisories.closeAdvisory')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Click-to-View Programme Details Modal (Zero Horizontal Divider Lines) */}
      {selectedProgramme && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="programme-details-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProgramme(null);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  {categoryLabels[selectedProgramme.category] || selectedProgramme.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    String(selectedProgramme.status || '').toUpperCase() === 'ACTIVE'
                      ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-700'
                      : 'border border-sky-200/80 bg-sky-50 text-sky-700'
                  }`}
                >
                  {formatStatusLabel(selectedProgramme.status, statusLabels)}
                </span>
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {cleanZoneName(selectedProgramme.zone_name, t('advisories.stateWide'))}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProgramme(null)}
                aria-label={t('programmes.closeModalAria')}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-slate-700 transition-colors hover:bg-stone-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3
              id="programme-details-modal-title"
              className="mt-4 text-2xl font-bold leading-snug tracking-tight text-slate-900"
            >
              {selectedProgramme.title}
            </h3>

            {selectedProgramme.description && (
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-slate-600">
                {selectedProgramme.description}
              </p>
            )}

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-stone-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('programmes.scopeLabel')}
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {cleanZoneName(selectedProgramme.zone_name, t('advisories.stateWide'))}
                </p>
              </div>

              <div className="rounded-xl bg-stone-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('programmes.leadUnitLabel')}
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {selectedProgramme.department_name || t('programmes.leadUnitFallback')}
                </p>
              </div>

              <div className="rounded-xl bg-stone-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('programmes.targetParticipantsLabel')}
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {Number.isFinite(Number(selectedProgramme.target_participants)) &&
                  Number(selectedProgramme.target_participants) > 0
                    ? Number(selectedProgramme.target_participants).toLocaleString('en-NG')
                    : t('programmes.targetParticipantsFallback')}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedProgramme(null)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-stone-50"
              >
                {t('programmes.closeModal')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedProgramme(null);
                  if (onOpenRegister) onOpenRegister();
                }}
                className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                {t('programmes.registerToParticipateCta')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
