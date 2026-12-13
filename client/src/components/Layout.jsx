import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Globe,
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
import StatusBadge from './StatusBadge.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'M&E Dashboard', icon: BarChart3, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'farmers', label: 'Farmer Registry', icon: Users, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'extension', label: 'Extension Hub', icon: ClipboardCheck, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'programmes', label: 'Programmes', icon: BookOpen, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'ussd', label: 'USSD Simulator', icon: Smartphone, roles: ['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER'] },
  { id: 'admin', label: 'Org & Audit', icon: ShieldCheck, roles: ['PM', 'ZONAL_SUPERVISOR'] },
];

export function formatUserGeoScope(user) {
  if (!user) return '';
  if (user.role === 'PM') {
    return 'All Plateau State Zones';
  }
  const parts = [user.zone_name, user.block_name ? `${user.block_name} Block` : null, user.cell_name ? `${user.cell_name} Cell` : null].filter(Boolean);
  return parts.length > 0 ? parts.join(' › ') : 'Assigned Zone';
}

export default function Layout({ activeTab, onTabChange, onViewPublic, children }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));
  const currentNav = visibleNavItems.find((item) => item.id === activeTab) || visibleNavItems[0];
  const geoScope = formatUserGeoScope(user);

  const handleSelectTab = (tabId) => {
    onTabChange(tabId);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-padp-900 text-white">
      {/* Brand Header */}
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-padp-600/90 text-white shadow-inner ring-1 ring-white/15">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-white">PADP Digital</p>
              <p className="text-[11px] font-medium text-padp-200">Plateau State, Nigeria</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-padp-200 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-padp-100 ring-1 ring-inset ring-white/10">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          MVP Prototype • Demo Environment
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition ${
                isActive
                  ? 'bg-padp-700 text-white shadow-sm ring-1 ring-white/15'
                  : 'text-padp-100/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-300' : 'text-padp-300'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="border-t border-white/10 bg-padp-950/60 p-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
              <p className="truncate text-xs text-padp-200">
                {user?.job_title || user?.role}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-1.5 rounded-lg bg-white/5 px-2.5 py-2 text-xs text-padp-100">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span className="leading-snug">{geoScope}</span>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {onViewPublic && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onViewPublic();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/20"
            >
              <Globe className="h-3.5 w-3.5" />
              Public Website
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">{sidebarContent}</aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-72">
        {/* Top Mobile / Context Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                {currentNav?.label || 'PADP Digital'}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Plateau Agricultural Development Programme • Digital Extension &amp; M&amp;E Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onViewPublic && (
              <button
                type="button"
                onClick={onViewPublic}
                className="btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex"
              >
                <Globe className="h-3.5 w-3.5 text-padp-700" />
                Public Website
              </button>
            )}
            <StatusBadge value={user?.role} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
