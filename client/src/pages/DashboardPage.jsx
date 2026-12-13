import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Download,
  HelpCircle,
  MapPin,
  RefreshCw,
  Smartphone,
  Sprout,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatCard from '../components/StatCard.jsx';
import { formatUserGeoScope } from '../components/Layout.jsx';

export default function DashboardPage({ onNavigate }) {
  const { user, hasRole } = useAuth();
  const isPm = hasRole('PM');
  const isFieldOfficer = hasRole('FIELD_OFFICER');
  const canExport = hasRole('PM', 'ZONAL_SUPERVISOR');

  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [zones, setZones] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const metricParams = isPm && selectedZoneId ? { zone_id: selectedZoneId } : undefined;
        const [metricsRes, geoRes] = await Promise.all([
          api.get('/dashboard/metrics', metricParams),
          api.get('/geography/tree'),
        ]);
        setMetrics(metricsRes);
        setZones(geoRes.zones || []);
        setLastRefreshed(new Date());
      } catch (err) {
        setError(err.message || 'Failed to load M&E dashboard metrics');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isPm, selectedZoneId],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = async () => {
    setExporting(true);
    setError('');
    try {
      const params = isPm && selectedZoneId ? { zone_id: selectedZoneId } : undefined;
      const stamp = new Date().toISOString().slice(0, 10);
      await api.downloadCsv(
        '/dashboard/export/farmers.csv',
        `padp-farmers-${stamp}.csv`,
        params,
      );
    } catch (err) {
      setError(err.message || 'Failed to export farmers CSV');
    } finally {
      setExporting(false);
    }
  };

  const activeScopeLabel = isPm
    ? selectedZoneId
      ? zones.find((z) => String(z.id) === String(selectedZoneId))?.name || 'Filtered Zone'
      : 'All Plateau State Zones'
    : formatUserGeoScope(user);

  return (
    <div className="space-y-6">
      {/* Operational Scope Header & Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-padp-50 px-3 py-1 text-sm font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
              <MapPin className="h-3.5 w-3.5" />
              Operational Scope: {activeScopeLabel}
            </span>
            {lastRefreshed && (
              <span className="text-sm text-slate-500">
                Last refreshed: {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </div>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            Monitoring &amp; Evaluation Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Real-time farmer registration, field extension coverage, and USSD engagement across
            your operational scope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isPm && (
            <select
              aria-label="Filter dashboard by zone"
              value={selectedZoneId}
              onChange={(e) => setSelectedZoneId(e.target.value)}
              className="input-field w-auto min-w-[200px]"
            >
              <option value="">All Plateau State Zones</option>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => loadData({ silent: true })}
            disabled={refreshing || loading}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting}
              className="btn-primary"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting...' : 'Export Farmers CSV'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 6 KPI Stat Cards */}
      {loading && !metrics ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border border-[#E7E5DF] bg-white p-5"
            >
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-20 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-40 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        metrics && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Registered Farmers"
                value={metrics.total_farmers}
                subtitle={`${metrics.ussd_farmers} via USSD • ${metrics.wia_farmers} WIA members`}
                icon={Users}
                accent="green"
              />
              <StatCard
                title="Verification Rate"
                value={`${metrics.verification_rate_pct}%`}
                subtitle={`${metrics.verified_farmers} verified • ${metrics.pending_farmers} pending review`}
                icon={CheckCircle2}
                accent="emerald"
              />
              <StatCard
                title="Extension Coverage"
                value={`${metrics.extension_coverage_pct}%`}
                subtitle={`${metrics.farmers_reached} farmers reached across ${metrics.total_visits} visits`}
                icon={Sprout}
                accent="sky"
              />
              <StatCard
                title="Follow-Up Completion"
                value={`${metrics.follow_up_completion_pct}%`}
                subtitle={`${metrics.follow_ups_completed} completed • ${metrics.follow_ups_due} due`}
                icon={CalendarCheck2}
                accent="amber"
              />
              <StatCard
                title="Active Programmes"
                value={metrics.active_programmes}
                subtitle={`${metrics.total_programmes} total extension programmes`}
                icon={BookOpen}
                accent="violet"
              />
              <StatCard
                title="Open Support Queries"
                value={metrics.open_queries}
                subtitle={`${metrics.in_progress_queries ?? 0} in progress • ${metrics.resolved_queries} resolved (${metrics.total_queries} total)`}
                icon={HelpCircle}
                accent="rose"
              />
            </div>

            {/* Zonal / Block-Cell Performance Breakdown Table */}
            <div className="overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-[#E7E5DF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {isFieldOfficer
                      ? 'Assigned Block / Cell Summary'
                      : 'Zonal Performance Breakdown'}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {isFieldOfficer
                      ? 'Farmer registry, verifications, USSD signups, field visits, and open queries strictly within your assigned Block and Cell.'
                      : 'Reconciliation of farmer registry, verifications, USSD signups, field visits, and open support queries per zone.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate?.('ussd')}
                  className="btn-secondary shrink-0"
                >
                  <Smartphone className="h-4 w-4 text-padp-700" />
                  Test USSD Signup
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E7E5DF] text-left text-sm">
                  <thead className="bg-[#FAF9F5] text-sm font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">
                        {isFieldOfficer ? 'Assigned Block / Cell' : 'Agricultural Zone'}
                      </th>
                      <th className="px-4 py-3 text-right">Farmers</th>
                      <th className="px-4 py-3 text-right">Verified</th>
                      <th className="px-4 py-3 text-right">USSD Signups</th>
                      <th className="px-4 py-3 text-right">Field Visits</th>
                      <th className="px-5 py-3 text-right">Open Queries</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5DF] bg-white">
                    {metrics.zone_breakdown?.length > 0 ? (
                      metrics.zone_breakdown.map((row) => {
                        const pct =
                          row.total_farmers > 0
                            ? Math.round((row.verified_farmers / row.total_farmers) * 100)
                            : 0;
                        return (
                          <tr key={row.zone_id} className="hover:bg-[#FAF9F5]/80">
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-slate-900">{row.zone_name}</p>
                              <p className="text-sm text-slate-500">
                                {row.zone_code} • {row.wia_farmers} WIA members
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                              {row.total_farmers}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="font-semibold text-emerald-700">
                                {row.verified_farmers}
                              </span>
                              <span className="ml-1.5 text-sm text-slate-400">({pct}%)</span>
                            </td>
                            <td className="px-4 py-3.5 text-right font-medium text-violet-700">
                              {row.ussd_farmers ?? 0}
                            </td>
                            <td className="px-4 py-3.5 text-right font-medium text-slate-700">
                              {row.total_visits}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                                  row.open_queries > 0
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.open_queries}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                          No zonal metrics available for your current scope.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
