import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Compass,
  Eye,
  Flower2,
  HeartHandshake,
  MapPin,
  PawPrint,
  RadioTower,
  ShieldCheck,
  Sprout,
  Target,
  Trees,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { PLATEAU_ZONES_LGAS } from '../data/plateauVillages.js';

const DISCIPLINE_ICONS = {
  crops: Sprout,
  livestock: PawPrint,
  agroforestry: Trees,
  'home-economics': HeartHandshake,
  horticulture: Flower2,
  engineering: Wrench,
  extension: RadioTower,
};

const DISCIPLINE_IMAGES = {
  crops: '/image/plateau-harvest.jpeg',
  livestock: '/image/hero-farmer.jpeg',
  agroforestry: '/news/demo-farm-field-day.jpg',
  'home-economics': '/news/wia-processing-workshop.jpg',
  horticulture: '/hero/slide-3-harvest.jpg',
  engineering: '/news/southern-rice-bunding.jpg',
  extension: '/news/extension-field-walk.jpg',
};

const HERO_IMAGE = '/hero/slide-2-extension.jpg';
const DEMO_FARM_IMAGE = '/news/demo-farm-field-day.jpg';

const FALLBACK_ZONES = [
  {
    id: 'northern',
    name: 'Northern Zone',
    headquarters_town: 'Barkin Ladi',
    lgas: PLATEAU_ZONES_LGAS['Northern Zone'],
  },
  {
    id: 'central',
    name: 'Central Zone',
    headquarters_town: 'Pankshin',
    lgas: PLATEAU_ZONES_LGAS['Central Zone'],
  },
  {
    id: 'southern',
    name: 'Southern Zone',
    headquarters_town: 'Shendam',
    lgas: PLATEAU_ZONES_LGAS['Southern Zone'],
  },
];

