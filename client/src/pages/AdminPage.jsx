import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  FileClock,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function AdminPage() {
  const { user, hasRole } = useAuth();
  const isPm = hasRole('PM');
  const isAllowed = hasRole('PM', 'ZONAL_SUPERVISOR');

  const [subTab, setSubTab] = useState('geography');
  const [geo, setGeo] = useState({
    departments: [],
    zones: [],
    blocks: [],
    cells: [],
    villages: [],
  });
  const [staff, setStaff] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Geography creation modals: null | 'zone' | 'block' | 'cell' | 'village'
  const [geoModal, setGeoModal] = useState(null);
  const [geoForm, setGeoForm] = useState({});
  const [geoError, setGeoError] = useState('');
  const [geoSubmitting, setGeoSubmitting] = useState(false);

  // Create Staff modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'FIELD_OFFICER',
    job_title: '',
    department_id: '',
    zone_id: '',
    block_id: '',
    cell_id: '',
  });
  const [staffError, setStaffError] = useState('');
  const [staffSubmitting, setStaffSubmitting] = useState(false);
  const [togglingStaffId, setTogglingStaffId] = useState(null);

  const loadAll = useCallback(async () => {
    if (!isAllowed) return;
    setLoading(true);
    setError('');
    try {
      const [geoRes, staffRes, auditRes] = await Promise.all([
        api.get('/geography/tree'),
        api.get('/auth/users'),
        api.get('/dashboard/audit-logs', { limit: 120 }),
      ]);
      setGeo({
        departments: geoRes.departments || [],
        zones: geoRes.zones || [],
        blocks: geoRes.blocks || [],
        cells: geoRes.cells || [],
        villages: geoRes.villages || [],
      });
      setStaff(staffRes.users || []);
      setAuditLogs(auditRes.audit_logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load administration data');
    } finally {
      setLoading(false);
    }
  }, [isAllowed]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // --- Geography Modal Helpers ---
  const openGeoModal = (type) => {
    setGeoError('');
    if (type === 'zone') {
      setGeoForm({ name: '', code: '', headquarters_town: '', is_demo: false });
    } else if (type === 'block') {
      setGeoForm({
        zone_id: geo.zones[0] ? String(geo.zones[0].id) : '',
        name: '',
        code: '',
        lga: '',
      });
    } else if (type === 'cell') {
      setGeoForm({
        block_id: geo.blocks[0] ? String(geo.blocks[0].id) : '',
        name: '',
        code: '',
      });
    } else if (type === 'village') {
      setGeoForm({
        cell_id: geo.cells[0] ? String(geo.cells[0].id) : '',
        name: '',
      });
    }
    setGeoModal(type);
  };

  const handleGeoSubmit = async (e) => {
    e.preventDefault();
    setGeoError('');
    setGeoSubmitting(true);
    try {
      if (geoModal === 'zone') {
        await api.post('/geography/zones', {
          name: geoForm.name.trim(),
          code: geoForm.code.trim(),
          headquarters_town: geoForm.headquarters_town.trim() || null,
          is_demo: Boolean(geoForm.is_demo),
        });
      } else if (geoModal === 'block') {
        await api.post('/geography/blocks', {
          zone_id: Number(geoForm.zone_id),
          name: geoForm.name.trim(),
          code: geoForm.code.trim(),
          lga: geoForm.lga.trim() || null,
        });
      } else if (geoModal === 'cell') {
        await api.post('/geography/cells', {
          block_id: Number(geoForm.block_id),
          name: geoForm.name.trim(),
          code: geoForm.code.trim(),
        });
      } else if (geoModal === 'village') {
        await api.post('/geography/villages', {
          cell_id: Number(geoForm.cell_id),
          name: geoForm.name.trim(),
        });
      }
      setGeoModal(null);
      await loadAll();
    } catch (err) {
      setGeoError(err.message || 'Could not save geography entry');
    } finally {
      setGeoSubmitting(false);
    }
  };

  // --- Staff Account Helpers ---
  const openStaffModal = () => {
    setStaffError('');
    setStaffForm({
      full_name: '',
      email: '',
      phone: '',
      password: '',
      role: 'FIELD_OFFICER',
      job_title: 'Village Extension Agent (VEA)',
      department_id: geo.departments[0] ? String(geo.departments[0].id) : '',
      zone_id: geo.zones[0] ? String(geo.zones[0].id) : '',
      block_id: '',
      cell_id: '',
    });
    setStaffModalOpen(true);
  };

  const staffBlocks = useMemo(
    () => geo.blocks.filter((b) => String(b.zone_id) === String(staffForm.zone_id)),
    [geo.blocks, staffForm.zone_id],
  );
  const staffCells = useMemo(
    () => geo.cells.filter((c) => String(c.block_id) === String(staffForm.block_id)),
    [geo.cells, staffForm.block_id],
  );

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setStaffError('');
    setStaffSubmitting(true);
    try {
      const payload = {
        full_name: staffForm.full_name.trim(),
        email: staffForm.email.trim(),
        phone: staffForm.phone.trim() || null,
        password: staffForm.password,
        role: staffForm.role,
        job_title: staffForm.job_title.trim() || null,
        department_id: staffForm.department_id ? Number(staffForm.department_id) : null,
        zone_id: staffForm.role === 'PM' ? null : staffForm.zone_id ? Number(staffForm.zone_id) : null,
        block_id:
          staffForm.role === 'FIELD_OFFICER' && staffForm.block_id
            ? Number(staffForm.block_id)
            : null,
        cell_id:
          staffForm.role === 'FIELD_OFFICER' && staffForm.cell_id
            ? Number(staffForm.cell_id)
            : null,
      };
      await api.post('/auth/users', payload);
      setStaffModalOpen(false);
      await loadAll();
    } catch (err) {
      setStaffError(err.message || 'Could not create staff account');
    } finally {
      setStaffSubmitting(false);
    }
  };

  const handleToggleStaffStatus = async (member) => {
    setTogglingStaffId(member.id);
    setError('');
    try {
      await api.patch(`/auth/users/${member.id}/status`, {
        is_active: !member.is_active,
      });
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update staff account status');
    } finally {
      setTogglingStaffId(null);
    }
  };

  if (!isAllowed) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Access restricted: Org &amp; Audit Administration is available only to the Programme
        Manager and Zonal Supervisors.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Org &amp; Audit Administration</h2>
          <p className="text-sm text-slate-500">
            Manage PADP headquarters departments, geographic extension hierarchy, staff access, and
            security audit logs.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="btn-secondary shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E7E5DF] pb-3">
        <button
          type="button"
          onClick={() => setSubTab('geography')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'geography'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <Layers className="h-4 w-4" />
          Geography &amp; HQ Structure
        </button>

        <button
          type="button"
          onClick={() => setSubTab('staff')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'staff'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <Users className="h-4 w-4" />
          Staff Accounts
          <span
            className={`rounded-full px-2 py-0.5 text-sm ${
              subTab === 'staff' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {staff.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'audit'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <FileClock className="h-4 w-4" />
          Audit Trail
          <span
            className={`rounded-full px-2 py-0.5 text-sm ${
              subTab === 'audit' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {auditLogs.length}
          </span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* SUB-TAB 1: GEOGRAPHY & HQ STRUCTURE */}
      {subTab === 'geography' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: 7 HQ Departments */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 border-b border-[#E7E5DF] pb-3">
                <Building2 className="h-4 w-4 text-padp-700" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">HQ Departments (Under PM)</h3>
                  <p className="text-sm text-slate-500">
                    {geo.departments.length} headquarters directorates &amp; divisions
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-2.5">
                {geo.departments.map((dept) => (
                  <div
                    key={dept.id}
                    className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5]/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">{dept.name}</p>
                      <span className="rounded bg-padp-100 px-1.5 py-0.5 font-mono text-[13px] font-bold text-padp-800">
                        {dept.code}
                      </span>
                    </div>
                    {dept.description && (
                      <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                        {dept.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Nested Zone -> Block -> Cell -> Villages Hierarchy */}
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 border-b border-[#E7E5DF] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Extension Geographic Hierarchy
                  </h3>
                  <p className="text-sm text-slate-500">
                    Zone › Block (LGA) › Cell › Villages
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isPm && (
                    <>
                      <button
                        type="button"
                        onClick={() => openGeoModal('zone')}
                        className="btn-secondary px-2.5 py-1.5 text-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Zone
                      </button>
                      <button
                        type="button"
                        onClick={() => openGeoModal('block')}
                        className="btn-secondary px-2.5 py-1.5 text-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Block
                      </button>
                      <button
                        type="button"
                        onClick={() => openGeoModal('cell')}
                        className="btn-secondary px-2.5 py-1.5 text-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Cell
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => openGeoModal('village')}
                    className="btn-primary px-2.5 py-1.5 text-sm"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Village
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {geo.zones.map((zone) => {
                  const zoneBlocks = geo.blocks.filter((b) => b.zone_id === zone.id);
                  return (
                    <div
                      key={zone.id}
                      className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5]/50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-padp-700" />
                          <h4 className="text-sm font-bold text-slate-900">{zone.name}</h4>
                          <span className="rounded bg-padp-100 px-1.5 py-0.5 font-mono text-[13px] font-semibold text-padp-900">
                            {zone.code}
                          </span>
                        </div>
                        {zone.headquarters_town && (
                          <span className="text-sm text-slate-500">
                            HQ Town: {zone.headquarters_town}
                          </span>
                        )}
                      </div>

                      {zoneBlocks.length === 0 ? (
                        <p className="mt-2 text-sm text-slate-400">No blocks added yet.</p>
                      ) : (
                        <div className="mt-3 space-y-2.5 pl-3">
                          {zoneBlocks.map((block) => {
                            const blockCells = geo.cells.filter((c) => c.block_id === block.id);
                            return (
                              <div
                                key={block.id}
                                className="rounded-lg border border-[#E7E5DF] bg-white p-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-slate-800">
                                    {block.name} Block{' '}
                                    {block.lga && (
                                      <span className="font-normal text-slate-500">
                                        (LGA: {block.lga})
                                      </span>
                                    )}
                                  </p>
                                  <span className="font-mono text-[13px] text-slate-400">
                                    {block.code}
                                  </span>
                                </div>

                                {blockCells.length === 0 ? (
                                  <p className="mt-1.5 text-[13px] text-slate-400">
                                    No cells assigned.
                                  </p>
                                ) : (
                                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {blockCells.map((cell) => {
                                      const cellVillages = geo.villages.filter(
                                        (v) => v.cell_id === cell.id,
                                      );
                                      return (
                                        <div
                                          key={cell.id}
                                          className="rounded-lg border border-[#E7E5DF] bg-[#FAF9F5] p-2.5"
                                        >
                                          <div className="flex items-center justify-between gap-1">
                                            <p className="text-sm font-semibold text-padp-900">
                                              {cell.name} Cell
                                            </p>
                                            <span className="font-mono text-[13px] text-slate-400">
                                              {cell.code}
                                            </span>
                                          </div>
                                          <div className="mt-1.5 flex flex-wrap gap-1">
                                            {cellVillages.length === 0 ? (
                                              <span className="text-[13px] text-slate-400">
                                                No villages
                                              </span>
                                            ) : (
                                              cellVillages.map((v) => (
                                                <span
                                                  key={v.id}
                                                  className="inline-flex rounded-full bg-white px-2 py-0.5 text-[13px] text-slate-700 ring-1 ring-inset ring-slate-200"
                                                >
                                                  {v.name}
                                                </span>
                                              ))
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: STAFF ACCOUNTS */}
      {subTab === 'staff' && (
        <div className="overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#E7E5DF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">PADP Staff Directory</h3>
              <p className="text-sm text-slate-500">
                {isPm
                  ? 'All Plateau State staff accounts across HQ and agricultural zones.'
                  : 'Extension staff assigned to your agricultural zone.'}
              </p>
            </div>
            {isPm && (
              <button type="button" onClick={openStaffModal} className="btn-primary text-sm">
                <UserPlus className="h-4 w-4" />
                Create Staff Account
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E7E5DF] text-left text-sm">
              <thead className="bg-[#FAF9F5] text-sm font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Staff Member</th>
                  <th className="px-4 py-3">Role &amp; Job Title</th>
                  <th className="px-4 py-3">Assigned Scope</th>
                  <th className="px-4 py-3">Status</th>
                  {isPm && <th className="px-5 py-3 text-right">Access Control</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DF] bg-white">
                {staff.map((member) => {
                  const scopeLabel =
                    member.role === 'PM'
                      ? 'All Plateau Zones'
                      : [member.zone_name, member.block_name, member.cell_name]
                          .filter(Boolean)
                          .join(' › ') || 'Unassigned';
                  const isSelf = member.id === user?.id;

                  return (
                    <tr key={member.id} className="hover:bg-[#FAF9F5]/80">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{member.full_name}</p>
                        <p className="text-sm text-slate-500">{member.email}</p>
                        {member.phone && (
                          <p className="font-mono text-[13px] text-slate-400">{member.phone}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge value={member.role} />
                        {member.job_title && (
                          <p className="mt-1 text-sm text-slate-600">{member.job_title}</p>
                        )}
                        {member.department_name && (
                          <p className="text-[13px] text-slate-400">{member.department_name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-700">{scopeLabel}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                            member.is_active
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20'
                              : 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/20'
                          }`}
                        >
                          {member.is_active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      {isPm && (
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={isSelf || togglingStaffId === member.id}
                            onClick={() => handleToggleStaffStatus(member)}
                            className="btn-secondary px-3 py-1.5 text-sm"
                          >
                            {isSelf
                              ? 'Current User'
                              : togglingStaffId === member.id
                                ? 'Updating...'
                                : member.is_active
                                  ? 'Deactivate'
                                  : 'Activate'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AUDIT TRAIL */}
      {subTab === 'audit' && (
        <div className="overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E7E5DF] px-5 py-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-padp-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Immutable Security Audit Trail</h3>
                <p className="text-sm text-slate-500">
                  Read-only operational and security events recorded by the PADP API.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E7E5DF] text-left text-sm">
              <thead className="bg-[#FAF9F5] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor &amp; IP</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Zone</th>
                  <th className="px-5 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DF] bg-white">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                      No audit entries found for your operational scope.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="align-top hover:bg-[#FAF9F5]/70">
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-[13px] text-slate-600">
                        {new Date(log.created_at).toLocaleString('en-NG')}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {log.actor_name || log.actor_role || 'System'}
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {log.actor_role || 'SYSTEM'}
                          {log.ip_address ? ` • ${log.ip_address}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 font-mono text-[13px] font-semibold text-slate-800">
                          {log.action}
                        </span>
                        <p className="mt-1 text-[13px] text-slate-400">{log.entity_type}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {log.zone_name || 'State-wide'}
                      </td>
                      <td className="max-w-sm px-5 py-3">
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-[#FAF9F5] p-2 font-mono text-[13px] text-slate-700">
                          {JSON.stringify(log.metadata || {}, null, 2)}
                        </pre>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Geography Creation (+Zone / +Block / +Cell / +Village) */}
      <Modal
        isOpen={Boolean(geoModal)}
        onClose={() => setGeoModal(null)}
        title={
          geoModal === 'zone'
            ? 'Add Agricultural Zone'
            : geoModal === 'block'
              ? 'Add Extension Block'
              : geoModal === 'cell'
                ? 'Add Extension Cell'
                : 'Add Village / Community'
        }
        size="md"
      >
        <form onSubmit={handleGeoSubmit} className="space-y-4">
          {geoError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{geoError}</span>
            </div>
          )}

          {geoModal === 'zone' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Zone Name *</label>
                <input
                  type="text"
                  required
                  value={geoForm.name || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Eastern Highland Zone"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Zone Code *</label>
                <input
                  type="text"
                  required
                  value={geoForm.code || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. ZN-EAST"
                  className="input-field mt-1 uppercase"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Headquarters Town
                </label>
                <input
                  type="text"
                  value={geoForm.headquarters_town || ''}
                  onChange={(e) =>
                    setGeoForm((f) => ({ ...f, headquarters_town: e.target.value }))
                  }
                  placeholder="e.g. Jos"
                  className="input-field mt-1"
                />
              </div>
            </>
          )}

          {geoModal === 'block' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Zone *</label>
                <select
                  required
                  value={geoForm.zone_id || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, zone_id: e.target.value }))}
                  className="input-field mt-1"
                >
                  <option value="">Select zone</option>
                  {geo.zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Block Name *</label>
                <input
                  type="text"
                  required
                  value={geoForm.name || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Riyom"
                  className="input-field mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Code *</label>
                  <input
                    type="text"
                    required
                    value={geoForm.code || ''}
                    onChange={(e) => setGeoForm((f) => ({ ...f, code: e.target.value }))}
                    placeholder="e.g. BLK-RYM"
                    className="input-field mt-1 uppercase"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">LGA</label>
                  <input
                    type="text"
                    value={geoForm.lga || ''}
                    onChange={(e) => setGeoForm((f) => ({ ...f, lga: e.target.value }))}
                    placeholder="e.g. Riyom"
                    className="input-field mt-1"
                  />
                </div>
              </div>
            </>
          )}

          {geoModal === 'cell' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Block *</label>
                <select
                  required
                  value={geoForm.block_id || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, block_id: e.target.value }))}
                  className="input-field mt-1"
                >
                  <option value="">Select block</option>
                  {geo.blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Cell Name *</label>
                <input
                  type="text"
                  required
                  value={geoForm.name || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Hoss"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Cell Code *</label>
                <input
                  type="text"
                  required
                  value={geoForm.code || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. CELL-HOS"
                  className="input-field mt-1 uppercase"
                />
              </div>
            </>
          )}

          {geoModal === 'village' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Cell *</label>
                <select
                  required
                  value={geoForm.cell_id || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, cell_id: e.target.value }))}
                  className="input-field mt-1"
                >
                  <option value="">Select cell</option>
                  {geo.cells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Village Name *
                </label>
                <input
                  type="text"
                  required
                  value={geoForm.name || ''}
                  onChange={(e) => setGeoForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Kwok"
                  className="input-field mt-1"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
            <button type="button" onClick={() => setGeoModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={geoSubmitting} className="btn-primary">
              {geoSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Staff Account (PM only) */}
      <Modal
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title="Create PADP Staff Account"
        subtitle="Provision a role-scoped account for HQ, Zonal Supervisors, or Field Extension Officers."
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          {staffError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{staffError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Full Name *</label>
              <input
                type="text"
                required
                value={staffForm.full_name}
                onChange={(e) => setStaffForm((f) => ({ ...f, full_name: e.target.value }))}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Email *</label>
              <input
                type="email"
                required
                value={staffForm.email}
                onChange={(e) => setStaffForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="officer@padp.plateau.gov.ng"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Phone</label>
              <input
                type="tel"
                value={staffForm.phone}
                onChange={(e) => setStaffForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="0803..."
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Initial Password * (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={staffForm.password}
                onChange={(e) => setStaffForm((f) => ({ ...f, password: e.target.value }))}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">System Role *</label>
              <select
                value={staffForm.role}
                onChange={(e) =>
                  setStaffForm((f) => ({
                    ...f,
                    role: e.target.value,
                    block_id: '',
                    cell_id: '',
                  }))
                }
                className="input-field mt-1"
              >
                <option value="FIELD_OFFICER">FIELD_OFFICER (VEA)</option>
                <option value="ZONAL_SUPERVISOR">ZONAL_SUPERVISOR</option>
                <option value="PM">PM (HQ Programme Manager)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">PADP Job Title</label>
              <input
                type="text"
                value={staffForm.job_title}
                onChange={(e) => setStaffForm((f) => ({ ...f, job_title: e.target.value }))}
                placeholder="e.g. Village Extension Agent (VEA)"
                className="input-field mt-1"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">HQ Department</label>
              <select
                value={staffForm.department_id}
                onChange={(e) => setStaffForm((f) => ({ ...f, department_id: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="">— None / General —</option>
                {geo.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {staffForm.role !== 'PM' && (
            <div className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-600">
                Geographic Scope Assignment
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Zone *</label>
                  <select
                    required
                    value={staffForm.zone_id}
                    onChange={(e) =>
                      setStaffForm((f) => ({
                        ...f,
                        zone_id: e.target.value,
                        block_id: '',
                        cell_id: '',
                      }))
                    }
                    className="input-field mt-1"
                  >
                    <option value="">Select zone</option>
                    {geo.zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>

                {staffForm.role === 'FIELD_OFFICER' && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700">Block</label>
                      <select
                        disabled={!staffForm.zone_id}
                        value={staffForm.block_id}
                        onChange={(e) =>
                          setStaffForm((f) => ({
                            ...f,
                            block_id: e.target.value,
                            cell_id: '',
                          }))
                        }
                        className="input-field mt-1"
                      >
                        <option value="">All blocks in zone</option>
                        {staffBlocks.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">Cell</label>
                      <select
                        disabled={!staffForm.block_id}
                        value={staffForm.cell_id}
                        onChange={(e) =>
                          setStaffForm((f) => ({ ...f, cell_id: e.target.value }))
                        }
                        className="input-field mt-1"
                      >
                        <option value="">All cells in block</option>
                        {staffCells.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
            <button
              type="button"
              onClick={() => setStaffModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={staffSubmitting} className="btn-primary">
              {staffSubmitting ? 'Creating...' : 'Create Staff Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
