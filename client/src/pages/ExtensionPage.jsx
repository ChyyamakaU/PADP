import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  ChevronDown,
  ChevronUp,
  CloudOff,
  Plus,
  Search,
} from 'lucide-react';
import { api } from '../api/client.js';
import AskPadpAiDrawer from '../components/AskPadpAiDrawer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatTerritoryBadge } from '../utils/roles.js';
import Modal from '../components/Modal.jsx';
import {
  createClientUuid,
  enqueueRecord,
  getOfflineReference,
} from '../lib/offlineSync';

const VEA_QUICK_PROMPTS = [
  'Integrated Pest Management for Irish potato and tomato',
  'Safe pesticide application and PPE checklist',
  'Post-harvest handling for maize and vegetables',
  'Soil and ridge conservation on Plateau slopes',
];

const QUERY_CATEGORIES = [
  'Pest & Disease Diagnostics',
  'Agronomic & Crop Advice',
  'Post-Harvest Handling',
  'Extension Visit Request',
  'Soil & Water Management',
  'WIA & Farmer Group Support',
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function cleanZoneName(name, fallback = 'State-wide') {
  if (!name) return fallback;
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function getQueryStatusPill(status) {
  const key = String(status || '').toUpperCase();
  if (key === 'RESOLVED') {
    return {
      label: 'Resolved',
      className: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    };
  }
  if (key === 'IN_PROGRESS') {
    return {
      label: 'In Progress',
      className: 'bg-sky-50 text-sky-800 border border-sky-200/80',
    };
  }
  return {
    label: 'Open',
    className: 'bg-rose-50 text-rose-700 border border-rose-200',
  };
}

function getAdvisoryStatusPill(status) {
  const key = String(status || '').toUpperCase();
  if (key === 'PUBLISHED') {
    return {
      label: 'Published',
      className: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    };
  }
  return {
    label: 'Draft',
    className: 'bg-stone-100 text-slate-700 border border-slate-200',
  };
}

function getAiStatusPill(status) {
  const key = String(status || '').toUpperCase();
  if (key === 'RESOLVED') {
    return {
      label: 'Resolved',
      className: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    };
  }
  if (key === 'IN_REVIEW') {
    return {
      label: 'In Review',
      className: 'bg-sky-50 text-sky-800 border border-sky-200/80',
    };
  }
  return {
    label: 'Pending',
    className: 'bg-stone-100 text-slate-700 border border-slate-200',
  };
}

function formatSourceShort(source) {
  const key = String(source || '').toUpperCase();
  if (key === 'USSD') return 'USSD';
  if (key === 'WEB_PUBLIC') return 'Web';
  if (key === 'OFFICER_ASSISTED') return 'Officer';
  return source || 'Field Desk';
}

export default function ExtensionPage({ initialSubTab = 'visits' }) {
  const { user, hasLevel } = useAuth();
  const isPm = hasLevel(1);
  const canPublishAdvisory = hasLevel(1, 2);
  const territoryPillLabel = useMemo(() => formatTerritoryBadge(user), [user]);

  const [subTab, setSubTab] = useState(initialSubTab || 'visits');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState({});

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const [aiCases, setAiCases] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiActionId, setAiActionId] = useState('');
  const [veaLang, setVeaLang] = useState('en');
  const [veaPendingPrompt, setVeaPendingPrompt] = useState(null);
  const [caseNotesDraft, setCaseNotesDraft] = useState({});

  const [visits, setVisits] = useState([]);
  const [queries, setQueries] = useState([]);
  const [advisories, setAdvisories] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Log Visit Modal
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [visitForm, setVisitForm] = useState({
    farmer_id: '',
    visit_date: todayIso(),
    topic: '',
    observations: '',
    recommendations: '',
    follow_up_required: false,
    follow_up_date: '',
  });
  const [visitError, setVisitError] = useState('');
  const [visitSubmitting, setVisitSubmitting] = useState(false);
  const [visitNotice, setVisitNotice] = useState('');

  // Follow-up Modal
  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false);
  const [followUpError, setFollowUpError] = useState('');

  // Log Query Modal
  const [queryModalOpen, setQueryModalOpen] = useState(false);
  const [queryForm, setQueryForm] = useState({
    farmer_id: '',
    farmer_name: '',
    farmer_phone: '',
    zone_id: '',
    category: QUERY_CATEGORIES[0],
    description: '',
  });
  const [queryError, setQueryError] = useState('');
  const [querySubmitting, setQuerySubmitting] = useState(false);

  // Respond Query Modal
  const [respondTarget, setRespondTarget] = useState(null);
  const [respondForm, setRespondForm] = useState({
    status: 'IN_PROGRESS',
    response_notes: '',
  });
  const [respondError, setRespondError] = useState('');
  const [respondSubmitting, setRespondSubmitting] = useState(false);

  // Publish Advisory Modal
  const [advisoryModalOpen, setAdvisoryModalOpen] = useState(false);
  const [advisoryForm, setAdvisoryForm] = useState({
    title: '',
    topic: '',
    crop_focus: '',
    zone_id: '',
    body: '',
    status: 'PUBLISHED',
  });
  const [advisoryError, setAdvisoryError] = useState('');
  const [advisorySubmitting, setAdvisorySubmitting] = useState(false);

  const toggleExpanded = (key) => {
    setExpandedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const loadAiCases = useCallback(async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await api.get('/ai/escalations');
      const cases = res.cases || [];
      setAiCases(cases);
      setCaseNotesDraft((prev) => {
        const next = { ...prev };
        for (const item of cases) {
          if (next[item.id] === undefined) {
            next[item.id] = item.review_notes || '';
          }
        }
        return next;
      });
    } catch (err) {
      setAiError(err.message || 'Failed to load escalated AI cases');
    } finally {
      setAiLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [visitsRes, queriesRes, advisoriesRes, farmersRes, geoRes] = await Promise.all([
        api.get('/extension/visits'),
        api.get('/extension/queries'),
        api.get('/extension/advisories'),
        api.get('/farmers'),
        api.get('/geography/tree'),
        loadAiCases(),
      ]);
      setVisits(visitsRes.visits || []);
      setQueries(queriesRes.queries || []);
      setAdvisories(advisoriesRes.advisories || []);
      setFarmers(farmersRes.farmers || []);
      setZones(geoRes.zones || []);
    } catch (err) {
      setError(err.message || 'Failed to load extension hub data');
    } finally {
      setLoading(false);
    }
  }, [loadAiCases]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateAiCase = async (id, status, reviewNotes) => {
    setAiActionId(id + (status || 'NOTES'));
    setAiError('');
    try {
      const payload = {};
      if (status) payload.status = status;
      if (reviewNotes !== undefined) {
        payload.review_notes = reviewNotes.trim() || null;
      }
      await api.patch(`/ai/escalations/${id}`, payload);
      await loadAiCases();
    } catch (err) {
      setAiError(err.message || 'Could not update case');
    } finally {
      setAiActionId('');
    }
  };

  const launchVeaPrompt = (promptText) => {
    setVeaPendingPrompt({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: promptText,
      language: veaLang,
    });
    setAiOpen(true);
  };

  // --- Handlers: Field Visits ---
  const openVisitModal = () => {
    setVisitError('');
    setVisitNotice('');
    setVisitForm({
      farmer_id: farmers[0]?.id || '',
      visit_date: todayIso(),
      topic: '',
      observations: '',
      recommendations: '',
      follow_up_required: false,
      follow_up_date: '',
    });
    setVisitModalOpen(true);
  };

  const handleCreateVisit = async (e) => {
    e.preventDefault();
    setVisitError('');
    setVisitSubmitting(true);

    const payload = {
      farmer_id: visitForm.farmer_id,
      visit_date: visitForm.visit_date,
      topic: visitForm.topic.trim(),
      observations: visitForm.observations.trim(),
      recommendations: visitForm.recommendations.trim() || null,
      follow_up_required: Boolean(visitForm.follow_up_required),
      follow_up_date:
        visitForm.follow_up_required && visitForm.follow_up_date ? visitForm.follow_up_date : null,
    };
    const clientUuid = createClientUuid();
    const capturedAt = new Date().toISOString();

    const queueOfflineVisit = async () => {
      const record = await enqueueRecord('field_visit', payload, {
        id: clientUuid,
        capturedAt,
      });
      setVisitModalOpen(false);
      setVisitNotice(
        `Field visit saved offline on this device (${getOfflineReference(record)}). It will sync automatically when internet returns.`,
      );
    };

    const isConnectivityFailure = (err) =>
      Boolean(
        err &&
          (err.isNetworkError ||
            err.name === 'TypeError' ||
            /failed to fetch|networkerror|network request failed/i.test(err.message || '')),
      );

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await queueOfflineVisit();
        return;
      }

      await api.post('/extension/visits', {
        ...payload,
        client_uuid: clientUuid,
        captured_at: capturedAt,
      });
      setVisitModalOpen(false);
      await loadAll();
    } catch (err) {
      if (isConnectivityFailure(err)) {
        try {
          await queueOfflineVisit();
        } catch (queueErr) {
          setVisitError(queueErr.message || 'Could not save field visit offline');
        }
        return;
      }
      setVisitError(err.message || 'Could not log field visit');
    } finally {
      setVisitSubmitting(false);
    }
  };

  const openFollowUpModal = (visit) => {
    setFollowUpTarget(visit);
    setFollowUpNotes(visit.follow_up_notes || '');
    setFollowUpError('');
  };

  const handleCompleteFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpTarget) return;
    setFollowUpSubmitting(true);
    setFollowUpError('');
    try {
      await api.patch(`/extension/visits/${followUpTarget.id}/follow-up`, {
        follow_up_completed: true,
        follow_up_notes: followUpNotes.trim() || 'Follow-up completed and verified in field.',
      });
      setFollowUpTarget(null);
      await loadAll();
    } catch (err) {
      setFollowUpError(err.message || 'Could not mark follow-up completed');
    } finally {
      setFollowUpSubmitting(false);
    }
  };

  // --- Handlers: Farmer Support Queries ---
  const openQueryModal = () => {
    setQueryError('');
    setQueryForm({
      farmer_id: '',
      farmer_name: '',
      farmer_phone: '',
      zone_id: !isPm && user?.zone_id ? String(user.zone_id) : zones[0] ? String(zones[0].id) : '',
      category: QUERY_CATEGORIES[0],
      description: '',
    });
    setQueryModalOpen(true);
  };

  const handleQueryFarmerLink = (farmerId) => {
    const selected = farmers.find((f) => f.id === farmerId);
    if (selected) {
      setQueryForm((prev) => ({
        ...prev,
        farmer_id: selected.id,
        farmer_name: selected.full_name,
        farmer_phone: selected.phone,
        zone_id: String(selected.zone_id),
      }));
    } else {
      setQueryForm((prev) => ({
        ...prev,
        farmer_id: '',
      }));
    }
  };

  const handleCreateQuery = async (e) => {
    e.preventDefault();
    setQueryError('');
    setQuerySubmitting(true);
    try {
      await api.post('/extension/queries', {
        farmer_id: queryForm.farmer_id || null,
        farmer_name: queryForm.farmer_name.trim() || null,
        farmer_phone: queryForm.farmer_phone.trim() || null,
        zone_id: queryForm.zone_id ? Number(queryForm.zone_id) : null,
        category: queryForm.category,
        description: queryForm.description.trim(),
      });
      setQueryModalOpen(false);
      await loadAll();
    } catch (err) {
      setQueryError(err.message || 'Could not log farmer query');
    } finally {
      setQuerySubmitting(false);
    }
  };

  const openRespondModal = (q) => {
    setRespondTarget(q);
    setRespondForm({
      status: q.status === 'OPEN' ? 'IN_PROGRESS' : q.status,
      response_notes: q.response_notes || '',
    });
    setRespondError('');
  };

  const handleRespondSubmit = async (e) => {
    e.preventDefault();
    if (!respondTarget) return;
    setRespondSubmitting(true);
    setRespondError('');
    try {
      await api.patch(`/extension/queries/${respondTarget.id}`, {
        status: respondForm.status,
        response_notes: respondForm.response_notes.trim() || null,
      });
      setRespondTarget(null);
      await loadAll();
    } catch (err) {
      setRespondError(err.message || 'Failed to update query response');
    } finally {
      setRespondSubmitting(false);
    }
  };

  // --- Handlers: Advisories ---
  const openAdvisoryModal = () => {
    setAdvisoryError('');
    setAdvisoryForm({
      title: '',
      topic: '',
      crop_focus: '',
      zone_id: !isPm && user?.zone_id ? String(user.zone_id) : '',
      body: '',
      status: 'PUBLISHED',
    });
    setAdvisoryModalOpen(true);
  };

  const handlePublishAdvisory = async (e) => {
    e.preventDefault();
    setAdvisoryError('');
    setAdvisorySubmitting(true);
    try {
      await api.post('/extension/advisories', {
        title: advisoryForm.title.trim(),
        topic: advisoryForm.topic.trim(),
        crop_focus: advisoryForm.crop_focus.trim() || null,
        zone_id: advisoryForm.zone_id ? Number(advisoryForm.zone_id) : null,
        body: advisoryForm.body.trim(),
        status: advisoryForm.status,
      });
      setAdvisoryModalOpen(false);
      await loadAll();
    } catch (err) {
      setAdvisoryError(err.message || 'Failed to publish advisory');
    } finally {
      setAdvisorySubmitting(false);
    }
  };

  // Filtered lists per tab
  const term = searchQuery.trim().toLowerCase();

  const filteredVisits = useMemo(() => {
    if (!term) return visits;
    return visits.filter((v) =>
      [v.topic, v.farmer_name, v.farmer_code, v.zone_name, v.block_name, v.officer_name, v.observations]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(term)),
    );
  }, [visits, term]);

  const filteredQueries = useMemo(() => {
    if (!term) return queries;
    return queries.filter((q) =>
      [q.query_ref, q.category, q.farmer_name, q.farmer_phone, q.zone_name, q.description, q.response_notes]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(term)),
    );
  }, [queries, term]);

  const filteredAdvisories = useMemo(() => {
    if (!term) return advisories;
    return advisories.filter((a) =>
      [a.title, a.topic, a.crop_focus, a.zone_name, a.body, a.published_by_name]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(term)),
    );
  }, [advisories, term]);

  const filteredAiCases = useMemo(() => {
    if (!term) return aiCases;
    return aiCases.filter((c) =>
      [
        c.case_ref,
        c.farmer_name,
        c.farmer_phone,
        c.zone_name,
        c.block_name,
        c.question,
        c.ai_response_summary,
        c.diagnosis_json?.likely_issue,
        c.assigned_officer_name,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(term)),
    );
  }, [aiCases, term]);

  const searchPlaceholder =
    subTab === 'queries'
      ? 'Search queries or farmer...'
      : subTab === 'advisories'
        ? 'Search advisories or crop...'
        : subTab === 'ai'
          ? 'Search AI cases or farmer...'
          : 'Search visits or farmer...';

  const tabItems = [
    { id: 'visits', label: `Field Visits (${visits.length})` },
    { id: 'queries', label: `Support Queries (${queries.length})` },
    { id: 'advisories', label: `Advisories / Info Centre (${advisories.length})` },
    { id: 'ai', label: `VEA Research & AI Cases (${aiCases.length})` },
  ];

  return (
    <div className="bg-stone-50">
      {/* SINGLE-ROW CANVAS TOOLBAR (NO DUPLICATE HEADING, NO OUTER WHITE BOX) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left Category Tabs */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Extension Hub sections">
          {tabItems.map((tab) => {
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setSubTab(tab.id);
                  if (tab.id === 'ai') loadAiCases();
                }}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-stone-100/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Controls: Search + Scope Badge + Contextual Primary CTA */}
        <div className="flex flex-wrap items-center gap-2.5">
          {!isPm && territoryPillLabel && (
            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
              {territoryPillLabel}
            </span>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-52 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 sm:w-60"
            />
          </div>

          {subTab === 'visits' && (
            <button
              type="button"
              onClick={openVisitModal}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Log Field Visit</span>
            </button>
          )}
          {subTab === 'queries' && (
            <button
              type="button"
              onClick={openQueryModal}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>New Query</span>
            </button>
          )}
          {subTab === 'advisories' && canPublishAdvisory && (
            <button
              type="button"
              onClick={openAdvisoryModal}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Publish Advisory</span>
            </button>
          )}
          {subTab === 'ai' && (
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>New AI Case</span>
            </button>
          )}
        </div>
      </div>

      {visitNotice && (
        <div
          className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{visitNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setVisitNotice('')}
            className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-5 space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
            />
          ))}
        </div>
      ) : (
        <>
          {/* SUB-TAB 1: FIELD VISITS ACCORDION LIST */}
          {subTab === 'visits' && (
            <div className="mt-5 space-y-3">
              {filteredVisits.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
                  {term
                    ? 'No field visits match your search.'
                    : 'No extension visits logged in your operational scope yet.'}
                </div>
              ) : (
                filteredVisits.map((visit) => {
                  const key = `visit-${visit.id}`;
                  const isExpanded = Boolean(expandedIds[key]);
                  const isFollowUpDue = Boolean(
                    visit.follow_up_required && !visit.follow_up_completed,
                  );
                  const isFollowUpDone = Boolean(
                    visit.follow_up_required && visit.follow_up_completed,
                  );
                  const metaParts = [
                    `${visit.farmer_name}${visit.farmer_code ? ` (${visit.farmer_code})` : ''}`,
                    cleanZoneName(visit.zone_name, ''),
                    visit.block_name,
                    formatDate(visit.visit_date),
                    visit.officer_name ? `VEA: ${visit.officer_name}` : '',
                  ].filter(Boolean);

                  return (
                    <div
                      key={visit.id}
                      className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                    >
                      {/* Collapsed Summary Header */}
                      <div
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpanded(key)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            toggleExpanded(key);
                          }
                        }}
                        className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{visit.topic}</h3>
                            {isFollowUpDue && (
                              <span className="rounded-full border border-slate-200 bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                Follow-up Due
                                {visit.follow_up_date ? `: ${formatDate(visit.follow_up_date)}` : ''}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            {metaParts.join(' • ')}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          {isFollowUpDue ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openFollowUpModal(visit);
                              }}
                              className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                            >
                              Mark Follow-up Done
                            </button>
                          ) : isFollowUpDone ? (
                            <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                              Follow-up Completed
                            </span>
                          ) : (
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-600">
                              Routine Visit
                            </span>
                          )}

                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {/* Expanded Dropdown Body (Zero Horizontal Divider Lines) */}
                      {isExpanded && (
                        <div className="mt-4 pt-1">
                          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                            <div className="rounded-xl bg-stone-50/90 p-4">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                FIELD OBSERVATIONS
                              </p>
                              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                                {visit.observations}
                              </p>
                            </div>
                            <div className="rounded-xl bg-emerald-50/70 p-4">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                EXTENSION RECOMMENDATIONS
                              </p>
                              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                                {visit.recommendations || 'No additional recommendations recorded.'}
                              </p>
                            </div>
                          </div>

                          {isFollowUpDone && visit.follow_up_notes && (
                            <div className="mt-3 rounded-xl bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-700">
                              <span className="font-semibold">Follow-up Outcome: </span>
                              {visit.follow_up_notes}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* SUB-TAB 2: SUPPORT QUERIES ACCORDION LIST */}
          {subTab === 'queries' && (
            <div className="mt-5 space-y-3">
              {filteredQueries.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
                  {term
                    ? 'No support queries match your search.'
                    : 'No farmer support queries found in your operational scope.'}
                </div>
              ) : (
                filteredQueries.map((q) => {
                  const key = `query-${q.id}`;
                  const isExpanded = Boolean(expandedIds[key]);
                  const statusPill = getQueryStatusPill(q.status);
                  const isOpen = String(q.status || '').toUpperCase() === 'OPEN';
                  const metaParts = [
                    q.farmer_name || 'Unregistered Caller',
                    q.farmer_phone,
                    cleanZoneName(q.zone_name, 'Zone Unspecified'),
                    formatSourceShort(q.source),
                    formatDate(q.created_at),
                  ].filter(Boolean);

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpanded(key)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            toggleExpanded(key);
                          }
                        }}
                        className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{q.category}</h3>
                            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                              {q.query_ref}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            {metaParts.join(' • ')}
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
                              openRespondModal(q);
                            }}
                            className={
                              isOpen
                                ? 'rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800'
                                : 'rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50'
                            }
                          >
                            Respond
                          </button>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 pt-1">
                          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                            <div className="rounded-xl bg-stone-50/90 p-4">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                FARMER MESSAGE
                              </p>
                              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                                {q.description}
                              </p>
                            </div>
                            <div className="rounded-xl bg-emerald-50/70 p-4">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                EXTENSION RESPONSE
                              </p>
                              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                                {q.response_notes || 'No officer response recorded yet.'}
                              </p>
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

          {/* SUB-TAB 3: ADVISORIES / INFO CENTRE ACCORDION LIST */}
          {subTab === 'advisories' && (
            <div className="mt-5 space-y-3">
              {filteredAdvisories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
                  {term
                    ? 'No advisories match your search.'
                    : 'No extension advisories available for your operational scope.'}
                </div>
              ) : (
                filteredAdvisories.map((adv) => {
                  const key = `advisory-${adv.id}`;
                  const isExpanded = Boolean(expandedIds[key]);
                  const statusPill = getAdvisoryStatusPill(adv.status);
                  const metaParts = [
                    adv.crop_focus ? `Crops: ${adv.crop_focus}` : '',
                    cleanZoneName(adv.zone_name, 'State-wide'),
                    formatDate(adv.published_at || adv.created_at),
                    adv.published_by_name || 'PADP Technical Desk',
                  ].filter(Boolean);

                  return (
                    <article
                      key={adv.id}
                      className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpanded(key)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            toggleExpanded(key);
                          }
                        }}
                        className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{adv.title}</h3>
                            {adv.topic && (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                {adv.topic}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            {metaParts.join(' • ')}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPill.className}`}
                          >
                            {statusPill.label}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 pt-1">
                          <div className="rounded-xl bg-stone-50/90 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              ADVISORY CONTENT
                            </p>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                              {adv.body}
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                            <span>
                              Issued by{' '}
                              <strong className="font-semibold text-slate-800">
                                {adv.published_by_name || 'PADP Technical Desk'}
                              </strong>
                              {adv.published_by_title ? ` • ${adv.published_by_title}` : ''}
                            </span>
                            {canPublishAdvisory && (
                              <button
                                type="button"
                                onClick={openAdvisoryModal}
                                className="font-semibold text-emerald-700 hover:underline"
                              >
                                + Publish Follow-up Advisory
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* SUB-TAB 4: VEA RESEARCH & AI CASES ACCORDION LIST */}
          {subTab === 'ai' && (
            <div className="mt-5 space-y-4">
              {/* Compact VEA Research Quick-Launch Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Bot className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        VEA Research Workspace
                      </h3>
                      <p className="text-xs text-slate-500">
                        Launch an English or Hausa agronomic research session with Ama.
                      </p>
                    </div>
                  </div>

                  <div
                    className="inline-flex rounded-xl border border-slate-200 bg-stone-50 p-0.5"
                    role="group"
                    aria-label="VEA Research AI language"
                  >
                    {['en', 'ha'].map((langOption) => (
                      <button
                        key={langOption}
                        type="button"
                        onClick={() => setVeaLang(langOption)}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                          veaLang === langOption
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {langOption === 'en' ? 'English' : 'Hausa'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {VEA_QUICK_PROMPTS.map((tip) => (
                    <button
                      key={tip}
                      type="button"
                      onClick={() => launchVeaPrompt(tip)}
                      className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <span className="truncate">{tip}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    </button>
                  ))}
                </div>
              </div>

              {aiError && (
                <div
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  role="alert"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* Escalated AI Cases Accordion Stack */}
              <div className="space-y-3">
                {aiLoading && aiCases.length === 0 ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
                    />
                  ))
                ) : filteredAiCases.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
                    {term ? 'No AI cases match your search.' : 'No escalated AI cases yet.'}
                  </div>
                ) : (
                  filteredAiCases.map((c) => {
                    const key = `ai-${c.id}`;
                    const isExpanded = Boolean(expandedIds[key]);
                    const statusPill = getAiStatusPill(c.status);
                    const diag = c.diagnosis_json || {};
                    const nonChemical =
                      Array.isArray(diag.non_chemical_first) && diag.non_chemical_first.length > 0
                        ? diag.non_chemical_first
                        : diag.pesticide_input_guidance?.non_chemical_first || [];
                    const immediateActions = diag.immediate_actions || [];
                    const activeIngredients =
                      diag.pesticide_input_guidance?.recommended_active_ingredients || [];
                    const safeUseNotes = diag.pesticide_input_guidance?.safe_use_notes || [];
                    const notesValue =
                      caseNotesDraft[c.id] !== undefined
                        ? caseNotesDraft[c.id]
                        : c.review_notes || '';

                    const caseTitle = diag.likely_issue || c.question || c.case_ref;
                    const metaParts = [
                      c.farmer_name || 'Public Farmer',
                      cleanZoneName(c.zone_name, 'Zone Unassigned'),
                      c.block_name,
                      formatDate(c.created_at),
                      c.assigned_officer_name ? `VEA: ${c.assigned_officer_name}` : '',
                    ].filter(Boolean);

                    return (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          aria-expanded={isExpanded}
                          onClick={() => {
                            toggleExpanded(key);
                            setCaseNotesDraft((prev) =>
                              prev[c.id] === undefined
                                ? { ...prev, [c.id]: c.review_notes || '' }
                                : prev,
                            );
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              toggleExpanded(key);
                            }
                          }}
                          className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-sm font-bold text-slate-900">
                                {caseTitle}
                              </h3>
                              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                                {c.case_ref}
                              </span>
                              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                {c.preferred_language === 'ha' ? 'Hausa' : 'English'}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-xs text-slate-500">
                              {metaParts.join(' • ')}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPill.className}`}
                            >
                              {statusPill.label}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-4 space-y-3.5 pt-1">
                            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                              <div className="rounded-xl bg-stone-50/90 p-4">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                  DIAGNOSTIC PROMPT &amp; FARMER CONTEXT
                                </p>
                                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                                  {c.question}
                                </p>
                                {c.farmer_phone && (
                                  <p className="mt-2 text-xs text-slate-500">
                                    Callback Phone:{' '}
                                    <strong className="text-slate-700">{c.farmer_phone}</strong>
                                  </p>
                                )}
                              </div>

                              <div className="rounded-xl bg-emerald-50/70 p-4">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                  AI-ASSISTED EXTENSION GUIDANCE
                                </p>
                                {diag.likely_issue && (
                                  <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                                    Likely issue: {diag.likely_issue} ({diag.confidence || 'Low'}{' '}
                                    confidence)
                                  </p>
                                )}
                                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                                  {c.ai_response_summary}
                                </p>
                              </div>
                            </div>

                            {(immediateActions.length > 0 ||
                              nonChemical.length > 0 ||
                              activeIngredients.length > 0 ||
                              safeUseNotes.length > 0) && (
                              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                                <div className="rounded-xl bg-stone-50/90 p-4">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                    IMMEDIATE ACTIONS &amp; IPM FIRST
                                  </p>
                                  <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-700">
                                    {[...immediateActions, ...nonChemical].map((step, idx) => (
                                      <li key={idx}>• {step}</li>
                                    ))}
                                  </ul>
                                </div>

                                {(activeIngredients.length > 0 || safeUseNotes.length > 0) && (
                                  <div className="rounded-xl bg-stone-50/90 p-4">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                      SAFE-USE &amp; TECHNICAL NOTES
                                    </p>
                                    <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-700">
                                      {[...activeIngredients, ...safeUseNotes].map((note, idx) => (
                                        <li key={idx}>• {note}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* VEA Review Notes & Status Actions */}
                            <div className="rounded-xl bg-stone-50/90 p-4">
                              <label
                                htmlFor={`case-notes-${c.id}`}
                                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                              >
                                VEA FIELD VERIFICATION &amp; REVIEW NOTES
                              </label>
                              <textarea
                                id={`case-notes-${c.id}`}
                                rows={2}
                                value={notesValue}
                                onChange={(e) =>
                                  setCaseNotesDraft((prev) => ({
                                    ...prev,
                                    [c.id]: e.target.value,
                                  }))
                                }
                                placeholder="Record field confirmation findings or advice shared with the farmer..."
                                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
                              />
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={Boolean(aiActionId)}
                                  onClick={() => updateAiCase(c.id, undefined, notesValue)}
                                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 disabled:opacity-50"
                                >
                                  {aiActionId === c.id + 'NOTES'
                                    ? 'Saving...'
                                    : 'Save Review Notes'}
                                </button>
                                {c.status !== 'IN_REVIEW' && c.status !== 'RESOLVED' && (
                                  <button
                                    type="button"
                                    disabled={Boolean(aiActionId)}
                                    onClick={() => updateAiCase(c.id, 'IN_REVIEW', notesValue)}
                                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 disabled:opacity-50"
                                  >
                                    {aiActionId === c.id + 'IN_REVIEW'
                                      ? 'Updating...'
                                      : 'Mark In Review'}
                                  </button>
                                )}
                                {c.status !== 'RESOLVED' && (
                                  <button
                                    type="button"
                                    disabled={Boolean(aiActionId)}
                                    onClick={() => updateAiCase(c.id, 'RESOLVED', notesValue)}
                                    className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
                                  >
                                    {aiActionId === c.id + 'RESOLVED'
                                      ? 'Updating...'
                                      : 'Mark Resolved'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal: Log Field Visit */}
      <Modal
        isOpen={visitModalOpen}
        onClose={() => setVisitModalOpen(false)}
        title="Log Field Extension Visit"
        subtitle="Record observations, agronomic advice, and optional follow-up schedule."
      >
        <form onSubmit={handleCreateVisit} className="space-y-4">
          {visitError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{visitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Farmer *</label>
              <select
                required
                value={visitForm.farmer_id}
                onChange={(e) => setVisitForm((f) => ({ ...f, farmer_id: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="">Select farmer</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name} ({f.farmer_code}) — {cleanZoneName(f.zone_name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Visit Date *</label>
              <input
                type="date"
                required
                value={visitForm.visit_date}
                onChange={(e) => setVisitForm((f) => ({ ...f, visit_date: e.target.value }))}
                className="input-field mt-1"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">Visit Topic *</label>
              <input
                type="text"
                required
                value={visitForm.topic}
                onChange={(e) => setVisitForm((f) => ({ ...f, topic: e.target.value }))}
                placeholder="e.g. Irish Potato Canopy Inspection & Drainage Check"
                className="input-field mt-1"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">
                Field Observations *
              </label>
              <textarea
                rows={3}
                required
                value={visitForm.observations}
                onChange={(e) => setVisitForm((f) => ({ ...f, observations: e.target.value }))}
                placeholder="Document crop stage, pest/disease scouting findings, and plot condition..."
                className="input-field mt-1"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">
                Extension Recommendations
              </label>
              <textarea
                rows={3}
                value={visitForm.recommendations}
                onChange={(e) => setVisitForm((f) => ({ ...f, recommendations: e.target.value }))}
                placeholder="Document agronomic practices, field hygiene, or water management steps advised..."
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={visitForm.follow_up_required}
                onChange={(e) =>
                  setVisitForm((f) => ({ ...f, follow_up_required: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
              />
              Schedule Follow-up Visit
            </label>

            {visitForm.follow_up_required && (
              <div className="mt-3">
                <label className="block text-sm font-semibold text-slate-700">
                  Target Follow-up Date
                </label>
                <input
                  type="date"
                  value={visitForm.follow_up_date}
                  onChange={(e) =>
                    setVisitForm((f) => ({ ...f, follow_up_date: e.target.value }))
                  }
                  className="input-field mt-1 max-w-xs"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setVisitModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={visitSubmitting} className="btn-primary">
              {visitSubmitting ? 'Saving...' : 'Save Field Visit'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Mark Follow-up Completed */}
      <Modal
        isOpen={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
        title="Complete Scheduled Follow-up"
        subtitle={
          followUpTarget ? `${followUpTarget.topic} — ${followUpTarget.farmer_name}` : ''
        }
        size="md"
      >
        <form onSubmit={handleCompleteFollowUp} className="space-y-4">
          {followUpError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{followUpError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Follow-up Outcome Notes
            </label>
            <textarea
              rows={3}
              value={followUpNotes}
              onChange={(e) => setFollowUpNotes(e.target.value)}
              placeholder="Summarize progress observed during the follow-up visit..."
              className="input-field mt-1"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFollowUpTarget(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={followUpSubmitting} className="btn-primary">
              {followUpSubmitting ? 'Updating...' : 'Mark Follow-up Done'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Log Farmer Support Query */}
      <Modal
        isOpen={queryModalOpen}
        onClose={() => setQueryModalOpen(false)}
        title="Log Farmer Support Query"
        subtitle="Record an extension help request received in person or by phone."
      >
        <form onSubmit={handleCreateQuery} className="space-y-4">
          {queryError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{queryError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Link to Registered Farmer (Optional)
            </label>
            <select
              value={queryForm.farmer_id}
              onChange={(e) => handleQueryFarmerLink(e.target.value)}
              className="input-field mt-1"
            >
              <option value="">— Walk-in / Unregistered Farmer —</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name} ({f.farmer_code}) — {f.phone}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Farmer Name</label>
              <input
                type="text"
                value={queryForm.farmer_name}
                onChange={(e) => setQueryForm((f) => ({ ...f, farmer_name: e.target.value }))}
                placeholder="Farmer full name"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Phone Number {!queryForm.farmer_id ? '*' : ''}
              </label>
              <input
                type="tel"
                required={!queryForm.farmer_id}
                value={queryForm.farmer_phone}
                onChange={(e) => setQueryForm((f) => ({ ...f, farmer_phone: e.target.value }))}
                placeholder="0803... or +234..."
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Zone *</label>
              <select
                required
                disabled={!isPm || Boolean(queryForm.farmer_id)}
                value={queryForm.zone_id}
                onChange={(e) => setQueryForm((f) => ({ ...f, zone_id: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="">Select zone</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {cleanZoneName(z.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Category *</label>
              <select
                required
                value={queryForm.category}
                onChange={(e) => setQueryForm((f) => ({ ...f, category: e.target.value }))}
                className="input-field mt-1"
              >
                {QUERY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Issue Description *
            </label>
            <textarea
              rows={3}
              required
              value={queryForm.description}
              onChange={(e) => setQueryForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe the crop issue, location, or extension assistance requested..."
              className="input-field mt-1"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setQueryModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={querySubmitting} className="btn-primary">
              {querySubmitting ? 'Logging...' : 'Log Support Query'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Respond to Farmer Query */}
      <Modal
        isOpen={Boolean(respondTarget)}
        onClose={() => setRespondTarget(null)}
        title="Respond to Farmer Support Query"
        subtitle={
          respondTarget
            ? `${respondTarget.query_ref} • ${respondTarget.farmer_name || respondTarget.farmer_phone}`
            : ''
        }
        size="md"
      >
        {respondTarget && (
          <form onSubmit={handleRespondSubmit} className="space-y-4">
            {respondError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{respondError}</span>
              </div>
            )}

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm text-slate-700">
              <p className="font-semibold text-slate-900">{respondTarget.category}</p>
              <p className="mt-1 leading-relaxed">{respondTarget.description}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Query Status *</label>
              <select
                value={respondForm.status}
                onChange={(e) => setRespondForm((f) => ({ ...f, status: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Extension Advice / Resolution Notes
              </label>
              <textarea
                rows={4}
                value={respondForm.response_notes}
                onChange={(e) => setRespondForm((f) => ({ ...f, response_notes: e.target.value }))}
                placeholder="Document technical advice shared with the farmer or visit dispatch details..."
                className="input-field mt-1"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRespondTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={respondSubmitting} className="btn-primary">
                {respondSubmitting ? 'Saving...' : 'Save Response'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Publish Advisory (PM & ZONAL_SUPERVISOR only) */}
      <Modal
        isOpen={advisoryModalOpen}
        onClose={() => setAdvisoryModalOpen(false)}
        title="Publish Extension Advisory"
        subtitle="Share timely agronomic alerts and seasonal guidance with field staff and farmers."
      >
        <form onSubmit={handlePublishAdvisory} className="space-y-4">
          {advisoryError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{advisoryError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">Headline *</label>
              <input
                type="text"
                required
                value={advisoryForm.title}
                onChange={(e) => setAdvisoryForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Early Season Contour Drainage & Crop Hygiene Alert"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Topic *</label>
              <input
                type="text"
                required
                value={advisoryForm.topic}
                onChange={(e) => setAdvisoryForm((f) => ({ ...f, topic: e.target.value }))}
                placeholder="e.g. Pest Scouting & Crop Health"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Crop Focus</label>
              <input
                type="text"
                value={advisoryForm.crop_focus}
                onChange={(e) => setAdvisoryForm((f) => ({ ...f, crop_focus: e.target.value }))}
                placeholder="e.g. Irish Potato, Maize, Acha"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Target Zone</label>
              <select
                disabled={!isPm}
                value={advisoryForm.zone_id}
                onChange={(e) => setAdvisoryForm((f) => ({ ...f, zone_id: e.target.value }))}
                className="input-field mt-1"
              >
                {isPm && <option value="">State-wide (All Plateau Zones)</option>}
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {cleanZoneName(z.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Status</label>
              <select
                value={advisoryForm.status}
                onChange={(e) => setAdvisoryForm((f) => ({ ...f, status: e.target.value }))}
                className="input-field mt-1"
              >
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">Advisory Body *</label>
              <textarea
                rows={5}
                required
                value={advisoryForm.body}
                onChange={(e) => setAdvisoryForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Write clear, actionable field guidance for extension officers and farmers..."
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAdvisoryModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={advisorySubmitting} className="btn-primary">
              {advisorySubmitting ? 'Publishing...' : 'Publish Advisory'}
            </button>
          </div>
        </form>
      </Modal>

      <AskPadpAiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        initialLanguage={veaLang}
        mode="vea"
        pendingPrompt={veaPendingPrompt}
        onPromptConsumed={() => setVeaPendingPrompt(null)}
      />
    </div>
  );
}
