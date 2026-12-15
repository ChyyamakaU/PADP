import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatTerritoryBadge } from '../utils/roles.js';

const KPI_VIEW_OPTIONS = [
  { id: 'ALL', label: 'All KPIs (6)' },
  { id: 'REGISTRY', label: 'Registry & Reach' },
  { id: 'FIELD', label: 'Field & Support' },
];

const FALLBACK_ZONE_HQ = {
  'northern zone': 'Barkin Ladi',
  'central zone': 'Pankshin',
  'southern zone': 'Shendam',
};

function cleanZoneName(name) {
  if (!name) return '';
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function clampPct(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, num));
}

export default function DashboardPage({ onNavigate }) {
  const { user, roleLevel, hasLevel } = useAuth();
  const isPm = hasLevel(1);
  const isBlockSupervisor = roleLevel === 3;
  const isFieldOfficer = roleLevel === 4;
  const canExport = hasLevel(1, 2);

  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [kpiView, setKpiView] = useState('ALL');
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

  const zoneHqById = useMemo(() => {
    const map = new Map();
    for (const z of zones) {
      if (z?.id && z?.headquarters_town) {
        map.set(String(z.id), z.headquarters_town);
      }
    }
    return map;
  }, [zones]);

  const getZoneHq = (row) => {
    const fromGeo = zoneHqById.get(String(row.zone_id));
    if (fromGeo) return fromGeo;
    const cleaned = cleanZoneName(row.zone_name).toLowerCase();
    return FALLBACK_ZONE_HQ[cleaned] || row.zone_code || '';
  };

  const zoneRows = metrics?.zone_breakdown || [];

  const assignedScopeBadge = useMemo(() => {
    const formatted = formatTerritoryBadge(user);
    if (formatted) return formatted;
    if (zoneRows.length === 1 && zoneRows[0]?.zone_name) {
      return cleanZoneName(zoneRows[0].zone_name);
    }
    return 'Assigned Zone';
  }, [user, zoneRows]);

  const kpiCards = useMemo(() => {
    if (!metrics) return [];
    const totalFarmersNum = Number(metrics.total_farmers ?? 0);
    const registryCards = [
      {
        id: 'registered-farmers',
        group: 'REGISTRY',
        title: 'Registered Farmers',
        value: totalFarmersNum.toLocaleString('en-NG'),
        progressPct: null,
        subLabel: (
          <>
            {metrics.ussd_farmers ?? 0} via USSD • {metrics.wia_farmers ?? 0} WIA members
          </>
        ),
        actionLink: (
          <button
            type="button"
            onClick={() => onNavigate?.('farmers', null)}
            className="mt-3 inline-flex items-center text-xs font-semibold text-emerald-700 hover:underline"
          >
            View all {totalFarmersNum.toLocaleString('en-NG')} farmers →
          </button>
        ),
      },
      {
        id: 'verification-rate',
        group: 'REGISTRY',
        title: 'Verification Rate',
        value: `${metrics.verification_rate_pct ?? 0}%`,
        progressPct: clampPct(metrics.verification_rate_pct),
        subLabel: (
          <>
            {metrics.verified_farmers ?? 0} verified •{' '}
            <button
              type="button"
              onClick={() => onNavigate?.('farmers', { status: 'PENDING' })}
              className="font-medium text-emerald-700 hover:underline"
            >
              {metrics.pending_farmers ?? 0} pending review
            </button>
          </>
        ),
      },
      {
        id: 'extension-coverage',
        group: 'REGISTRY',
        title: 'Extension Coverage',
        value: `${metrics.extension_coverage_pct ?? 0}%`,
        progressPct: clampPct(metrics.extension_coverage_pct),
        subLabel: (
          <>
            {metrics.farmers_reached ?? 0} farmers reached across {metrics.total_visits ?? 0} visits
          </>
        ),
      },
    ];

    const fieldCards = [
      {
        id: 'follow-up-completion',
        group: 'FIELD',
        title: 'Follow-up Completion',
        value: `${metrics.follow_up_completion_pct ?? 0}%`,
        progressPct: clampPct(metrics.follow_up_completion_pct),
        subLabel: (
          <>
            {metrics.follow_ups_completed ?? 0} completed •{' '}
            <button
              type="button"
              onClick={() => onNavigate?.('extension', { subTab: 'visits' })}
              className="font-medium text-emerald-700 hover:underline"
            >
              {metrics.follow_ups_due ?? 0} due
            </button>
          </>
        ),
      },
      {
        id: 'active-programmes',
        group: 'FIELD',
        title: 'Active Programmes',
        value: Number(metrics.active_programmes ?? 0).toLocaleString('en-NG'),
        progressPct: null,
        subLabel: <>{metrics.total_programmes ?? 0} total extension programmes</>,
        actionLink: (
          <button
            type="button"
            onClick={() => onNavigate?.('programmes', null)}
            className="mt-3 inline-flex items-center text-xs font-semibold text-emerald-700 hover:underline"
          >
            View programmes →
          </button>
        ),
      },
      {
        id: 'open-support-queries',
        group: 'FIELD',
        title: 'Open Support Queries',
        value: Number(metrics.open_queries ?? 0).toLocaleString('en-NG'),
        progressPct: null,
        subLabel: (
          <>
            <button
              type="button"
              onClick={() => onNavigate?.('extension', { subTab: 'queries' })}
              className="font-medium text-emerald-700 hover:underline"
            >
              {metrics.in_progress_queries ?? 0} in progress
            </button>{' '}
            • {metrics.resolved_queries ?? 0} resolved ({metrics.total_queries ?? 0} total)
          </>
        ),
      },
    ];

    if (isPm && kpiView === 'REGISTRY') return registryCards;
    if (isPm && kpiView === 'FIELD') return fieldCards;
    return [...registryCards, ...fieldCards];
  }, [metrics, isPm, kpiView, onNavigate]);

  const zoneTotals = useMemo(() => {
    const farmers = zoneRows.reduce((sum, r) => sum + Number(r.total_farmers || 0), 0);
    const verified = zoneRows.reduce((sum, r) => sum + Number(r.verified_farmers || 0), 0);
    const ussd = zoneRows.reduce((sum, r) => sum + Number(r.ussd_farmers || 0), 0);
    const visits = zoneRows.reduce((sum, r) => sum + Number(r.total_visits || 0), 0);
    const openQueries = zoneRows.reduce((sum, r) => sum + Number(r.open_queries || 0), 0);
    const pct = farmers > 0 ? Math.round((verified / farmers) * 100) : 0;
    return { farmers, verified, pct, ussd, visits, openQueries };
  }, [zoneRows]);

  const refreshedTimeLabel = lastRefreshed
    ? lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className="bg-stone-50">
      {/* SINGLE-ROW NON-WRAPPING CONTROL BAR */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 xl:flex-nowrap">
        <div className="flex flex-wrap items-center gap-2.5">
          {isPm ? (
            <>
              <select
                aria-label="Filter dashboard by zone"
                value={selectedZoneId}
                onChange={(e) => setSelectedZoneId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              >
                <option value="">All Zones</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {cleanZoneName(zone.name)}
                  </option>
                ))}
              </select>

              <div
                className="inline-flex items-center rounded-full border border-slate-200 bg-white p-1 text-xs font-semibold"
                role="tablist"
                aria-label="Filter KPI category view"
              >
                {KPI_VIEW_OPTIONS.map((opt) => {
                  const isActive = kpiView === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setKpiView(opt.id)}
                      className={`whitespace-nowrap rounded-full px-3 py-1 transition-colors ${
                        isActive
                          ? 'bg-emerald-800 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800">
              {assignedScopeBadge}
            </span>
          )}

          <button
            type="button"
            onClick={() => loadData({ silent: true })}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-white hover:text-emerald-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>
              {refreshedTimeLabel ? `Refreshed ${refreshedTimeLabel} • Refresh` : 'Refresh'}
            </span>
          </button>
        </div>

        {canExport && (
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{exporting ? 'Exporting...' : 'Export Farmers CSV'}</span>
          </button>
        )}
      </div>

      {error && (
        <div
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* CLEAN TYPOGRAPHIC 6-KPI GRID */}
      {loading && !metrics ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: isPm && kpiView !== 'ALL' ? 3 : 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5"
            >
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-20 rounded bg-slate-200" />
              <div className="mt-4 h-1.5 w-full rounded-full bg-stone-100" />
              <div className="mt-3 h-3 w-40 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        metrics && (
          <>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {kpiCards.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {card.title}
                    </p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                      {card.value}
                    </p>

                    {card.progressPct !== null && (
                      <div
                        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-100"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-emerald-700 transition-all duration-300"
                          style={{ width: `${card.progressPct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-500">{card.subLabel}</p>
                    {card.actionLink}
                  </div>
                </div>
              ))}
            </div>

            {/* ZONAL PERFORMANCE BREAKDOWN TABLE (ZERO HORIZONTAL DIVIDER LINES) */}
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {isBlockSupervisor
                      ? 'Assigned Block Summary'
                      : isFieldOfficer
                        ? 'Assigned Cell Summary'
                        : 'Zonal Performance Breakdown'}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {isBlockSupervisor
                      ? 'Farmer registry, verifications, USSD signups, field visits, and open queries strictly within your assigned Block (LGA).'
                      : isFieldOfficer
                        ? 'Farmer registry, verifications, USSD signups, field visits, and open queries strictly within your assigned Cell.'
                        : 'Reconciliation of farmer registry, verifications, USSD signups, field visits, and open support queries per zone.'}
                  </p>
                </div>

                {isPm && selectedZoneId && (
                  <button
                    type="button"
                    onClick={() => setSelectedZoneId('')}
                    className="w-fit shrink-0 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                  >
                    Show All Zones
                  </button>
                )}
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-y-1.5 text-left text-sm">
                  <thead>
                    <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5">
                        {isBlockSupervisor
                          ? 'Assigned Block (LGA)'
                          : isFieldOfficer
                            ? 'Assigned Cell'
                            : 'Agricultural Zone'}
                      </th>
                      <th className="px-4 py-2.5 text-right">Farmers</th>
                      <th className="px-4 py-2.5 text-right">Verified</th>
                      <th className="px-4 py-2.5 text-right">USSD Signups</th>
                      <th className="px-4 py-2.5 text-right">Field Visits</th>
                      <th className="px-4 py-2.5 text-right">Open Queries</th>
                      <th className="px-4 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {zoneRows.length > 0 ? (
                      <>
                        {zoneRows.map((row) => {
                          const pct =
                            row.total_farmers > 0
                              ? Math.round((row.verified_farmers / row.total_farmers) * 100)
                              : 0;
                          const hqTown = getZoneHq(row);
                          const clickable = isPm && !selectedZoneId;
                          const statusBadge =
                            row.open_queries > 0
                              ? { label: 'Queries Open', className: 'bg-rose-50 text-rose-700' }
                              : row.pending_farmers > 0
                                ? { label: 'Pending Review', className: 'bg-sky-50 text-sky-800' }
                                : { label: 'On Track', className: 'bg-emerald-50 text-emerald-800' };
                          return (
                            <tr
                              key={row.zone_id}
                              onClick={() => {
                                if (isPm) {
                                  setSelectedZoneId(
                                    String(selectedZoneId) === String(row.zone_id)
                                      ? ''
                                      : String(row.zone_id),
                                  );
                                }
                              }}
                              className={`transition-colors hover:bg-emerald-50/40 ${
                                zoneRows.length === 1 ? 'bg-stone-50/70' : 'even:bg-stone-50/70'
                              } ${isPm ? 'cursor-pointer' : ''}`}
                              title={
                                clickable
                                  ? `Filter dashboard to ${cleanZoneName(row.zone_name)}`
                                  : undefined
                              }
                            >
                              <td className="px-4 py-3.5 first:rounded-l-xl">
                                <p className="font-semibold text-slate-900">
                                  {cleanZoneName(row.zone_name)}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {hqTown ? `HQ: ${hqTown}` : row.zone_code} • {row.wia_farmers ?? 0}{' '}
                                  WIA members
                                </p>
                              </td>
                              <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                                {Number(row.total_farmers ?? 0).toLocaleString('en-NG')}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <span className="font-semibold text-emerald-700">
                                  {Number(row.verified_farmers ?? 0).toLocaleString('en-NG')}
                                </span>
                                <span className="ml-1.5 text-xs text-slate-400">({pct}%)</span>
                              </td>
                              <td className="px-4 py-3.5 text-right font-medium text-indigo-700">
                                {Number(row.ussd_farmers ?? 0).toLocaleString('en-NG')}
                              </td>
                              <td className="px-4 py-3.5 text-right font-medium text-slate-700">
                                {Number(row.total_visits ?? 0).toLocaleString('en-NG')}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    row.open_queries > 0
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-stone-100 text-slate-600'
                                  }`}
                                >
                                  {row.open_queries ?? 0}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right last:rounded-r-xl">
                                <span
                                  className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge.className}`}
                                >
                                  {statusBadge.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}

                        {/* Show summary row ONLY when multiple zones are displayed (omit for single-zone Level 2 / filtered views) */}
                        {zoneRows.length > 1 && (
                          <tr className="bg-stone-100 font-semibold text-slate-900">
                            <td className="px-4 py-3.5 first:rounded-l-xl">
                              All Zones (Total)
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {zoneTotals.farmers.toLocaleString('en-NG')}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="text-emerald-800">
                                {zoneTotals.verified.toLocaleString('en-NG')}
                              </span>
                              <span className="ml-1.5 text-xs font-medium text-slate-500">
                                ({zoneTotals.pct}%)
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right text-indigo-800">
                              {zoneTotals.ussd.toLocaleString('en-NG')}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {zoneTotals.visits.toLocaleString('en-NG')}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  zoneTotals.openQueries > 0
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-white text-slate-700'
                                }`}
                              >
                                {zoneTotals.openQueries}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right last:rounded-r-xl">
                              <span className="inline-flex whitespace-nowrap rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                                Statewide
                              </span>
                            </td>
                          </tr>
                        )}
                      </>
                    ) : (
                      <tr>
                        <td
                          colSpan={7}
                          className="rounded-xl bg-stone-50 px-5 py-8 text-center text-sm text-slate-500"
                        >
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
