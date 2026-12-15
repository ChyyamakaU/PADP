import { useCallback, useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import Layout from './components/Layout.jsx';
import PublicWebsitePage from './pages/PublicWebsitePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import FarmersPage from './pages/FarmersPage.jsx';
import ExtensionPage from './pages/ExtensionPage.jsx';
import ProgrammesPage from './pages/ProgrammesPage.jsx';
import UssdSimulatorPage from './pages/UssdSimulatorPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function isStaffRoute(loc = window.location) {
  const path = (loc.pathname || '').toLowerCase();
  const hash = (loc.hash || '').toLowerCase();
  return path === '/staff' || path.startsWith('/staff/') || hash === '#staff';
}

function AppShell() {
  const { user, loading, hasRole } = useAuth();
  const [viewMode, setViewMode] = useState(() => (isStaffRoute() ? 'portal' : 'public'));
  const [activeTab, setActiveTab] = useState('dashboard');

  const canAccessAdmin = hasRole('PM', 'ZONAL_SUPERVISOR');

  const openPortal = useCallback(() => {
    setViewMode('portal');
    if (!isStaffRoute()) {
      window.history.pushState({}, '', '/staff');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openPublic = useCallback(() => {
    setViewMode('public');
    if (window.location.pathname !== '/' || window.location.hash === '#staff') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      setViewMode(isStaffRoute() ? 'portal' : 'public');
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (user && activeTab === 'admin' && !canAccessAdmin) {
      setActiveTab('dashboard');
    }
  }, [user, activeTab, canAccessAdmin]);

  useEffect(() => {
    if (!user) {
      setActiveTab('dashboard');
    }
  }, [user]);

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
        <PublicWebsitePage onOpenPortal={openPortal} />
      </LanguageProvider>
    );
  }

  if (!user) {
    return <LoginPage onBackToPublic={openPublic} />;
  }

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab} onViewPublic={openPublic}>
      {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
      {activeTab === 'farmers' && <FarmersPage />}
      {activeTab === 'extension' && <ExtensionPage />}
      {activeTab === 'programmes' && <ProgrammesPage />}
      {activeTab === 'ussd' && <UssdSimulatorPage onNavigate={setActiveTab} />}
      {activeTab === 'admin' && canAccessAdmin && <AdminPage />}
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
