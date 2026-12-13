import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import FarmersPage from './pages/FarmersPage.jsx';
import ExtensionPage from './pages/ExtensionPage.jsx';
import ProgrammesPage from './pages/ProgrammesPage.jsx';
import UssdSimulatorPage from './pages/UssdSimulatorPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function AppShell() {
  const { user, loading, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  const canAccessAdmin = hasRole('PM', 'ZONAL_SUPERVISOR');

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
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-padp-800 text-white shadow-md">
          <Sprout className="h-6 w-6 animate-pulse" />
        </div>
        <p className="mt-4 text-sm font-medium text-slate-600">Loading PADP Digital...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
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
