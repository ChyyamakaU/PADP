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
const WIA_IMAGE = '/news/wia-processing-workshop.jpg';

const ABOUT_TABS = [
  { id: 'vision-mission', label: 'Vision & Mission' },
  { id: 'core-mandates', label: '10 Core Mandates' },
  { id: 'technical-disciplines', label: '7 Technical Disciplines' },
  { id: 'field-reach', label: 'Field Reach' },
  { id: 'wia-partners', label: 'WIA & Partners' },
];

const CORE_MANDATES = [
  {
    number: '01',
    title: 'Increase Agricultural Production',
    description:
      'Promote increased food-crop production through improved agricultural techniques, technology adoption, and appropriate support services.',
  },
  {
    number: '02',
    title: "Improve Farmers' Income & Living Standards",
    description:
      'Support smallholder farmers in improving productivity, farm income, and their general standard of living.',
  },
  {
    number: '03',
    title: 'Promote Improved Agricultural Technologies',
    description:
      'Encourage the adoption of proven agricultural technologies through research, demonstration plots, technical advice, and extension services.',
  },
  {
    number: '04',
    title: 'Strengthen Agricultural Extension Services',
    description:
      'Provide effective agricultural information, education, and technical assistance to farmers through organized extension personnel and field activities.',
  },
  {
    number: '05',
    title: 'Improve Agricultural Input Distribution',
    description:
      'Historically supported the distribution of quality agricultural inputs and the development of commercialized input distribution arrangements.',
  },
  {
    number: '06',
    title: 'Promote Adaptive Agricultural Research',
    description:
      'Encourage on-farm research, agricultural trials, and the identification of technologies suitable for the agricultural conditions of Plateau State.',
  },
  {
    number: '07',
    title: 'Support Rural Infrastructure Development',
    description:
      'Contribute to agricultural development through rural roads, water supply, and supporting agricultural infrastructure.',
  },
  {
    number: '08',
    title: 'Strengthen Institutional Capacity',
    description:
      'Develop the management, planning, supervision, and operational capacity required to deliver agricultural development services.',
  },
  {
    number: '09',
    title: 'Promote Food Security',
    description:
      'Contribute to food security by increasing agricultural production, supporting farmers, and encouraging improved farming practices.',
  },
  {
    number: '10',
    title: 'Strengthen Programme Planning & Evaluation',
    description:
      'Ensure that agricultural interventions are planned, implemented, monitored, and evaluated against defined objectives and performance indicators.',
  },
];

const FIELD_REACH_LEVELS = [
  {
    step: '01',
    title: 'Zone',
    subtitle: 'Northern (Barkin Ladi) • Central (Pankshin) • Southern (Shendam)',
  },
  {
    step: '02',
    title: 'LGA / Block',
    subtitle: '17 Local Government Areas with LGA-level extension supervision',
  },
  {
    step: '03',
    title: 'Cell',
    subtitle: 'Village Extension Agent (VEA) extension cell',
  },
  {
    step: '04',
    title: 'Village / Community',
    subtitle: 'Farming villages, communities, and rural households',
  },
  {
    step: '05',
    title: 'Contact Farmer / Farmer Group',
    subtitle: 'Contact farmers, WIA groups, and farmer cooperatives',
  },
];

const REACH_METRICS = [
  {
    value: '3',
    label: 'Agricultural Zones',
    detail: 'Northern • Central • Southern coordination hubs',
  },
  {
    value: '17',
    label: 'Local Government Areas',
    detail: 'Complete state coverage through extension blocks and cells',
  },
  {
    value: '8',
    label: 'Demonstration Farms',
    detail: 'Adaptive field learning sites hosting farmer field days',
  },
];

