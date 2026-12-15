import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { cleanZoneName, formatRoleProfileTitle, getRoleLevel } from '../utils/roles.js';
import Modal from './Modal.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'M&E Dashboard', icon: BarChart3, levels: [1, 2, 3, 4] },
  { id: 'farmers', label: 'Farmer Registry', icon: Users, levels: [1, 2, 3, 4] },
  { id: 'extension', label: 'Extension Hub', icon: ClipboardCheck, levels: [1, 2, 3, 4] },
  { id: 'programmes', label: 'Programmes', icon: BookOpen, levels: [1, 2, 3, 4] },
  { id: 'admin', label: 'Org & Audit', icon: ShieldCheck, levels: [1] },
];

export const LEVEL_HIERARCHY_META = {
  1: {
    level: 1,
    badge: 'Level 1 • HQ Admin',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/15',
    shortScope: 'Statewide (All Zones, Blocks, Cells & Villages)',
    summary:
      'Statewide read/write across all zones, full Org & Audit administration, and statewide farmer verification override.',
    canDo: [
      'View and filter M&E analytics across all Plateau State zones',
      'Register, verify (Pending → Verified), reject, and export farmers statewide (CSV)',
      'Create and manage staff accounts across Levels 1–4',
      'Create and manage Zones, Blocks, Cells, and Villages',
      'Publish State-wide or zone-specific crop advisories and programmes',
      'Review complete security audit trail and all USSD gateway logs',
    ],
    restricted: [
      'Cannot deactivate your own active HQ administrator account',
    ],
  },
  2: {
    level: 2,
    badge: 'Level 2 • Zonal Manager',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/15',
    shortScope: 'Zone-Scoped (All Blocks, Cells & Villages in Assigned Zone)',
    summary:
      'Zonal oversight across assigned zone; verifies/escalates farmers, creates zonal programmes, and publishes zonal advisories.',
    canDo: [
      'View M&E metrics and export farmers CSV strictly for your assigned zone',
      'Register and verify/escalate farmers (Pending → Verified) within your zone',
      'Log extension visits, respond to queries, and publish advisories for your zone',
      'Create zonal programmes and manage participant attendance within your zone',
      'Add villages within your assigned zone',
    ],
    restricted: [
      'Cannot view, verify, or export farmers from other agricultural zones',
      'Cannot access HQ Org & Audit Administration or manage staff accounts (requires Level 1 HQ Admin)',
      'Cannot create new Zones, Blocks, or Cells (requires Level 1 HQ Admin)',
      'Cannot publish State-wide advisories or access cross-zone audit trails',
    ],
  },
  3: {
    level: 3,
    badge: 'Level 3 • Block Supervisor',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/15',
    shortScope: 'Block / LGA-Scoped (Primary Frontline Farmer Verifier)',
    summary:
      'Primary frontline farmer verifier for assigned Block/LGA (with Level 2 & Level 1 escalation override); reviews visits, queries, AI cases, and participants.',
    canDo: [
      'Serve as primary frontline farmer verifier (Pending → Verified) within your assigned Block / LGA',
      'Register farmers and assign Cell / Village placements within your assigned Block',
      'Log and review field visits, complete follow-ups, and respond to farmer support queries in your Block',
      'Run VEA AI research & review escalated AI crop cases within your Block',
      'Enroll farmers and manage programme attendance within your assigned Block',
    ],
    restricted: [
      'Cannot view or verify farmers outside your assigned Block / LGA',
      'Cannot create statewide or zonal programmes or publish crop advisories (requires Level 1 or Level 2)',
      'Cannot export CSV files or view USSD gateway logs (NDPA 2023 privacy protection)',
      'Cannot access HQ Org & Audit Administration or manage staff accounts',
    ],
  },
  4: {
    level: 4,
    badge: 'Level 4 • Field Officer (VEA)',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/15',
    shortScope: 'Cell & Village-Scoped (Submits Pending Registrations)',
    summary:
      'Submits Pending farmer registrations, logs field visits & follow-ups, responds to queries, runs VEA AI cases, and marks attendance; cannot self-verify.',
    canDo: [
      'View farmers, visits, and support queries strictly within your assigned Cell & Villages',
      'Register new farmers (submitted as Pending for Level 3 Block Supervisor verification)',
      'Log field visits and mark follow-ups completed for farmers in your assigned Cell',
      'Respond to farmer support queries and run VEA AI crop cases in your scope',
      'Enroll Cell farmers into eligible programmes and mark participant attendance',
    ],
    restricted: [
      'Cannot verify, approve, or self-approve farmer registrations (requires Level 3 Block Supervisor, Level 2 Zonal Manager, or Level 1 HQ Admin)',
      'Cannot create programmes or publish crop advisories',
      'Cannot export CSV files or view USSD gateway logs',
      'Cannot access Org & Audit Administration or other Cells / Blocks',
    ],
  },
};

