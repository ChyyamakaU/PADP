import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Building2,
  Calendar,
  MapPin,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const CATEGORY_META = {
  TRAINING_WORKSHOP: {
    label: 'Training Workshop',
    badgeClass: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20',
  },
  WIA_INITIATIVE: {
    label: 'WIA Initiative',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-800 ring-1 ring-inset ring-fuchsia-600/20',
  },
  CROP_DEMONSTRATION: {
    label: 'Crop Demo Plot',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
  },
  ON_FARM_TRIAL: {
    label: 'On-Farm Research Trial',
    badgeClass: 'bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-600/20',
  },
  COMMUNITY_OUTREACH: {
    label: 'Community Outreach',
    badgeClass: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20',
  },
};

function formatDate(value) {
  if (!value) return 'TBD';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Extension Programmes</h2>
          <p className="text-sm text-slate-500">
            Training workshops, Women in Agriculture (WIA) clinics, crop demonstrations, on-farm
            trials, and community outreach.
          </p>
        </div>

        {canCreate && (
          <button type="button" onClick={openCreateModal} className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            New Programme
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-[#E7E5DF] bg-white p-5"
            />
          ))}
        </div>
      ) : programmes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No extension programmes found in your operational scope.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {programmes.map((prog) => {
            const catMeta = CATEGORY_META[prog.category] || {
              label: prog.category,
              badgeClass: 'bg-slate-100 text-slate-700',
            };
            const target = prog.target_participants || 0;
            const enrolled = prog.enrolled_count || 0;
            const attended = prog.attended_count || 0;
            const enrolledPct = target > 0 ? Math.min(100, Math.round((enrolled / target) * 100)) : 0;
            const attendedPct = target > 0 ? Math.min(100, Math.round((attended / target) * 100)) : 0;

            return (
              <div
                key={prog.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm transition hover:border-slate-300"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${catMeta.badgeClass}`}
                    >
                      {catMeta.label}
                    </span>
                    <StatusBadge value={prog.status} />
                  </div>

                  <p className="mt-3 font-mono text-sm font-semibold text-padp-700">{prog.code}</p>
                  <h3 className="mt-1 text-base font-bold leading-snug text-slate-900">
                    {prog.title}
                  </h3>

                  {prog.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {prog.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{prog.zone_name || 'State-wide'}</span>
                    </p>
                    {prog.department_name && (
                      <p className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{prog.department_name}</span>
                      </p>
                    )}
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>Start Date: {formatDate(prog.start_date)}</span>
                    </p>
                  </div>
                </div>

                {/* Progress & Action */}
                <div className="mt-5 border-t border-[#E7E5DF] pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700">
                      {enrolled} enrolled • {attended} attended
                    </span>
                    <span className="text-slate-500">
                      {target > 0 ? `Target: ${target}` : 'Open target'}
                    </span>
                  </div>

                  <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-padp-300 transition-all"
                      style={{ width: `${target > 0 ? enrolledPct : enrolled > 0 ? 100 : 0}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-padp-700 transition-all"
                      style={{ width: `${target > 0 ? attendedPct : attended > 0 ? 100 : 0}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => openParticipantsModal(prog)}
                    className="btn-secondary mt-4 w-full text-sm"
                  >
                    <Users className="h-3.5 w-3.5 text-padp-700" />
                    Manage Participants ({enrolled})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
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
                    {z.name}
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

          <div className="flex justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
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

      {/* Modal: Manage Participants */}
      <Modal
        isOpen={Boolean(activeProgramme)}
        onClose={() => setActiveProgramme(null)}
        title="Manage Programme Participants"
        subtitle={
          activeProgramme
            ? `${activeProgramme.title} (${activeProgramme.code}) • ${activeProgramme.zone_name || 'State-wide'}`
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
              className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] p-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-600">
                <UserPlus className="h-4 w-4 text-padp-700" />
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
                        {f.full_name} ({f.farmer_code}) — {f.zone_name}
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
            <div className="overflow-hidden rounded-xl border border-[#E7E5DF]">
              <div className="flex items-center justify-between border-b border-[#E7E5DF] bg-[#FAF9F5] px-4 py-2.5 text-sm font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-padp-700" />
                  Enrolled Participants ({enrollments.length})
                </span>
                <span className="text-slate-400">Attendance changes save immediately</span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E7E5DF] text-left text-sm">
                  <thead className="bg-white text-sm font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Farmer</th>
                      <th className="px-4 py-2.5">Zone / Location</th>
                      <th className="px-4 py-2.5">Notes</th>
                      <th className="px-4 py-2.5 text-right">Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5DF] bg-white">
                    {enrollLoading ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                          Loading participants...
                        </td>
                      </tr>
                    ) : enrollments.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                          No farmers enrolled in this programme within your scope yet.
                        </td>
                      </tr>
                    ) : (
                      enrollments.map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAF9F5]/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{item.farmer_name}</p>
                            <p className="font-mono text-sm text-padp-700">
                              {item.farmer_code} • {item.farmer_phone}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {[item.zone_name, item.block_name, item.cell_name]
                              .filter(Boolean)
                              .join(' › ')}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-500">
                            {item.notes || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <StatusBadge value={item.attendance_status} />
                              <select
                                aria-label={`Attendance for ${item.farmer_name}`}
                                disabled={updatingEnrollmentId === item.id}
                                value={item.attendance_status}
                                onChange={(e) => handleAttendanceChange(item, e.target.value)}
                                className="input-field w-auto py-1 text-sm"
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
