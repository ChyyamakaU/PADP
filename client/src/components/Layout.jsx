import { useState } from 'react';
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
  Smartphone,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from './Modal.jsx';
import StatusBadge from './StatusBadge.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'M&E Dashboard', icon: BarChart3, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'farmers', label: 'Farmer Registry', icon: Users, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'extension', label: 'Extension Hub', icon: ClipboardCheck, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'programmes', label: 'Programmes', icon: BookOpen, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'ussd', label: 'USSD Simulator', icon: Smartphone, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'admin', label: 'Org & Audit', icon: ShieldCheck, roles: ['PM', 'ZONAL_SUPERVISOR'] },
];

const ROLE_HIERARCHY_META = {
  PM: {
    badge: 'Level 1 • HQ Admin',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    canDo: [
      'View and filter M&E analytics across all Plateau State zones',
      'Register, verify, reject, and export farmers across all zones (CSV)',
      'Create and manage staff accounts (PM, Zonal Supervisors, Field Officers)',
      'Create and manage Zones, Blocks, Cells, and Villages',
      'Publish State-wide or zone-specific crop advisories and programmes',
      'Review complete security audit trail and all USSD gateway logs',
    ],
    restricted: [
      'Cannot deactivate your own active HQ administrator account',
    ],
  },
  ZONAL_SUPERVISOR: {
    badge: 'Level 2 • Zonal Supervisor',
    badgeClass: 'bg-sky-100 text-sky-800',
    canDo: [
      'View M&E metrics and export farmers CSV strictly for your assigned zone',
      'Verify or reject pending farmers and assign Block/Cell/Village in your zone',
      'Log extension visits, respond to queries, and publish advisories for your zone',
      'Create zone programmes and manage participant attendance',
      'Add villages within your zone and view zone-scoped staff, audit logs, and USSD logs',
    ],
    restricted: [
      'Cannot view, verify, or export farmers from other agricultural zones',
      'Cannot create or deactivate staff accounts (requires Level 1 PM)',
      'Cannot create new Zones, Blocks, or Cells (requires Level 1 PM)',
      'Cannot publish State-wide advisories or view HQ / other-zone audit trails',
    ],
  },
  FIELD_OFFICER: {
    badge: 'Level 3 • Field Operations',
    badgeClass: 'bg-stone-200 text-slate-800',
    canDo: [
      'View farmers, visits, and queries strictly within your assigned Block / Cell',
      'Register new farmers (submitted as PENDING for supervisor verification)',
      'Log extension visits and mark follow-ups done for farmers in your scope',
      'Log and respond to farmer support queries in your assigned Block / Cell',
      'Enroll farmers from your Block / Cell into eligible programmes and record attendance',
      'Test the interactive USSD keypad simulator',
    ],
    restricted: [
      'Cannot verify or reject farmer registrations (requires Level 2 Zonal Supervisor or PM)',
      'Cannot create new programmes or publish crop advisories',
      'Cannot export CSV files or view USSD gateway logs (NDPA 2023 privacy protection)',
      'Cannot access Org & Audit Administration, staff accounts, or other Blocks/Cells',
    ],
  },
};

export function formatUserGeoScope(user) {
  if (!user) return '';
  if (user.role === 'PM') {
    return 'All Plateau State Zones';
  }
  const parts = [
    user.zone_name,
    user.block_name ? `${user.block_name} Block` : null,
    user.cell_name ? `${user.cell_name} Cell` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' › ') : 'Assigned Zone';
}

export default function Layout({ activeTab, onTabChange, onViewPublic, children }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));
  const currentNav = visibleNavItems.find((item) => item.id === activeTab) || visibleNavItems[0];
  const geoScope = formatUserGeoScope(user);
  const hierarchyMeta = ROLE_HIERARCHY_META[user?.role] || ROLE_HIERARCHY_META.FIELD_OFFICER;
  const isDashboard = activeTab === 'dashboard';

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

      {/* Calm, Lighter Navigation */}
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
                  : 'border border-transparent font-medium text-slate-600 hover:bg-stone-100 hover:text-slate-900'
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

      {/* Bottom Staff Profile Section — Flat Card, Zero Horizontal Dividers */}
      <div className="p-3.5">
        <div className="space-y-2.5 rounded-2xl bg-stone-50 p-3.5">
          <div>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${hierarchyMeta.badgeClass}`}
            >
              {hierarchyMeta.badge}
            </span>
            <p className="mt-2 truncate text-sm font-bold text-slate-900">
              {user?.full_name}
            </p>
            <p className="truncate text-xs font-medium text-slate-500">
              {user?.job_title || user?.role}
            </p>
          </div>

          <div className="flex items-start gap-1.5 rounded-xl bg-white px-2.5 py-2 text-xs text-slate-600">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span className="leading-snug">{geoScope}</span>
          </div>

          <div className="space-y-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setPermissionsOpen(true);
              }}
              className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-stone-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900"
            >
              <KeyRound className="h-3.5 w-3.5 text-emerald-700" />
              My Permissions
            </button>

            {onViewPublic && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onViewPublic();
                }}
                className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-stone-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900"
              >
                <Globe className="h-3.5 w-3.5 text-emerald-700" />
                Public Website
              </button>
            )}

            <button
              type="button"
              onClick={logout}
              className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl bg-rose-50/80 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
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
        {/* Compact Top Bar: Mobile-only on Dashboard (since Dashboard renders its unified header), clean context header on other tabs */}
        <header
          className={`sticky top-0 z-20 items-center justify-between gap-4 bg-stone-50/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8 ${
            isDashboard ? 'flex lg:hidden' : 'flex'
          }`}
        >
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
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {currentNav?.label || 'PADP'}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Plateau Agricultural Development Programme
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge value={user?.role} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* My Permissions Modal */}
      <Modal
        isOpen={permissionsOpen}
        onClose={() => setPermissionsOpen(false)}
        title="My Role Permissions & Geographic Boundary"
        subtitle={`${user?.full_name} • ${user?.job_title || user?.role}`}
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