const WIA_HIGHLIGHTS = [
  'Post-harvest processing, hygienic solar drying, and collective packaging',
  'Household nutrition planning using local Plateau staples',
  'Cooperative bookkeeping, group record-keeping, and market readiness',
];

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
  const [activeTab, setActiveTab] = useState('vision-mission');

  const disciplines = t('mission.disciplines');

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

  return (
    <div className="bg-slate-50/60 font-sans text-slate-900">
      {/* INSTITUTIONAL OVERVIEW HEADER */}
      <section
        aria-label="Institutional overview"
        className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 ring-1 ring-inset ring-emerald-700/15">
              INSTITUTIONAL OVERVIEW • EST. 1985–1987
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Strengthening Agriculture &amp; Rural Livelihoods Across Plateau State
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              The Plateau Agricultural Development Programme (PADP) was established to support
              agricultural production, improve rural farming livelihoods, and strengthen
              agricultural development across Plateau State, Nigeria. Initiated with a
              facilitation team in July 1985, full state-level operations commenced in June 1987.
              Note: The historical planning baseline of ~365,504 farm families represents planning
              figures and is not the current active farmer population.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div className="bg-white border border-slate-200/80 rounded-xl p-4">
                <p className="text-base font-bold text-slate-900">July 1985</p>
                <p className="mt-1 text-sm leading-snug text-slate-600">
                  Project Facilitation Team Launched
                </p>
              </div>
              <div className="bg-white border border-slate-200/80 rounded-xl p-4">
                <p className="text-base font-bold text-slate-900">June 1987</p>
                <p className="mt-1 text-sm leading-snug text-slate-600">
                  Full State-Level Operations Commenced
                </p>
              </div>
              <div className="bg-white border border-slate-200/80 rounded-xl p-4">
                <p className="text-base font-bold text-slate-900">~365,504</p>
                <p className="mt-1 text-sm leading-snug text-slate-600">
                  Historical Farm Family Planning Baseline
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-3">
              <div className="rounded-xl overflow-hidden">
                <img
                  src={HERO_IMAGE}
                  alt={t('aboutPage.heroImageAlt')}
                  loading="lazy"
                  className="h-56 w-full object-cover object-center sm:h-64 lg:h-72"
                />
              </div>
              <p className="mt-3 px-1 text-xs font-medium leading-snug text-slate-600">
                Field extension advisory • Plateau State farming communities
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PILL TAB SWITCHER */}
      <nav
        aria-label="About PADP section tabs"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div
          role="tablist"
          className="bg-slate-100/90 rounded-full p-1.5 inline-flex flex-wrap gap-1"
        >
          {ABOUT_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={
                  isActive
                    ? 'bg-emerald-700 text-white rounded-full px-4 py-2 text-sm font-medium'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70 rounded-full px-4 py-2 text-sm font-medium'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* VISION & MISSION TAB */}
      {activeTab === 'vision-mission' && (
        <section id="vision-mission" className="bg-slate-50/60 pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              INSTITUTIONAL FOUNDATION
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Vision &amp; Mission
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('aboutPage.mandateSubheading')}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="relative">
              <img
                src={HERO_IMAGE}
                alt={t('aboutPage.heroImageAlt')}
                loading="lazy"
                className="h-64 w-full object-cover object-center sm:h-80"
              />
              <span className="absolute left-4 top-4 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                3 Zones • 17 LGAs • 8 Demo Farms
              </span>
            </div>
            <p className="p-4 text-sm font-medium leading-snug text-slate-600">
              {t('aboutPage.heroImageCaption')}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                <Eye className="h-4 w-4" />
                OUR VISION
              </span>
              <p className="mt-5 text-lg leading-relaxed text-slate-700">
                {t('aboutPage.visionBody')}
              </p>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                <Target className="h-4 w-4" />
                OUR MISSION
              </span>
              <p className="mt-5 text-lg leading-relaxed text-slate-700">
                {t('aboutPage.missionBody')}
              </p>
            </article>
          </div>
        </div>
        </section>
      )}

      {/* 10 CORE MANDATES TAB */}
      {activeTab === 'core-mandates' && (
        <section id="core-mandates" className="bg-slate-50/60 pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white">
              <Compass className="h-4 w-4" />
              INSTITUTIONAL MANDATE
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              The 10 Core Mandate Areas
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              PADP operates across 10 statutory mandate areas established to advance rural
              agriculture across Plateau State.
            </p>
          </div>

          <div className="mt-8 bg-white border border-slate-200/80 rounded-2xl p-6 lg:p-8">
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                10 MANDATES
              </span>
              <h3 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
                Explore PADP&apos;s 10 Core Mandate Areas
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Overview of all 10 mandate areas, operational goals, and farming support focus.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
              {CORE_MANDATES.map((mandate) => (
                <article
                  key={mandate.number}
                  className="bg-white border border-slate-200/80 rounded-xl p-5"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-emerald-700 font-mono text-xs font-bold text-white">
                    {mandate.number}
                  </span>
                  <h4 className="mt-3 text-base font-bold leading-snug text-slate-900">
                    {mandate.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {mandate.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
        </section>
      )}

      {/* 7 TECHNICAL DISCIPLINES TAB */}
      {activeTab === 'technical-disciplines' && (
        <section id="technical-disciplines" className="bg-slate-50/60 pb-16 sm:pb-20">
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
                  className={`rounded-xl border border-slate-200/80 px-4 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900/20 ${
                    isActive
                      ? 'bg-emerald-700 font-semibold text-white'
                      : 'bg-white font-medium text-slate-700 hover:bg-emerald-700 hover:text-white'
                  }`}
                >
                  {disc.name}
                </button>
              );
            })}
          </div>

          {/* Structured Two-Column Active Discipline Detail Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
                      <ActiveDisciplineIcon className="h-5 w-5" />
                    </span>
                    <span className="inline-flex w-fit items-center rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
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
                <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                  <img
                    key={activeDiscipline.id}
                    src={activeDisciplineImage}
                    alt={t('aboutPage.disciplineImageAlt', {
                      discipline: activeDiscipline.name,
                    })}
                    loading="lazy"
                    className="h-44 w-full object-cover sm:h-48"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                    {activeDiscipline.name}
                  </span>
                </div>

                <div className="flex flex-1 flex-col rounded-xl border border-slate-200/80 bg-white p-6">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 sm:text-lg">
                      {t('mission.farmerGuidanceHeading')}
                    </h4>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                      {activeDiscipline.seasonalGuidance}
                    </p>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-6 text-sm font-semibold">
                    <a
                      href="/#news"
                      onClick={(e) => handleInternalLink(e, '/#news')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-emerald-700 transition-colors hover:bg-emerald-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    >
                      {t('mission.readAdvisories')}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                    <a
                      href="/contact"
                      onClick={(e) => handleInternalLink(e, '/contact')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-slate-700 transition-colors hover:bg-emerald-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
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
      )}

      {/* FIELD REACH TAB */}
      {activeTab === 'field-reach' && (
        <section id="field-reach" className="bg-slate-50/60 pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {t('coverage.eyebrow')}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              How PADP Reaches Every Farmer
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('coverage.description')}
            </p>
          </div>

          {/* Reach Metrics */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {REACH_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-slate-200/80 bg-white p-5"
              >
                <p className="text-3xl font-bold text-emerald-700">{metric.value}</p>
                <h3 className="mt-2 text-base font-bold text-slate-900">{metric.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{metric.detail}</p>
              </div>
            ))}
          </div>

          {/* Field Extension Delivery Chain */}
          <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
            <h3 className="text-xl font-bold text-slate-900">
              Field Extension Delivery Chain
            </h3>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {FIELD_REACH_LEVELS.map((node) => (
                <div
                  key={node.step}
                  className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-4"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 font-mono text-xs font-bold text-white">
                    {node.step}
                  </span>
                  <h4 className="mt-3 text-sm font-bold leading-snug text-slate-900">
                    {node.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {node.subtitle}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Agricultural Zones & Local Government Areas */}
          <div className="mt-12">
            <h3 className="mb-4 text-xl font-bold text-slate-900">
              {t('coverage.directoryHeading')}
            </h3>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {displayZones.map((zone) => (
                <div
                  key={zone.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-lg font-bold text-slate-900">{zone.name}</h4>
                    <span className="shrink-0 rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-semibold text-white">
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
                        className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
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
            className="mt-12 scroll-mt-40 overflow-hidden rounded-2xl border border-slate-200/80 bg-white"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div className="relative min-h-[240px] bg-white lg:min-h-full">
                <img
                  src={DEMO_FARM_IMAGE}
                  alt={t('aboutPage.demoFarmImageAlt')}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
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
                      className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                    >
                      {zone.name}
                    </span>
                  ))}
                </div>

                <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{t('aboutPage.demoFarmsNote')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </section>
      )}

      {/* WIA & PARTNERS TAB */}
      {activeTab === 'wia-partners' && (
        <section id="wia-partners" className="bg-slate-50/60 pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              WOMEN IN AGRICULTURE
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Women in Agriculture (WIA)
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              PADP works alongside women farmers, cooperatives, and rural communities to
              strengthen livelihoods across Plateau State.
            </p>
          </div>

          {/* WIA Spotlight */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="relative min-h-[260px] lg:col-span-5 lg:min-h-full">
                <img
                  src={WIA_IMAGE}
                  alt="Women in Agriculture (WIA) post-harvest processing workshop in Plateau State"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                  WOMEN IN AGRICULTURE (WIA)
                </span>
              </div>

              <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
                <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  Empowering Women Farmers &amp; Rural Cooperatives
                </h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Through the Women in Agriculture (WIA) unit, PADP supports women farmers and
                  rural cooperatives with practical value-addition skills, household nutrition
                  guidance, and collective organization across Plateau State.
                </p>

                <ul className="mt-5 space-y-3 text-sm text-slate-700 sm:text-[15px]">
                  {WIA_HIGHLIGHTS.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  <a
                    href="/contact"
                    onClick={(e) => handleInternalLink(e, '/contact')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                  >
                    Connect with the WIA Desk
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Closing CTA Card */}
          <div className="mt-14 rounded-3xl border border-slate-200/80 bg-[#0A3622] p-8 text-white sm:p-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-white">
                  {t('aboutPage.ctaEyebrow')}
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {t('aboutPage.ctaHeading')}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-white">
                  {t('aboutPage.ctaBody')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-6 py-3 text-sm font-semibold text-[#0A3622] transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                >
                  <UserPlus className="h-4 w-4 shrink-0" />
                  {t('aboutPage.ctaRegister')}
                </button>
                <a
                  href="/contact"
                  onClick={(e) => handleInternalLink(e, '/contact')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                >
                  {t('aboutPage.ctaContact')}
                </a>
              </div>
            </div>
          </div>
        </div>
        </section>
      )}
    </div>
  );
}
