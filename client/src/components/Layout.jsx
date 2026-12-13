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

  const visibleNavItems = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));
  const currentNav = visibleNavItems.find((item) => item.id === activeTab) || visibleNavItems[0];
  const geoScope = formatUserGeoScope(user);

  const handleSelectTab = (tabId) => {
    onTabChange(tabId);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[#E7E5DF] bg-white text-slate-800">
      {/* Brand Header */}
      <div className="border-b border-[#E7E5DF] px-5 py-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-padp-600 text-white shadow-sm">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-tight tracking-tight text-slate-900">
                PADP
              </p>
              <p className="text-[13px] font-medium text-slate-500">Staff Portal • Plateau</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-[#FAF9F5] hover:text-slate-900 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3.5 inline-flex items-center gap-2 rounded-full bg-harvest-50 px-3 py-1 text-[13px] font-semibold text-harvest-700 ring-1 ring-inset ring-harvest-600/20">
          <span className="h-2 w-2 rounded-full bg-padp-600" />
          MVP Prototype • Demo
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-4" aria-label="Main navigation">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold transition ${
                isActive
                  ? 'bg-padp-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-padp-50 hover:text-padp-800'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-padp-600'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="border-t border-[#E7E5DF] bg-[#FAF9F5] p-4">
        <div className="space-y-2">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold text-slate-900">{user?.full_name}</p>
            <p className="truncate text-[13px] font-medium text-slate-600">
              {user?.job_title || user?.role}
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#E7E5DF] bg-white px-3 py-2 text-[13px] text-slate-700">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-padp-600" />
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
              className="btn-secondary min-h-[42px] w-full px-3 py-2 text-sm"
            >
              <Globe className="h-4 w-4 text-padp-600" />
              Public Website
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">{sidebarContent}</aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-72">
        {/* Top Context Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E7E5DF] bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#D6D3CB] bg-white text-slate-700 hover:bg-[#FAF9F5] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {currentNav?.label || 'PADP'}
              </h1>
              <p className="hidden text-sm text-slate-500 sm:block">
                PADP — Plateau Agricultural Development Programme
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onViewPublic && (
              <button
                type="button"
                onClick={onViewPublic}
                className="btn-secondary hidden min-h-[40px] px-3.5 py-1.5 text-sm sm:inline-flex"
              >
                <Globe className="h-4 w-4 text-padp-600" />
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