function cleanZoneName(name, fallback = 'State-wide') {
  if (!name) return fallback;
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

export default function AboutPage({ zones = [], onOpenRegister, onNavigate }) {
  const { t } = useLanguage();
  const [activeDisciplineId, setActiveDisciplineId] = useState('crops');

  const disciplines = t('mission.disciplines');
  const serviceChain = t('coverage.steps');
  const heroStats = t('aboutPage.heroStats');
  const coreMandateItems = t('aboutPage.coreMandateItems');

  const jumpLinks = [
    { id: 'mandate', label: t('aboutPage.jumpBar.mandate') },
    { id: 'technical-disciplines', label: t('aboutPage.jumpBar.disciplines') },
    { id: 'coverage', label: t('aboutPage.jumpBar.coverage') },
    { id: 'demo-farms', label: t('aboutPage.jumpBar.demoFarms') },
  ];

  const activeDiscipline = useMemo(
    () => disciplines.find((d) => d.id === activeDisciplineId) || disciplines[0],
    [disciplines, activeDisciplineId],
  );
  const ActiveDisciplineIcon = DISCIPLINE_ICONS[activeDiscipline?.id] || Sprout;
  const activeDisciplineImage =
    DISCIPLINE_IMAGES[activeDiscipline?.id] || DISCIPLINE_IMAGES.crops;

  const displayZones =
    zones.length > 0
      ? zones.map((zone) => {
          const cleanedName = cleanZoneName(zone.name, t('advisories.stateWide'));
          const fallbackMatch = FALLBACK_ZONES.find(
            (fz) => fz.name.toLowerCase() === cleanedName.toLowerCase(),
          );
          // Prioritise the canonical Plateau LGA lists so every zone always
          // shows its full, accurate set of LGAs (6 + 5 + 6 = 17).
          const canonicalLgas =
            PLATEAU_ZONES_LGAS[cleanedName] || fallbackMatch?.lgas || null;
          const lgas =
            canonicalLgas && canonicalLgas.length > 0
              ? canonicalLgas
              : Array.isArray(zone.lgas) && zone.lgas.length > 0
                ? zone.lgas
                : [];
          return {
            id: zone.id,
            name: cleanedName,
            headquarters_town: zone.headquarters_town || fallbackMatch?.headquarters_town || '',
            blocks_count: zone.blocks_count ?? zone.blocks?.length ?? lgas.length,
            lgas,
          };
        })
      : FALLBACK_ZONES.map((zone) => ({
          ...zone,
          blocks_count: zone.lgas.length,
        }));

  const handleInternalLink = (event, href) => {
    if (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      if (onNavigate) onNavigate(href);
    }
  };

  const scrollToSection = (id) => {
    if (typeof document === 'undefined') return;
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
      {/* HERO / PAGE HEADER — SPLIT LAYOUT WITH FIELD PHOTOGRAPHY */}
      <section className="bg-emerald-950 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
                {t('aboutPage.heroEyebrow')}
              </p>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {t('aboutPage.heroHeadline')}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-emerald-100 sm:text-lg">
                {t('aboutPage.heroSubtitle')}
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {heroStats.map((item) => (
                  <div
                    key={item.value}
                    className="rounded-2xl border border-emerald-800 bg-emerald-900 p-5"
                  >
                    <p className="text-lg font-bold text-white sm:text-xl">{item.value}</p>
                    <p className="mt-1 text-sm text-emerald-200">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl bg-emerald-900">
                <img
                  src={HERO_IMAGE}
                  alt={t('aboutPage.heroImageAlt')}
                  loading="eager"
                  className="h-72 w-full object-cover object-center sm:h-80 lg:h-[420px]"
                />
                <div className="absolute inset-x-4 bottom-4 rounded-xl bg-emerald-950/85 px-3.5 py-2.5 text-xs font-medium leading-snug text-emerald-100 sm:text-[13px]">
                  {t('aboutPage.heroImageCaption')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STICKY QUICK-JUMP BAR */}
      <nav aria-label={t('aboutPage.jumpBar.ariaLabel')} className="sticky top-[76px] z-30 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
          {jumpLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => scrollToSection(link.id)}
              className="whitespace-nowrap rounded-full bg-stone-100 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
            >
              {link.label}
            </button>
          ))}
        </div>
      </nav>

      {/* VISION, MISSION & STATUTORY MANDATE */}
      <section id="mandate" className="scroll-mt-40 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {t('aboutPage.mandateEyebrow')}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('aboutPage.mandateHeading')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('aboutPage.mandateSubheading')}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 sm:p-8">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-800 text-white">
                <Eye className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {t('aboutPage.visionTitle')}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {t('aboutPage.visionBody')}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 sm:p-8">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-800 text-white">
                <Target className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {t('aboutPage.missionTitle')}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {t('aboutPage.missionBody')}
              </p>
            </div>
          </div>

          {/* Core Mandate Cards */}
          <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                <Compass className="h-5 w-5" />
              </span>
              <h3 className="text-xl font-bold text-slate-900">
                {t('aboutPage.coreMandateTitle')}
              </h3>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {coreMandateItems.map((item, idx) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-5"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-800 font-mono text-xs font-bold text-white">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h4 className="mt-3 text-base font-bold text-slate-900">{item.title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 7 CORE TECHNICAL DISCIPLINES EXPLORER */}
      <section id="technical-disciplines" className="scroll-mt-40 bg-stone-50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {t('aboutPage.disciplinesEyebrow')}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('aboutPage.disciplinesHeading')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('aboutPage.disciplinesSubheading')}
            </p>
          </div>

          {/* Interactive 7-Discipline Switcher Tabs */}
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

          {/* Structured Two-Column Active Discipline Detail Card */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                      <ActiveDisciplineIcon className="h-5 w-5" />
                    </span>
                    <span className="inline-flex w-fit items-center rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      {t('mission.activeDisciplinePill')}
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">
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

              <div className="flex flex-col gap-5 lg:col-span-5">
                <div className="relative overflow-hidden rounded-xl bg-stone-200">
                  <img
                    key={activeDiscipline.id}
                    src={activeDisciplineImage}
                    alt={t('aboutPage.disciplineImageAlt', {
                      discipline: activeDiscipline.name,
                    })}
                    loading="lazy"
                    className="h-44 w-full object-cover sm:h-48"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-emerald-950/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                    {activeDiscipline.name}
                  </span>
                </div>

                <div className="flex flex-1 flex-col rounded-xl border border-stone-200/80 bg-stone-50 p-6">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 sm:text-lg">
                      {t('mission.farmerGuidanceHeading')}
                    </h4>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                      {activeDiscipline.seasonalGuidance}
                    </p>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6 text-sm font-semibold">
                    <a
                      href="/#news"
                      onClick={(e) => handleInternalLink(e, '/#news')}
                      className="inline-flex items-center gap-1.5 text-emerald-800 hover:underline"
                    >
                      {t('mission.readAdvisories')}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                    <a
                      href="/contact"
                      onClick={(e) => handleInternalLink(e, '/contact')}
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
        </div>
      </section>

      {/* ZONAL & LGA STRUCTURE + 4-TIER FIELD EXTENSION DELIVERY + 8 DEMO FARMS + CTA */}
      <section id="coverage" className="scroll-mt-40 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {t('coverage.eyebrow')}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('coverage.heading')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('coverage.description')}
            </p>
          </div>

          {/* 4-Tier Field Extension Delivery Pipeline */}
          <div className="mt-8 rounded-2xl border border-stone-200 bg-stone-50 p-6 sm:p-8">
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

          {/* 3 Agricultural Zones & Local Government Areas */}
          <div className="mt-10">
            <h3 className="mb-4 text-xl font-bold text-slate-900">
              {t('coverage.directoryHeading')}
            </h3>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {displayZones.map((zone) => (
                <div
                  key={zone.id}
                  className="rounded-2xl border border-stone-200 bg-white p-6"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-lg font-bold text-slate-900">{zone.name}</h4>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      {zone.blocks_count} {t('coverage.blocksLabel')}
                    </span>
                  </div>

                  {zone.headquarters_town && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        <strong className="font-semibold text-slate-800">
                          {t('coverage.headquartersLabel')}
                        </strong>{' '}
                        {zone.headquarters_town}
                      </span>
                    </p>
                  )}

                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('coverage.lgasLabel')}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {zone.lgas.map((lga) => (
                      <span
                        key={lga}
                        className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {lga}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 8 Demonstration Farms — Two-Column Visual Feature */}
          <div
            id="demo-farms"
            className="mt-10 scroll-mt-40 overflow-hidden rounded-2xl border border-stone-200 bg-stone-50"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div className="relative min-h-[240px] bg-stone-200 lg:min-h-full">
                <img
                  src={DEMO_FARM_IMAGE}
                  alt={t('aboutPage.demoFarmImageAlt')}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-emerald-950/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                  {t('aboutPage.demoFarmImageBadge')}
                </span>
              </div>

              <div className="flex flex-col justify-center p-6 sm:p-8">
                <h3 className="text-xl font-bold text-slate-900">
                  {t('aboutPage.demoFarmsTitle')}
                </h3>
                <p className="mt-2.5 text-base leading-relaxed text-slate-600">
                  {t('aboutPage.demoFarmsBody')}
                </p>

                <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('aboutPage.demoFarmZonesLabel')}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {displayZones.map((zone) => (
                    <span
                      key={zone.id}
                      className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900"
                    >
                      {zone.name}
                    </span>
                  ))}
                </div>

                <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{t('aboutPage.demoFarmsNote')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Closing CTA Card */}
          <div className="mt-10 rounded-3xl bg-emerald-950 p-8 text-white sm:p-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
                  {t('aboutPage.ctaEyebrow')}
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {t('aboutPage.ctaHeading')}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-emerald-100">
                  {t('aboutPage.ctaBody')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"
                >
                  <UserPlus className="h-4 w-4 shrink-0" />
                  {t('aboutPage.ctaRegister')}
                </button>
                <a
                  href="/contact"
                  onClick={(e) => handleInternalLink(e, '/contact')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-stone-100"
                >
                  {t('aboutPage.ctaContact')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
