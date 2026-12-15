import { useCallback, useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import { api } from './api/client.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import Layout from './components/Layout.jsx';
import PublicLayout from './components/PublicLayout.jsx';
import PublicWebsitePage from './pages/PublicWebsitePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import FarmersPage from './pages/FarmersPage.jsx';
import ExtensionPage from './pages/ExtensionPage.jsx';
import ProgrammesPage from './pages/ProgrammesPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

const PORTAL_TABS = new Set(['dashboard', 'farmers', 'extension', 'programmes', 'admin']);

function isStaffRoute(loc = window.location) {
  const path = (loc.pathname || '').toLowerCase();
  const hash = (loc.hash || '').toLowerCase();
  return (
    path === '/staff' ||
    path.startsWith('/staff/') ||
    path === '/portal' ||
    path.startsWith('/portal/') ||
    hash === '#staff'
  );
}

function getPortalTabFromLocation(loc = window.location) {
  const params = new URLSearchParams(loc.search || '');
  const queryTab = (params.get('tab') || '').trim().toLowerCase();
  const path = (loc.pathname || '').toLowerCase().replace(/\/+$/, '');
  const match = path.match(/^\/(?:staff|portal)\/([^/]+)$/);
  const pathTab = match ? match[1] : '';
  const requested = queryTab || pathTab;
  if (!requested || requested === 'ussd') return 'dashboard';
  return PORTAL_TABS.has(requested) ? requested : 'dashboard';
}

function isLegacyUssdPortalLocation(loc = window.location) {
  const params = new URLSearchParams(loc.search || '');
  const queryTab = (params.get('tab') || '').trim().toLowerCase();
  const path = (loc.pathname || '').toLowerCase().replace(/\/+$/, '');
  return (
    queryTab === 'ussd' ||
    path === '/portal/ussd' ||
    path.startsWith('/portal/ussd/') ||
    path === '/staff/ussd' ||
    path.startsWith('/staff/ussd/')
  );
}

function getPublicRoute(loc = window.location) {
  const normalized = (loc.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (normalized === '/about') return '/about';
  if (normalized === '/contact') return '/contact';
  return '/';
}

function PublicSiteShell({ publicRoute, onNavigatePublic, onOpenPortal, pendingScroll, onScrollHandled }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [registerOpen, setRegisterOpen] = useState(false);
  const [askAiOpen, setAskAiOpen] = useState(false);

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

  // Pre-warm a sleeping hosted backend silently on initial mount
  useEffect(() => {
    api.get('/health', undefined, { timeoutMs: 12_000 }).catch(() => {
      // Silent background wake-up ping; ignore errors
    });
  }, []);

  // Smoothly scroll to a target section once the homepage is mounted
  useEffect(() => {
    if (publicRoute !== '/' || !pendingScroll?.id) return undefined;
    let cancelled = false;
    const raf1 = window.requestAnimationFrame(() => {
      const raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        const target = document.getElementById(pendingScroll.id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (onScrollHandled) onScrollHandled();
      });
      return () => window.cancelAnimationFrame(raf2);
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
    };
  }, [publicRoute, pendingScroll, onScrollHandled]);

  const zones = overview?.zones || [];

  return (
    <PublicLayout
      currentPath={publicRoute}
      onNavigate={onNavigatePublic}
      onOpenPortal={onOpenPortal}
      zones={zones}
      onRegistrationSuccess={loadOverview}
      registerOpen={registerOpen}
      onOpenRegister={() => setRegisterOpen(true)}
      onCloseRegister={() => setRegisterOpen(false)}
      askAiOpen={askAiOpen}
      onOpenAskAi={() => setAskAiOpen(true)}
      onCloseAskAi={() => setAskAiOpen(false)}
    >
      {publicRoute === '/about' ? (
        <AboutPage
          zones={zones}
          onOpenRegister={() => setRegisterOpen(true)}
          onNavigate={onNavigatePublic}
        />
      ) : publicRoute === '/contact' ? (
        <ContactPage onOpenAskAi={() => setAskAiOpen(true)} />
      ) : (
        <PublicWebsitePage
          overview={overview}
          loading={loading}
          error={error}
          onOpenRegister={() => setRegisterOpen(true)}
          onOpenAskAi={() => setAskAiOpen(true)}
          onNavigate={onNavigatePublic}
        />
      )}
    </PublicLayout>
  );
}

function AppShell() {
  const { user, loading, hasRole } = useAuth();
  const [viewMode, setViewMode] = useState(() => (isStaffRoute() ? 'portal' : 'public'));
  const [publicRoute, setPublicRoute] = useState(() => getPublicRoute());
  const [pendingScroll, setPendingScroll] = useState(() => {
    const initialHash = (window.location.hash || '').replace(/^#/, '');
    if (!isStaffRoute() && getPublicRoute() === '/' && initialHash && initialHash !== 'top') {
      return { id: initialHash, seq: Date.now() };
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState(() =>
    isStaffRoute() ? getPortalTabFromLocation() : 'dashboard',
  );
  const [tabIntent, setTabIntent] = useState(null);

  const canAccessAdmin = hasRole('PM');

  const handlePortalNavigate = useCallback(
    (tabId, intent = null) => {
      const normalized = PORTAL_TABS.has(tabId) ? tabId : 'dashboard';
      const targetTab = normalized === 'admin' && !canAccessAdmin ? 'dashboard' : normalized;
      setActiveTab(targetTab);
      setTabIntent(intent && targetTab === tabId ? { ...intent, tab: targetTab, seq: Date.now() } : null);
    },
    [canAccessAdmin],
  );

  const openPortal = useCallback(() => {
    setViewMode('portal');
    if (!isStaffRoute()) {
      window.history.pushState({}, '', '/staff');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openPublic = useCallback(() => {
    setViewMode('public');
    setPublicRoute('/');
    setPendingScroll(null);
    if (window.location.pathname !== '/' || window.location.hash === '#staff') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigatePublic = useCallback((href) => {
    const raw = String(href || '/').trim();
    const [pathPart, hashPart] = raw.split('#');
    const normalizedPath = (pathPart || '/').toLowerCase().replace(/\/+$/, '') || '/';
    const targetRoute =
      normalizedPath === '/about'
        ? '/about'
        : normalizedPath === '/contact'
          ? '/contact'
          : '/';
    const targetHash = (hashPart || '').trim();

    setViewMode('public');

    if (targetHash) {
      const nextUrl = `${targetRoute}#${targetHash}`;
      if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      if (publicRoute === targetRoute) {
        const el = document.getElementById(targetHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        setPublicRoute(targetRoute);
        setPendingScroll({ id: targetHash, seq: Date.now() });
      }
      return;
    }

    if (window.location.pathname !== targetRoute || window.location.hash) {
      window.history.pushState({}, '', targetRoute);
    }

    const routeChanged = publicRoute !== targetRoute;
    setPublicRoute(targetRoute);
    setPendingScroll(null);
    window.scrollTo({ top: 0, behavior: routeChanged ? 'auto' : 'smooth' });
  }, [publicRoute]);

  const clearPendingScroll = useCallback(() => {
    setPendingScroll(null);
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      if (isStaffRoute()) {
        setViewMode('portal');
        const nextTab = getPortalTabFromLocation();
        setActiveTab(nextTab === 'admin' && !canAccessAdmin ? 'dashboard' : nextTab);
        if (isLegacyUssdPortalLocation()) {
          window.history.replaceState({}, '', '/staff');
        }
        return;
      }
      setViewMode('public');
      const nextRoute = getPublicRoute();
      setPublicRoute(nextRoute);
      const hash = (window.location.hash || '').replace(/^#/, '');
      if (nextRoute === '/' && hash && hash !== 'top') {
        setPendingScroll({ id: hash, seq: Date.now() });
      } else {
        setPendingScroll(null);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, [canAccessAdmin]);

  useEffect(() => {
    if (viewMode === 'portal' && isLegacyUssdPortalLocation()) {
      setActiveTab('dashboard');
      window.history.replaceState({}, '', '/staff');
    }
  }, [viewMode]);

  useEffect(() => {
    if (user && (!PORTAL_TABS.has(activeTab) || (activeTab === 'admin' && !canAccessAdmin))) {
      setActiveTab('dashboard');
      if (isStaffRoute()) {
        window.history.replaceState({}, '', '/staff');
      }
    }
  }, [user, activeTab, canAccessAdmin]);

  useEffect(() => {
    if (!user) {
      setActiveTab('dashboard');
    } else if (isStaffRoute()) {
      const requestedTab = getPortalTabFromLocation();
      if (requestedTab === 'admin' && !canAccessAdmin) {
        setActiveTab('dashboard');
        window.history.replaceState({}, '', '/staff');
      }
    }
  }, [user, canAccessAdmin]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F5] px-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-padp-600 text-white shadow-md">
          <Sprout className="h-7 w-7 animate-pulse" />
        </div>
        <p className="mt-4 text-base font-semibold text-slate-700">Loading PADP...</p>
      </div>
    );
  }

  if (viewMode === 'public') {
    return (
      <LanguageProvider>
        <PublicSiteShell
          publicRoute={publicRoute}
          onNavigatePublic={navigatePublic}
          onOpenPortal={openPortal}
          pendingScroll={pendingScroll}
          onScrollHandled={clearPendingScroll}
        />
      </LanguageProvider>
    );
  }

  if (!user) {
    return <LoginPage onBackToPublic={openPublic} />;
  }

  return (
    <Layout activeTab={activeTab} onTabChange={(tabId) => handlePortalNavigate(tabId, null)} onViewPublic={openPublic}>
      {activeTab === 'dashboard' && <DashboardPage onNavigate={handlePortalNavigate} />}
      {activeTab === 'farmers' && (
        <FarmersPage initialStatusFilter={tabIntent?.tab === 'farmers' ? tabIntent.status || '' : ''} />
      )}
      {activeTab === 'extension' && (
        <ExtensionPage initialSubTab={tabIntent?.tab === 'extension' ? tabIntent.subTab || 'visits' : 'visits'} />
      )}
      {activeTab === 'programmes' && <ProgrammesPage />}
      {activeTab === 'admin' && canAccessAdmin && <AdminPage onNavigate={handlePortalNavigate} />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
