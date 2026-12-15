import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileClock,
  Lock,
  MapPin,
  Newspaper,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getStaffInitials,
  resolveStaffAvatar,
  ROLE_HIERARCHY_META,
} from '../components/Layout.jsx';
import { getRoleLevel } from '../utils/roles.js';
import Modal from '../components/Modal.jsx';

function cleanZoneName(name) {
  if (!name) return '';
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function formatTimestamp(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAuditAction(action) {
  const raw = String(action || 'SYSTEM_EVENT').trim();
  return raw
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getLevelMeta(role) {
  const level = getRoleLevel(role);
  if (level === 1) {
    return {
      levelLabel: 'Level 1',
      pillClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200/80',
      roleLabel: 'HQ Admin / Programme Manager',
    };
  }
  if (level === 2) {
    return {
      levelLabel: 'Level 2',
      pillClass: 'bg-sky-50 text-sky-800 border border-sky-200/80',
      roleLabel: 'Zonal Manager',
    };
  }
  if (level === 3) {
    return {
      levelLabel: 'Level 3',
      pillClass: 'bg-teal-50 text-teal-800 border border-teal-200/80',
      roleLabel: 'Block Supervisor (BES)',
    };
  }
  return {
    levelLabel: 'Level 4',
    pillClass: 'bg-stone-100 text-slate-700 border border-slate-200',
    roleLabel: 'Field Officer (VEA)',
  };
}

const NEWS_CATEGORY_OPTIONS = [
  { value: 'ANNOUNCEMENTS', label: 'Announcement' },
  { value: 'FIELD_REPORTS', label: 'Field Report' },
  { value: 'CROP_ADVISORIES', label: 'Crop Advisory' },
];

const NEWS_CATEGORY_LABELS = {
  ANNOUNCEMENTS: 'Announcement',
  FIELD_REPORTS: 'Field Report',
  CROP_ADVISORIES: 'Crop Advisory',
};

function newsCategoryLabel(value) {
  const key = String(value || 'ANNOUNCEMENTS')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  return (
    NEWS_CATEGORY_LABELS[key] ||
    key
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}

function emptyNewsForm() {
  return {
    title: '',
    category: 'ANNOUNCEMENTS',
    zone: '',
    summary: '',
    content: '',
    coverImageUrl: '',
  };
}

function StaffAvatar({ member, index }) {
  const [failed, setFailed] = useState(false);
  const avatarSrc = resolveStaffAvatar(member, { exactOnly: true });
  const initials = getStaffInitials(member?.full_name);
  const toneClass =
    index % 2 === 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-slate-700';

  if (avatarSrc && !failed) {
    return (
      <img
        src={avatarSrc}
        alt={member?.full_name || 'Staff portrait'}
        onError={() => setFailed(true)}
        className="h-10 w-10 shrink-0 rounded-full bg-emerald-50 object-cover object-top ring-1 ring-slate-200/80"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${toneClass}`}
    >
      {initials}
    </span>
  );
}

export default function AdminPage({ onNavigate }) {
  const { user, hasLevel } = useAuth();
  const isPm = hasLevel(1);

  const [subTab, setSubTab] = useState('geography');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState({});

  const [geo, setGeo] = useState({
    departments: [],
    zones: [],
    blocks: [],
    cells: [],
    villages: [],
  });
  const [staff, setStaff] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [ussdLogs, setUssdLogs] = useState([]);
  const [ussdError, setUssdError] = useState('');
  const [newsItems, setNewsItems] = useState([]);
  const [newsError, setNewsError] = useState('');
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState(null);
  const [newsForm, setNewsForm] = useState(emptyNewsForm);
  const [newsFormError, setNewsFormError] = useState('');
  const [newsSubmitting, setNewsSubmitting] = useState(false);
  const [newsActionId, setNewsActionId] = useState(null);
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

  useEffect(() => {
    if (user && !isPm && onNavigate) {
      onNavigate('dashboard');
    }
  }, [user, isPm, onNavigate]);

  const toggleExpanded = (key) => {
    setExpandedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const loadAll = useCallback(async () => {
    if (!isPm) return;
    setLoading(true);
    setError('');
    setUssdError('');
    setNewsError('');
    try {
      const [geoRes, staffRes, auditRes, ussdRes, newsRes] = await Promise.all([
        api.get('/geography/tree'),
        api.get('/auth/users'),
        api.get('/dashboard/audit-logs', { limit: 120 }),
        api.get('/ussd/logs').catch((err) => {
          setUssdError(err.message || 'Failed to load recent USSD gateway logs');
          return { logs: [] };
        }),
        api.get('/news/all').catch((err) => {
          setNewsError(err.message || 'Failed to load News & Updates');
          return { news: [] };
        }),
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
      setUssdLogs(ussdRes.logs || []);
      setNewsItems(newsRes.news || []);
    } catch (err) {
      setError(err.message || 'Failed to load administration data');
    } finally {
      setLoading(false);
    }
  }, [isPm]);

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
      const targetLevel = getRoleLevel(staffForm.role) || 4;
      const payload = {
        full_name: staffForm.full_name.trim(),
        email: staffForm.email.trim(),
        phone: staffForm.phone.trim() || null,
        password: staffForm.password,
        role: staffForm.role,
        job_title: staffForm.job_title.trim() || null,
        department_id: staffForm.department_id ? Number(staffForm.department_id) : null,
        zone_id: targetLevel === 1 ? null : staffForm.zone_id ? Number(staffForm.zone_id) : null,
        block_id:
          (targetLevel === 3 || targetLevel === 4) && staffForm.block_id
            ? Number(staffForm.block_id)
            : null,
        cell_id:
          targetLevel === 4 && staffForm.cell_id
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

  // --- News & Updates Helpers ---
  const openNewsModal = (item = null) => {
    setNewsFormError('');
    setEditingNews(item);
    setNewsForm(
      item
        ? {
            title: item.title || '',
            category: item.category || 'ANNOUNCEMENTS',
            zone: item.zone || '',
            summary: item.summary || '',
            content: item.content || '',
            coverImageUrl: item.coverImageUrl || '',
          }
        : emptyNewsForm(),
    );
    setNewsModalOpen(true);
  };

  const closeNewsModal = () => {
    setNewsModalOpen(false);
    setEditingNews(null);
    setNewsFormError('');
  };

  const submitNews = async (status) => {
    const title = newsForm.title.trim();
    const content = newsForm.content.trim();

    if (title.length < 3) {
      setNewsFormError('Enter a title of at least 3 characters.');
      return;
    }
    if (!content) {
      setNewsFormError('Add the full article body before saving.');
      return;
    }

    setNewsSubmitting(true);
    setNewsFormError('');
    try {
      const payload = {
        title,
        category: newsForm.category,
        zone: newsForm.zone.trim() || null,
        summary: newsForm.summary.trim() || null,
        content,
        coverImageUrl: newsForm.coverImageUrl.trim() || null,
        status,
        publishedAt:
          status === 'PUBLISHED'
            ? editingNews?.status === 'PUBLISHED' && editingNews?.publishedAt
              ? editingNews.publishedAt
              : new Date().toISOString()
            : null,
      };

      if (editingNews) {
        await api.patch(`/news/${editingNews.id}`, payload);
      } else {
        await api.post('/news', payload);
      }

      closeNewsModal();
      await loadAll();
    } catch (err) {
      setNewsFormError(err.message || 'Could not save this News & Updates article.');
    } finally {
      setNewsSubmitting(false);
    }
  };

  const handleToggleNewsStatus = async (item) => {
    setNewsActionId(item.id);
    setNewsError('');
    try {
      await api.patch(`/news/${item.id}`, {
        status: item.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
      });
      await loadAll();
    } catch (err) {
      setNewsError(err.message || 'Failed to update article status');
    } finally {
      setNewsActionId(null);
    }
  };

  const handleDeleteNews = async (item) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Delete “${item.title}”? This cannot be undone.`)
    ) {
      return;
    }
    setNewsActionId(item.id);
    setNewsError('');
    try {
      await api.del(`/news/${item.id}`);
      await loadAll();
    } catch (err) {
      setNewsError(err.message || 'Failed to delete article');
    } finally {
      setNewsActionId(null);
    }
  };

  // --- Search Filtering ---
  const term = searchQuery.trim().toLowerCase();

  const filteredZones = useMemo(() => {
    if (!term) return geo.zones;
    return geo.zones.filter((zone) => {
      const zoneDirect = [cleanZoneName(zone.name), zone.name, zone.code, zone.headquarters_town]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
      if (zoneDirect) return true;

      const zoneBlocks = geo.blocks.filter((b) => b.zone_id === zone.id);
      return zoneBlocks.some((block) => {
        const blockMatch = [block.name, block.code, block.lga]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(term));
        if (blockMatch) return true;
        const blockCells = geo.cells.filter((c) => c.block_id === block.id);
        return blockCells.some((cell) => {
          const cellMatch = [cell.name, cell.code]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(term));
          if (cellMatch) return true;
          const cellVillages = geo.villages.filter((v) => v.cell_id === cell.id);
          return cellVillages.some((v) => String(v.name || '').toLowerCase().includes(term));
        });
      });
    });
  }, [geo.zones, geo.blocks, geo.cells, geo.villages, term]);

  const filteredDepartments = useMemo(() => {
    if (!term) return geo.departments;
    if ('hq directorates & divisions'.includes(term)) return geo.departments;
    return geo.departments.filter((dept) =>
      [dept.name, dept.code, dept.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  }, [geo.departments, term]);

  const showHqGroup = !term || 'hq directorates & divisions'.includes(term) || filteredDepartments.length > 0;

  const filteredStaff = useMemo(() => {
    if (!term) return staff;
    return staff.filter((member) =>
      [
        member.full_name,
        member.email,
        member.phone,
        member.role,
        member.job_title,
        member.department_name,
        cleanZoneName(member.zone_name),
        member.block_name,
        member.cell_name,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  }, [staff, term]);

  const filteredAuditLogs = useMemo(() => {
    if (!term) return auditLogs;
    return auditLogs.filter((log) =>
      [
        log.action,
        formatAuditAction(log.action),
        log.entity_type,
        log.entity_id,
        log.actor_name,
        log.actor_email,
        log.actor_role,
        cleanZoneName(log.zone_name),
        log.ip_address,
        log.metadata ? JSON.stringify(log.metadata) : '',
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  }, [auditLogs, term]);

  const filteredUssdLogs = useMemo(() => {
    if (!term) return ussdLogs;
    return ussdLogs.filter((entry) =>
      [
        entry.phone_number,
        entry.session_id,
        entry.service_code,
        entry.input_text,
        entry.response_text,
        entry.is_terminal ? 'end' : 'con',
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  }, [ussdLogs, term]);

  const filteredNewsItems = useMemo(() => {
    if (!term) return newsItems;
    return newsItems.filter((item) =>
      [
        item.title,
        item.category,
        newsCategoryLabel(item.category),
        item.zone,
        item.summary,
        item.content,
        item.status,
        item.authorName,
        item.authorTitle,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  }, [newsItems, term]);

  if (!isPm) {
    return (
      <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Access restricted: Org &amp; Audit is strictly available to Level 1 HQ Administrators.
      </div>
    );
  }

  const tabs = [
    { id: 'geography', label: 'Geography & HQ Structure' },
    { id: 'staff', label: `Staff Accounts (${staff.length})` },
    { id: 'audit', label: `Audit Trail (${auditLogs.length})` },
    { id: 'ussd', label: `USSD Gateway Logs (${ussdLogs.length})` },
    { id: 'news', label: 'News & Updates' },
  ];

  return (
    <div className="bg-stone-50">
      {/* SINGLE-ROW CANVAS TOOLBAR (NO OUTER WHITE BOX, NO DUPLICATE HEADING) */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {/* Left Segmented Tabs */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Org and Audit sections"
        >
          {tabs.map((tab) => {
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSubTab(tab.id)}
                className={
                  isActive
                    ? 'rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors'
                    : 'rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search territory, staff, news, or logs..."
              className="w-52 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 sm:w-60"
            />
          </div>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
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

      {/* TAB 1: GEOGRAPHY & HQ STRUCTURE */}
      {subTab === 'geography' && (
        <div className="mt-5 space-y-3">
          {/* Compact Top-Right Geographic Creation Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => openGeoModal('zone')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Zone</span>
            </button>
            <button
              type="button"
              onClick={() => openGeoModal('block')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Block</span>
            </button>
            <button
              type="button"
              onClick={() => openGeoModal('cell')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Cell</span>
            </button>
            <button
              type="button"
              onClick={() => openGeoModal('village')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Village</span>
            </button>
          </div>

          {loading && geo.zones.length === 0 ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              />
            ))
          ) : filteredZones.length === 0 && !showHqGroup ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              No agricultural zones, blocks, cells, or HQ directorates match your search.
            </div>
          ) : (
            <>
              {filteredZones.map((zone) => {
                const cardKey = `zone-${zone.id}`;
                const isExpanded = Boolean(expandedIds[cardKey]);
                const zoneBlocks = geo.blocks.filter((b) => b.zone_id === zone.id);
                const zoneBlockIds = new Set(zoneBlocks.map((b) => b.id));
                const zoneCells = geo.cells.filter((c) => zoneBlockIds.has(c.block_id));

                return (
                  <div
                    key={zone.id}
                    className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpanded(cardKey)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          toggleExpanded(cardKey);
                        }
                      }}
                      className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <MapPin className="h-4 w-4 shrink-0 text-emerald-700" />
                          <h3 className="text-sm font-bold text-slate-900">
                            {cleanZoneName(zone.name)}
                          </h3>
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                            {zone.code}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          HQ Town: {zone.headquarters_town || 'Plateau HQ'} • {zoneBlocks.length}{' '}
                          Blocks • {zoneCells.length} Cells
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4">
                        <div className="space-y-3 rounded-xl bg-stone-50/90 p-4">
                          {zoneBlocks.length === 0 ? (
                            <p className="text-xs text-slate-500">
                              No extension blocks added in this zone yet.
                            </p>
                          ) : (
                            zoneBlocks.map((block) => {
                              const blockCells = geo.cells.filter((c) => c.block_id === block.id);
                              return (
                                <div
                                  key={block.id}
                                  className="rounded-xl border border-slate-200/70 bg-white p-4"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-bold text-slate-900">
                                      {block.name} Block{' '}
                                      {block.lga && (
                                        <span className="font-normal text-slate-500">
                                          (LGA: {block.lga})
                                        </span>
                                      )}
                                    </p>
                                    <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                                      {block.code}
                                    </span>
                                  </div>

                                  {blockCells.length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-400">No cells assigned.</p>
                                  ) : (
                                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                      {blockCells.map((cell) => {
                                        const cellVillages = geo.villages.filter(
                                          (v) => v.cell_id === cell.id,
                                        );
                                        return (
                                          <div
                                            key={cell.id}
                                            className="rounded-xl bg-stone-50/90 p-3"
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <p className="text-xs font-bold text-emerald-900">
                                                {cell.name} Cell
                                              </p>
                                              <span className="font-mono text-xs text-slate-500">
                                                {cell.code}
                                              </span>
                                            </div>
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                              {cellVillages.length === 0 ? (
                                                <span className="text-xs text-slate-400">
                                                  No villages
                                                </span>
                                              ) : (
                                                cellVillages.map((v) => (
                                                  <span
                                                    key={v.id}
                                                    className="inline-flex rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700"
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
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* HQ Directorates & Divisions Accordion Group */}
              {showHqGroup && (
                <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={Boolean(expandedIds['hq-directorates'])}
                    onClick={() => toggleExpanded('hq-directorates')}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggleExpanded('hq-directorates');
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Building2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        <h3 className="text-sm font-bold text-slate-900">
                          HQ Directorates &amp; Divisions ({geo.departments.length})
                        </h3>
                        <span className="rounded-lg bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          HQ-PM
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Headquarters directorates &amp; divisions reporting to the Programme Manager
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      {expandedIds['hq-directorates'] ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {expandedIds['hq-directorates'] && (
                    <div className="mt-4">
                      <div className="grid grid-cols-1 gap-3 rounded-xl bg-stone-50/90 p-4 sm:grid-cols-2 lg:grid-cols-3">
                        {(term && !'hq directorates & divisions'.includes(term)
                          ? filteredDepartments
                          : geo.departments
                        ).map((dept) => (
                          <div
                            key={dept.id}
                            className="rounded-xl border border-slate-200/70 bg-white p-3.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-slate-900">{dept.name}</p>
                              <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                                {dept.code}
                              </span>
                            </div>
                            {dept.description && (
                              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                {dept.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: STAFF ACCOUNTS */}
      {subTab === 'staff' && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={openStaffModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Staff Account</span>
            </button>
          </div>

          {loading && staff.length === 0 ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              />
            ))
          ) : filteredStaff.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              <Users className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2">
                {searchQuery
                  ? 'No staff accounts match your search.'
                  : 'No PADP staff accounts found.'}
              </p>
            </div>
          ) : (
            filteredStaff.map((member, idx) => {
              const cardKey = `staff-${member.id}`;
              const isExpanded = Boolean(expandedIds[cardKey]);
              const levelMeta = getLevelMeta(member.role);
              const rolePermissions = ROLE_HIERARCHY_META[member.role] || ROLE_HIERARCHY_META.FIELD_OFFICER;
              const scopeLabel =
                getRoleLevel(member.role) === 1
                  ? 'All Plateau Zones'
                  : [cleanZoneName(member.zone_name), member.block_name, member.cell_name]
                      .filter(Boolean)
                      .join(' › ') || 'Unassigned';
              const isSelf = member.id === user?.id;

              return (
                <div
                  key={member.id}
                  className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(cardKey)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggleExpanded(cardKey);
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <StaffAvatar member={member} index={idx} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-bold text-slate-900">
                            {member.full_name}
                          </h3>
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                            {member.role}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {member.job_title || levelMeta.roleLabel} • {scopeLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5 self-end sm:self-center">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${levelMeta.pillClass}`}
                      >
                        {levelMeta.levelLabel}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          member.is_active
                            ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-800'
                            : 'border border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {member.is_active ? 'Active' : 'Deactivated'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4">
                      <div className="space-y-4 rounded-xl bg-stone-50/90 p-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="rounded-xl border border-slate-200/70 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Contact Details
                            </p>
                            <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                              {member.email}
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-slate-500">
                              {member.phone || 'No phone on file'}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/70 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Territory &amp; Directorate
                            </p>
                            <p className="mt-1 text-xs font-semibold text-slate-800">{scopeLabel}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {member.department_name || 'General PADP Operations'}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/70 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Account Status
                            </p>
                            <p className="mt-1 text-xs font-semibold text-slate-800">
                              {rolePermissions.badge}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Created: {formatTimestamp(member.created_at)}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200/70 bg-white p-3.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Role Permission Summary
                          </p>
                          <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-slate-700 sm:grid-cols-2">
                            {rolePermissions.canDo.slice(0, 4).map((item) => (
                              <li key={item} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-slate-500">
                            Farmer verifications and approvals are managed strictly in Farmer Registry.
                          </p>
                          <button
                            type="button"
                            disabled={isSelf || togglingStaffId === member.id}
                            onClick={() => handleToggleStaffStatus(member)}
                            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                              member.is_active
                                ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'bg-emerald-800 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {isSelf
                              ? 'Current User (Active)'
                              : togglingStaffId === member.id
                                ? 'Updating...'
                                : member.is_active
                                  ? 'Deactivate Account'
                                  : 'Activate Account'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: AUDIT TRAIL */}
      {subTab === 'audit' && (
        <div className="mt-5 space-y-3">
          {loading && auditLogs.length === 0 ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              />
            ))
          ) : filteredAuditLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              <FileClock className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2">
                {searchQuery
                  ? 'No audit trail entries match your search.'
                  : 'No security audit entries recorded yet.'}
              </p>
            </div>
          ) : (
            filteredAuditLogs.map((log) => {
              const cardKey = `audit-${log.id}`;
              const isExpanded = Boolean(expandedIds[cardKey]);

              return (
                <div
                  key={log.id}
                  className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(cardKey)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggleExpanded(cardKey);
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {formatAuditAction(log.action)}
                        </h3>
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {log.action}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {log.actor_name || log.actor_role || 'System'} •{' '}
                        {cleanZoneName(log.zone_name) || 'State-wide'} •{' '}
                        {formatTimestamp(log.created_at)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                      <span className="rounded-full border border-slate-200 bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {log.actor_role || 'SYSTEM'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4">
                      <div className="space-y-3 rounded-xl bg-stone-50/90 p-4">
                        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                          <div className="rounded-xl border border-slate-200/70 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Target Record
                            </p>
                            <p className="mt-1 font-mono font-semibold text-slate-800">
                              {log.entity_type || 'N/A'}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-slate-500">
                              ID: {log.entity_id || '—'}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/70 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Actor &amp; IP Address
                            </p>
                            <p className="mt-1 truncate font-semibold text-slate-800">
                              {log.actor_email || log.actor_name || 'System'}
                            </p>
                            <p className="mt-0.5 font-mono text-slate-500">
                              {log.ip_address || 'Internal / N/A'}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/70 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Operational Scope
                            </p>
                            <p className="mt-1 font-semibold text-slate-800">
                              {cleanZoneName(log.zone_name) || 'State-wide'}
                            </p>
                            <p className="mt-0.5 text-slate-500">
                              {formatTimestamp(log.created_at)}
                            </p>
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Recorded Event Metadata
                          </p>
                          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-white p-3 font-mono text-xs leading-relaxed text-slate-700">
                            {JSON.stringify(log.metadata || {}, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: USSD GATEWAY LOGS */}
      {subTab === 'ussd' && (
        <div className="mt-5 space-y-3">
          {ussdError && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{ussdError}</span>
            </div>
          )}

          {loading && ussdLogs.length === 0 ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              />
            ))
          ) : filteredUssdLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              <Radio className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2">
                {searchQuery
                  ? 'No USSD gateway logs match your search.'
                  : 'No recent USSD gateway sessions recorded yet.'}
              </p>
            </div>
          ) : (
            filteredUssdLogs.map((entry) => {
              const cardKey = `ussd-${entry.id}`;
              const isExpanded = Boolean(expandedIds[cardKey]);
              const isTerminal = Boolean(entry.is_terminal);

              return (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(cardKey)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggleExpanded(cardKey);
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {entry.phone_number}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isTerminal
                              ? 'bg-stone-100 text-slate-700'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {isTerminal ? 'END' : 'CON'}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        <span className="font-mono">
                          Input: {entry.input_text ? entry.input_text : '(initial dial)'}
                        </span>{' '}
                        • {formatTimestamp(entry.created_at)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                      <span className="font-mono text-xs text-slate-400">
                        {entry.service_code || '*384*7237#'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4">
                      <div className="space-y-3 rounded-xl bg-stone-50/90 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-mono">
                            Session: {entry.session_id || '—'} • Shortcode:{' '}
                            {entry.service_code || '*384*7237#'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Lock className="h-3 w-3" />
                            Read-only gateway log (verify USSD signups in Farmer Registry)
                          </span>
                        </div>

                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-800">
                          {entry.response_text}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 5: NEWS & UPDATES */}
      {subTab === 'news' && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Publish, unpublish, edit, or delete articles shown in the public News &amp; Updates
              section.
            </p>
            <button
              type="button"
              onClick={() => openNewsModal(null)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Publish News</span>
            </button>
          </div>

          {newsError && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{newsError}</span>
            </div>
          )}

          {loading && newsItems.length === 0 ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              />
            ))
          ) : filteredNewsItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              <Newspaper className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2">
                {searchQuery
                  ? 'No News & Updates articles match your search.'
                  : 'No News & Updates articles yet. Use Publish News to create the first one.'}
              </p>
            </div>
          ) : (
            filteredNewsItems.map((item) => {
              const cardKey = `news-${item.id}`;
              const isExpanded = Boolean(expandedIds[cardKey]);
              const isPublished = item.status === 'PUBLISHED';
              const isBusy = newsActionId === item.id;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(cardKey)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggleExpanded(cardKey);
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Newspaper className="h-4 w-4 shrink-0 text-emerald-700" />
                        <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          {newsCategoryLabel(item.category)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isPublished
                              ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-800'
                              : 'border border-slate-200 bg-stone-100 text-slate-700'
                          }`}
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.authorName || item.authorTitle || 'PADP Communications Desk'} •{' '}
                        {formatTimestamp(item.publishedAt || item.createdAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4">
                      <div className="space-y-3 rounded-xl bg-stone-50/90 p-4">
                        {item.summary && (
                          <p className="text-sm font-semibold leading-relaxed text-slate-800">
                            {item.summary}
                          </p>
                        )}

                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                          {item.content}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-slate-500">
                            {newsCategoryLabel(item.category)} • {item.zone || 'State-wide'} •{' '}
                            {isPublished
                              ? `Published ${formatTimestamp(item.publishedAt || item.createdAt)}`
                              : `Draft updated ${formatTimestamp(
                                  item.updatedAt || item.createdAt,
                                )}`}
                          </p>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openNewsModal(item);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleToggleNewsStatus(item);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                isPublished
                                  ? 'border border-slate-200 bg-white text-slate-700 hover:bg-stone-100/70'
                                  : 'bg-emerald-800 text-white hover:bg-emerald-900'
                              }`}
                            >
                              {isPublished ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                              <span>{isPublished ? 'Unpublish' : 'Publish'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleDeleteNews(item);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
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
                      {cleanZoneName(z.name)}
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

          <div className="flex justify-end gap-2.5 pt-2">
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
        subtitle="Provision a role-scoped account across Levels 1–4 (HQ, Zone, Block, or Field/VEA)."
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
                <option value="FIELD_OFFICER">Level 4 — FIELD_OFFICER (VEA)</option>
                <option value="BLOCK_SUPERVISOR">Level 3 — BLOCK_SUPERVISOR (BES)</option>
                <option value="ZONAL_MANAGER">Level 2 — ZONAL_MANAGER</option>
                <option value="PM">Level 1 — PM (HQ Admin)</option>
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

          {getRoleLevel(staffForm.role) !== 1 && (
            <div className="rounded-xl border border-slate-200/80 bg-stone-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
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
                        {cleanZoneName(z.name)}
                      </option>
                    ))}
                  </select>
                </div>

                {(getRoleLevel(staffForm.role) === 3 || getRoleLevel(staffForm.role) === 4) && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700">Block *</label>
                    <select
                      required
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
                      <option value="">Select block</option>
                      {staffBlocks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {getRoleLevel(staffForm.role) === 4 && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700">Cell *</label>
                    <select
                      required
                      disabled={!staffForm.block_id}
                      value={staffForm.cell_id}
                      onChange={(e) =>
                        setStaffForm((f) => ({ ...f, cell_id: e.target.value }))
                      }
                      className="input-field mt-1"
                    >
                      <option value="">Select cell</option>
                      {staffCells.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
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

      {/* Modal: Publish / Edit News & Updates */}
      {newsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-editor-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeNewsModal();
          }}
        >
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 px-6 py-4">
              <div>
                <h2 id="news-editor-title" className="text-lg font-semibold text-slate-900">
                  {editingNews ? 'Edit News & Update' : 'Publish News & Update'}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Published articles appear immediately in the public News &amp; Updates section.
                </p>
              </div>
              <button
                type="button"
                onClick={closeNewsModal}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
                aria-label="Close news editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(event) => event.preventDefault()}
              className="space-y-4 overflow-y-auto px-6 pb-6"
            >
              {newsFormError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{newsFormError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700">Title *</label>
                <input
                  type="text"
                  value={newsForm.title}
                  onChange={(event) =>
                    setNewsForm((form) => ({ ...form, title: event.target.value }))
                  }
                  placeholder="e.g. Highland Potato Field Scouting Summary"
                  className="input-field mt-1"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Category *</label>
                  <select
                    value={newsForm.category}
                    onChange={(event) =>
                      setNewsForm((form) => ({ ...form, category: event.target.value }))
                    }
                    className="input-field mt-1"
                  >
                    {NEWS_CATEGORY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700">Zone</label>
                  <input
                    type="text"
                    value={newsForm.zone}
                    onChange={(event) =>
                      setNewsForm((form) => ({ ...form, zone: event.target.value }))
                    }
                    placeholder="State-wide, Northern Zone…"
                    className="input-field mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Summary</label>
                <textarea
                  rows={2}
                  value={newsForm.summary}
                  onChange={(event) =>
                    setNewsForm((form) => ({ ...form, summary: event.target.value }))
                  }
                  placeholder="Short preview shown on the public news card."
                  className="input-field mt-1"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Body *</label>
                <textarea
                  rows={8}
                  value={newsForm.content}
                  onChange={(event) =>
                    setNewsForm((form) => ({ ...form, content: event.target.value }))
                  }
                  placeholder="Write the full article. Separate paragraphs with a blank line."
                  className="input-field mt-1"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Cover Image URL</label>
                <input
                  type="text"
                  value={newsForm.coverImageUrl}
                  onChange={(event) =>
                    setNewsForm((form) => ({ ...form, coverImageUrl: event.target.value }))
                  }
                  placeholder="/news/extension-field-walk.jpg"
                  className="input-field mt-1"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Use an existing PADP image path or a public https image URL. A relevant
                  placeholder is chosen automatically when left blank.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button type="button" onClick={closeNewsModal} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={newsSubmitting}
                  onClick={() => submitNews('DRAFT')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-medium text-slate-800 transition hover:border-stone-400 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{newsSubmitting ? 'Saving…' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  disabled={newsSubmitting}
                  onClick={() => submitNews('PUBLISHED')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-base font-medium text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>{newsSubmitting ? 'Publishing…' : 'Publish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
