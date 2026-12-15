import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  UserPlus,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatUserGeoScope } from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const CATEGORY_LABELS = {
  TRAINING_WORKSHOP: 'Training Workshop',
  WIA_INITIATIVE: 'WIA Initiative',
  CROP_DEMONSTRATION: 'Crop Demo Plot',
  ON_FARM_TRIAL: 'On-Farm Research Trial',
  COMMUNITY_OUTREACH: 'Community Outreach',
};

function formatDate(value) {
  if (!value) return 'TBD';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function cleanZoneName(name, fallback = 'State-wide') {
  if (!name) return fallback;
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function getProgrammeStatusPill(status) {
  const key = String(status || '').toUpperCase();
  if (key === 'ACTIVE') {
    return {
      label: 'Active',
      className: 'bg-emerald-50 text-emerald-800 border border-emerald-200/80',
    };
  }
  if (key === 'COMPLETED') {
    return {
      label: 'Completed',
      className: 'bg-stone-100 text-slate-700 border border-slate-200',
    };
  }
  if (key === 'CANCELLED') {
    return {
      label: 'Cancelled',
      className: 'bg-rose-50 text-rose-700 border border-rose-200',
    };
  }
  return {
    label: 'Planned',
    className: 'bg-stone-100 text-slate-700 border border-slate-200',
  };
}

export default function ProgrammesPage() {
  const { user, hasRole } = useAuth();
  const isPm = hasRole('PM');
  const canCreate = hasRole('PM', 'ZONAL_SUPERVISOR');

  const [programmes, setProgrammes] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [geo, setGeo] = useState({ zones: [], departments: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Toolbar filters & accordion state
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [expandedIds, setExpandedIds] = useState({});

  // Create Programme Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    category: 'TRAINING_WORKSHOP',
    zone_id: '',
    department_id: '',
    target_participants: '50',
    start_date: '',
    status: 'ACTIVE',
    description: '',
  });
  const [createError, setCreateError] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Manage Participants Modal
  const [activeProgramme, setActiveProgramme] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollError, setEnrollError] = useState('');
  const [enrollFarmerId, setEnrollFarmerId] = useState('');
  const [enrollStatus, setEnrollStatus] = useState('ENROLLED');
  const [enrollNotes, setEnrollNotes] = useState('');
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);
  const [updatingEnrollmentId, setUpdatingEnrollmentId] = useState(null);

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [progRes, farmersRes, geoRes] = await Promise.all([
        api.get('/programmes'),
        api.get('/farmers'),
        api.get('/geography/tree'),
      ]);
      setProgrammes(progRes.programmes || []);
      setFarmers(farmersRes.farmers || []);
      setGeo({
        zones: geoRes.zones || [],
        departments: geoRes.departments || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load extension programmes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const territoryPillLabel = useMemo(() => {
    if (user?.role === 'FIELD_OFFICER') {
      const parts = [
        user.block_name ? `${user.block_name} Block` : null,
        user.cell_name ? `${user.cell_name} Cell` : null,
      ].filter(Boolean);
      return parts.length > 0 ? parts.join(' › ') : formatUserGeoScope(user);
    }
    return cleanZoneName(user?.zone_name) || formatUserGeoScope(user);
  }, [user]);

  const scopedProgrammes = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return programmes.filter((prog) => {
      if (isPm && zoneFilter) {
        if (zoneFilter === 'STATEWIDE') {
          if (prog.zone_id !== null && prog.zone_id !== undefined) return false;
        } else if (String(prog.zone_id) !== String(zoneFilter)) {
          return false;
        }
      }
      if (term) {
        const match = [
          prog.title,
          prog.code,
          prog.description,
          prog.department_name,
          prog.zone_name,
          CATEGORY_LABELS[prog.category] || prog.category,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(term));
        if (!match) return false;
      }
      return true;
    });
  }, [programmes, isPm, zoneFilter, searchQuery]);

  const statusCounts = useMemo(() => {
    let active = 0;
    let planned = 0;
    let completed = 0;
    for (const p of scopedProgrammes) {
      const s = String(p.status || '').toUpperCase();
      if (s === 'ACTIVE') active += 1;
      else if (s === 'PLANNED') planned += 1;
      else if (s === 'COMPLETED') completed += 1;
    }
    return {
      total: scopedProgrammes.length,
      active,
      planned,
      completed,
    };
  }, [scopedProgrammes]);

  const displayedProgrammes = useMemo(() => {
    if (!statusFilter) return scopedProgrammes;
    return scopedProgrammes.filter(
      (p) => String(p.status || '').toUpperCase() === statusFilter,
    );
  }, [scopedProgrammes, statusFilter]);

  const statusTabs = useMemo(() => {
    const tabs = [
      { id: '', label: `All (${statusCounts.total})` },
      { id: 'ACTIVE', label: `Active (${statusCounts.active})` },
      { id: 'PLANNED', label: `Planned (${statusCounts.planned})` },
    ];
    if (statusCounts.completed > 0) {
      tabs.push({ id: 'COMPLETED', label: `Completed (${statusCounts.completed})` });
    }
    return tabs;
  }, [statusCounts]);

  const openCreateModal = () => {
    setCreateError('');
    setCreateForm({
      title: '',
      category: 'TRAINING_WORKSHOP',
      zone_id: !isPm && user?.zone_id ? String(user.zone_id) : '',
      department_id: geo.departments[0] ? String(geo.departments[0].id) : '',
      target_participants: '50',
      start_date: new Date().toISOString().slice(0, 10),
      status: 'ACTIVE',
      description: '',
    });
    setCreateOpen(true);
  };

  const handleCreateProgramme = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreateSubmitting(true);
    try {
      await api.post('/programmes', {
        title: createForm.title.trim(),
        category: createForm.category,
        zone_id: createForm.zone_id ? Number(createForm.zone_id) : null,
        department_id: createForm.department_id ? Number(createForm.department_id) : null,
        target_participants:
          createForm.target_participants === '' ? null : Number(createForm.target_participants),
        start_date: createForm.start_date || null,
        status: createForm.status,
        description: createForm.description.trim() || null,
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setCreateError(err.message || 'Could not create programme');
    } finally {
      setCreateSubmitting(false);
    }
  };

  const loadEnrollments = useCallback(async (programmeId) => {
    setEnrollLoading(true);
    setEnrollError('');
    try {
      const data = await api.get(`/programmes/${programmeId}/enrollments`);
      setEnrollments(data.enrollments || []);
    } catch (err) {
      setEnrollError(err.message || 'Could not load programme participants');
    } finally {
      setEnrollLoading(false);
    }
  }, []);

  const openParticipantsModal = (programme) => {
    setActiveProgramme(programme);
    setEnrollFarmerId('');
    setEnrollStatus('ENROLLED');
    setEnrollNotes('');
    setEnrollError('');
    loadEnrollments(programme.id);
  };

  // Eligible farmers within user's scope AND matching programme zone (if programme is zone-specific)
  const eligibleFarmers = useMemo(() => {
    if (!activeProgramme) return [];
    const enrolledIds = new Set(enrollments.map((e) => e.farmer_id));
    return farmers.filter((f) => {
      if (enrolledIds.has(f.id)) return false;
      if (activeProgramme.zone_id !== null && Number(f.zone_id) !== Number(activeProgramme.zone_id)) {
        return false;
      }
      return true;
    });
  }, [activeProgramme, farmers, enrollments]);

  const handleEnrollFarmer = async (e) => {
    e.preventDefault();
    if (!activeProgramme || !enrollFarmerId) return;
    setEnrollError('');
    setEnrollSubmitting(true);
    try {
      await api.post(`/programmes/${activeProgramme.id}/enrollments`, {
        farmer_id: enrollFarmerId,
        attendance_status: enrollStatus,
        notes: enrollNotes.trim() || null,
      });
      setEnrollFarmerId('');
      setEnrollStatus('ENROLLED');
      setEnrollNotes('');
      await Promise.all([loadEnrollments(activeProgramme.id), loadData()]);
    } catch (err) {
      setEnrollError(err.message || 'Failed to enroll farmer');
    } finally {
      setEnrollSubmitting(false);
    }
  };

  const handleAttendanceChange = async (enrollment, nextStatus) => {
    if (!activeProgramme) return;
    setUpdatingEnrollmentId(enrollment.id);
    setEnrollError('');
    try {
      await api.post(`/programmes/${activeProgramme.id}/enrollments`, {
        farmer_id: enrollment.farmer_id,
        attendance_status: nextStatus,
        notes: enrollment.notes || null,
      });
      await Promise.all([loadEnrollments(activeProgramme.id), loadData()]);
    } catch (err) {
      setEnrollError(err.message || 'Failed to update attendance status');
    } finally {
      setUpdatingEnrollmentId(null);
    }
  };

  return (
    <div className="bg-stone-50">
      {/* SINGLE-ROW CANVAS TOOLBAR (NO DUPLICATE HEADING, NO OUTER WHITE BOX) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left Segmented Status Tabs */}
        <div
          className="inline-flex items-center rounded-xl border border-slate-200/80 bg-white p-1 text-xs font-semibold"
          role="tablist"
          aria-label="Filter programmes by status"
        >
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id || 'all'}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors ${
                  isActive
                    ? 'bg-emerald-800 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Compact Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search programmes or code..."
              className="w-52 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 sm:w-60"
            />
          </div>

          {/* Role-Scoped Territory Control */}
          {isPm ? (
            <select
              aria-label="Filter programmes by zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            >
              <option value="">All Zones</option>
              <option value="STATEWIDE">State-wide</option>
              {geo.zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {cleanZoneName(zone.name)}
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
              {territoryPillLabel}
            </span>
          )}

          {/* Role-Scoped Primary CTA (Level 1 & Level 2 only) */}
          {canCreate && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>New Programme</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* COLLAPSIBLE PROGRAMME ACCORDION LIST (ZERO HORIZONTAL DIVIDER LINES) */}
      <div className="mt-5 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
            />
          ))
        ) : displayedProgrammes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
            {searchQuery || statusFilter || zoneFilter
              ? 'No programmes match the current filters.'
              : 'No extension programmes found in your operational scope.'}
          </div>
        ) : (
          displayedProgrammes.map((prog) => {
            const isExpanded = Boolean(expandedIds[prog.id]);
            const catLabel = CATEGORY_LABELS[prog.category] || prog.category;
            const statusPill = getProgrammeStatusPill(prog.status);
            const target = Number(prog.target_participants || 0);
            const enrolled = Number(prog.enrolled_count || 0);
            const attended = Number(prog.attended_count || 0);
            const progressPct =
              target > 0
                ? Math.min(100, Math.round((enrolled / target) * 100))
                : enrolled > 0
                  ? 100
                  : 0;
            const territoryLabel = cleanZoneName(prog.zone_name, 'State-wide');

            return (
              <div
                key={prog.id}
                className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
              >
                {/* Collapsed Summary Header */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onClick={() => toggleExpanded(prog.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      toggleExpanded(prog.id);
                    }
                  }}
                  className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900">{prog.title}</h3>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      <span className="font-mono font-semibold text-emerald-700">
                        {prog.code}
                      </span>{' '}
                      • {catLabel} • {territoryLabel} • Start: {formatDate(prog.start_date)} •{' '}
                      {enrolled} / {target > 0 ? target : 'Open'} enrolled
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPill.className}`}
                    >
                      {statusPill.label}
                    </span>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openParticipantsModal(prog);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50"
                    >
                      Manage Participants ({enrolled})
                    </button>

                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Expanded Dropdown Body (Zero Horizontal Divider Lines) */}
                {isExpanded && (
                  <div className="mt-4">
                    <div className="space-y-3 rounded-xl bg-stone-50/90 p-4">
                      <p className="text-sm leading-relaxed text-slate-700">
                        {prog.description || 'No additional programme description provided.'}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          {prog.department_name || 'PADP Extension Directorate'} • {enrolled}{' '}
                          enrolled • {attended} attended •{' '}
                          {target > 0 ? `Target: ${target}` : 'Open target'}
                        </span>
                        <span className="font-semibold text-emerald-800">
                          {target > 0 ? `${progressPct}% of target enrolled` : `${enrolled} enrolled`}
                        </span>
                      </div>

                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-stone-200/80"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-emerald-700 transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Create Programme */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Extension Programme"
        subtitle="Launch a new training workshop, WIA initiative, demo plot, or field outreach."
      >
        <form onSubmit={handleCreateProgramme} className="space-y-4">
          {createError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{createError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">
                Programme Title *
              </label>
              <input
                type="text"
                required
                value={createForm.title}
                onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Dry-Season Vegetable Mulching & Irrigation Clinic"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Category *</label>
              <select
                value={createForm.category}
                onChange={(e) => setCreateForm((f) => ({ ...f, category: e.target.value }))}
                className="input-field mt-1"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Target Zone</label>
              <select
                disabled={!isPm}
                value={createForm.zone_id}
                onChange={(e) => setCreateForm((f) => ({ ...f, zone_id: e.target.value }))}
                className="input-field mt-1"
              >
                {isPm && <option value="">State-wide (All Plateau Zones)</option>}
                {geo.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {cleanZoneName(z.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Lead HQ Department
              </label>
              <select
                value={createForm.department_id}
                onChange={(e) => setCreateForm((f) => ({ ...f, department_id: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="">— Select Department —</option>
                {geo.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Target Participants
              </label>
              <input
                type="number"
                min="0"
                value={createForm.target_participants}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, target_participants: e.target.value }))
                }
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Start Date</label>
              <input
                type="date"
                value={createForm.start_date}
                onChange={(e) => setCreateForm((f) => ({ ...f, start_date: e.target.value }))}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Status</label>
              <select
                value={createForm.status}
                onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="PLANNED">PLANNED</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">Description</label>
              <textarea
                rows={3}
                value={createForm.description}
                onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Outline programme objectives, extension training topics, and expected outcomes..."
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={createSubmitting} className="btn-primary">
              {createSubmitting ? 'Creating...' : 'Create Programme'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Manage Participants (Zero Horizontal Divider Lines) */}
      <Modal
        isOpen={Boolean(activeProgramme)}
        onClose={() => setActiveProgramme(null)}
        title="Manage Programme Participants"
        subtitle={
          activeProgramme
            ? `${activeProgramme.title} (${activeProgramme.code}) • ${cleanZoneName(
                activeProgramme.zone_name,
                'State-wide',
              )}`
            : ''
        }
        size="xl"
      >
        {activeProgramme && (
          <div className="space-y-5">
            {enrollError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{enrollError}</span>
              </div>
            )}

            {/* Enroll Farmer Form */}
            <form
              onSubmit={handleEnrollFarmer}
              className="rounded-xl border border-stone-200 bg-stone-50 p-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <UserPlus className="h-4 w-4 text-emerald-700" />
                Enroll Farmer into Programme
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-5">
                  <select
                    required
                    value={enrollFarmerId}
                    onChange={(e) => setEnrollFarmerId(e.target.value)}
                    className="input-field"
                  >
                    <option value="">
                      {eligibleFarmers.length > 0
                        ? 'Select farmer in scope...'
                        : 'No additional eligible farmers in scope'}
                    </option>
                    {eligibleFarmers.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.full_name} ({f.farmer_code}) — {cleanZoneName(f.zone_name)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <select
                    value={enrollStatus}
                    onChange={(e) => setEnrollStatus(e.target.value)}
                    className="input-field"
                  >
                    <option value="ENROLLED">ENROLLED</option>
                    <option value="ATTENDED">ATTENDED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="ABSENT">ABSENT</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={enrollNotes}
                    onChange={(e) => setEnrollNotes(e.target.value)}
                    placeholder="Notes..."
                    className="input-field"
                  />
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={enrollSubmitting || !enrollFarmerId}
                    className="btn-primary w-full"
                  >
                    {enrollSubmitting ? 'Saving...' : 'Enroll'}
                  </button>
                </div>
              </div>
            </form>

            {/* Enrolled Farmers List */}
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-sm font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-emerald-700" />
                  Enrolled Participants ({enrollments.length})
                </span>
                <span className="text-xs font-medium text-slate-400">
                  Attendance changes save immediately
                </span>
              </div>

              <div className="mt-2 overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-y-1.5 text-left text-sm">
                  <thead>
                    <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-3 py-2">Farmer</th>
                      <th className="px-3 py-2">Zone / Location</th>
                      <th className="px-3 py-2">Notes</th>
                      <th className="px-3 py-2 text-right">Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollLoading ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="rounded-xl bg-stone-50 px-4 py-8 text-center text-sm text-slate-500"
                        >
                          Loading participants...
                        </td>
                      </tr>
                    ) : enrollments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="rounded-xl bg-stone-50 px-4 py-8 text-center text-sm text-slate-500"
                        >
                          No farmers enrolled in this programme within your scope yet.
                        </td>
                      </tr>
                    ) : (
                      enrollments.map((item) => (
                        <tr key={item.id} className="odd:bg-stone-50/70">
                          <td className="px-3 py-3 first:rounded-l-xl">
                            <p className="font-semibold text-slate-900">{item.farmer_name}</p>
                            <p className="font-mono text-xs text-emerald-700">
                              {item.farmer_code} • {item.farmer_phone}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-xs text-slate-600">
                            {[cleanZoneName(item.zone_name, ''), item.block_name, item.cell_name]
                              .filter(Boolean)
                              .join(' › ')}
                          </td>
                          <td className="px-3 py-3 text-xs text-slate-500">
                            {item.notes || '—'}
                          </td>
                          <td className="px-3 py-3 text-right last:rounded-r-xl">
                            <div className="inline-flex items-center gap-2">
                              <StatusBadge value={item.attendance_status} />
                              <select
                                aria-label={`Attendance for ${item.farmer_name}`}
                                disabled={updatingEnrollmentId === item.id}
                                value={item.attendance_status}
                                onChange={(e) => handleAttendanceChange(item, e.target.value)}
                                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-700 focus:outline-none"
                              >
                                <option value="ENROLLED">ENROLLED</option>
                                <option value="ATTENDED">ATTENDED</option>
                                <option value="COMPLETED">COMPLETED</option>
                                <option value="ABSENT">ABSENT</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