export const ROLE_HIERARCHY_META = {
  PM: LEVEL_HIERARCHY_META[1],
  HQ_ADMIN: LEVEL_HIERARCHY_META[1],
  PROGRAMME_MANAGER: LEVEL_HIERARCHY_META[1],
  ZONAL_SUPERVISOR: LEVEL_HIERARCHY_META[2],
  ZONAL_MANAGER: LEVEL_HIERARCHY_META[2],
  BLOCK_SUPERVISOR: LEVEL_HIERARCHY_META[3],
  FIELD_OFFICER: LEVEL_HIERARCHY_META[4],
  VEA: LEVEL_HIERARCHY_META[4],
};

export function getHierarchyMeta(userOrRole) {
  const level = getRoleLevel(userOrRole) || 4;
  return LEVEL_HIERARCHY_META[level] || LEVEL_HIERARCHY_META[4];
}

export function formatUserGeoScope(user) {
  if (!user) return '';
  if (getRoleLevel(user) === 1) {
    return 'All Plateau State Zones';
  }
  const zoneLabel = cleanZoneName(user.zone_name);
  const parts = [
    zoneLabel || null,
    user.block_name ? `${user.block_name} Block` : null,
    user.cell_name ? `${user.cell_name} Cell` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' › ') : 'Assigned Zone';
}

export function getStaffInitials(fullName) {
  const cleaned = String(fullName || '')
    .replace(/\b(dr|engr|hajiya|alhaji|mallam|mr|mrs|ms|prof|chief|ngo)\.?\s+/gi, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const STAFF_AVATAR_MAP = {
  'dr. bitrus gyang pam': '/staff/pm-bitrus-pam.jpg',
  'hajiya amina danjuma': '/staff/zpm-amina-danjuma.jpg',
  'engr. hauwa danjuma': '/staff/zpm-amina-danjuma.jpg',
  'engr. nankpak goar': '/staff/zs-nankpak-goar.jpg',
  'chuwang davou dalyop': '/staff/fo-chuwang-dalyop.jpg',
};

export function resolveStaffAvatar(user, { exactOnly = false } = {}) {
  if (!user) return '';
  const explicit = user.avatarUrl || user.photoUrl || user.avatar_url || user.photo_url;
  if (explicit) return explicit;
  const nameKey = String(user.full_name || '').trim().toLowerCase();
  if (STAFF_AVATAR_MAP[nameKey]) return STAFF_AVATAR_MAP[nameKey];
  if (exactOnly) return '';
  const level = getRoleLevel(user);
  if (level === 1) return '/staff/pm-bitrus-pam.jpg';
  if (level === 2) return '/staff/zpm-amina-danjuma.jpg';
  return '';
}

export default function Layout({ activeTab, onTabChange, onViewPublic, children }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const userLevel = getRoleLevel(user) || 4;
  const visibleNavItems = NAV_ITEMS.filter((item) => user && item.levels.includes(userLevel));
  const currentNav = visibleNavItems.find((item) => item.id === activeTab) || visibleNavItems[0];
  const geoScope = formatUserGeoScope(user);
  const hierarchyMeta = getHierarchyMeta(user);
  const profileTitle = formatRoleProfileTitle(user);
  const avatarSrc = resolveStaffAvatar(user);
  const staffInitials = getStaffInitials(user?.full_name);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarSrc, user?.id]);

  const handleSelectTab = (tabId) => {
    onTabChange(tabId);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-stone-200/80 bg-white text-slate-800">
      {/* Brand Header (Zero Horizontal Dividers) */}
      <div className="px-5 pb-4 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-white">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight tracking-tight text-slate-900">
                PADP
              </p>
              <p className="text-xs font-medium text-slate-500">Plateau State • Staff Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-stone-100 hover:text-slate-900 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Role-Scoped Calm Sidebar Navigation */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-3" aria-label="Main navigation">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                isActive
                  ? 'border border-emerald-200/80 bg-emerald-50 font-semibold text-emerald-900'
                  : 'font-medium text-slate-600 hover:bg-stone-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  isActive ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-700'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom-Left Staff Profile Area — Office Holder Avatar, Name/Title, Single Sign Out Button ONLY */}
      <div className="p-4">
        <div className="rounded-2xl bg-stone-50 p-3.5">
          <div className="flex items-center gap-3">
            {avatarSrc && !avatarFailed ? (
              <img
                src={avatarSrc}
                alt={user?.full_name || 'Staff portrait'}
                onError={() => setAvatarFailed(true)}
                className="h-10 w-10 shrink-0 rounded-full bg-emerald-100 object-cover object-top ring-2 ring-emerald-200/70"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800 ring-2 ring-emerald-200/70"
              >
                {staffInitials}
              </span>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{user?.full_name}</p>
              <p className="text-xs leading-snug text-slate-500">{profileTitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/80 px-3 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">{sidebarContent}</aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-72">
        {/* Unified Top Header Bar — Role Badge, Public Website & My Permissions rendered ONLY ONCE here */}
        <header className="sticky top-0 z-20 bg-stone-50/95 px-4 py-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-slate-700 hover:bg-stone-100 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {currentNav?.label || 'PADP'}
                </h1>
                <p className="text-xs text-slate-500 sm:text-sm">
                  {activeTab === 'dashboard'
                    ? 'Plateau Agricultural Development Programme • Monitoring & Evaluation'
                    : 'Plateau Agricultural Development Programme'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${hierarchyMeta.badgeClass}`}
              >
                {hierarchyMeta.badge}
              </span>

              {onViewPublic && (
                <button
                  type="button"
                  onClick={onViewPublic}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900"
                >
                  <Globe className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Public Website</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setPermissionsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900"
              >
                <KeyRound className="h-3.5 w-3.5 text-emerald-700" />
                <span>My Permissions</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-8 pt-2 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* My Permissions Modal */}
      <Modal
        isOpen={permissionsOpen}
        onClose={() => setPermissionsOpen(false)}
        title="My Role Permissions & Geographic Boundary"
        subtitle={`${user?.full_name} • ${profileTitle}`}
        size="lg"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${hierarchyMeta.badgeClass}`}
              >
                {hierarchyMeta.badge}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <MapPin className="h-4 w-4 text-emerald-700" />
              <span>{geoScope}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-emerald-800">
              What This Account Can Do
            </h3>
            <ul className="mt-3 space-y-2.5 text-[15px] text-slate-800">
              {hierarchyMeta.canDo.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-rose-800">
              Restricted (Requires Higher Role / Enforced Server-Side)
            </h3>
            <ul className="mt-3 space-y-2.5 text-[15px] text-slate-800">
              {hierarchyMeta.restricted.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4-Tier PADP Access Hierarchy Reference */}
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              PADP 4-Tier Access Hierarchy (HQ → Zone → Block → Field / VEA)
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[1, 2, 3, 4].map((lvl) => {
                const meta = LEVEL_HIERARCHY_META[lvl];
                const isCurrent = lvl === userLevel;
                return (
                  <div
                    key={lvl}
                    className={`rounded-xl border p-3 ${
                      isCurrent
                        ? 'border-emerald-300 bg-emerald-50'
                        : 'border-stone-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{meta.badge}</span>
                      {isCurrent && (
                        <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Your Tier
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{meta.summary}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setPermissionsOpen(false)}
              className="btn-primary min-h-[42px] px-5 py-2 text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
