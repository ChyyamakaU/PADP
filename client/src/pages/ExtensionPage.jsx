import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  HelpCircle,
  MapPin,
  Megaphone,
  MessageSquarePlus,
  Plus,
  Sprout,
  User,
} from 'lucide-react';
import { api } from '../api/client.js';
import AskPadpAiDrawer from '../components/AskPadpAiDrawer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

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

export default function ExtensionPage({ initialSubTab = 'visits' }) {
  const { user, hasRole } = useAuth();
  const isPm = hasRole('PM');
  const canPublishAdvisory = hasRole('PM', 'ZONAL_SUPERVISOR');

  const [subTab, setSubTab] = useState(initialSubTab || 'visits');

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
  const [expandedCaseIds, setExpandedCaseIds] = useState({});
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

  const toggleCaseExpanded = (caseItem) => {
    setExpandedCaseIds((prev) => ({ ...prev, [caseItem.id]: !prev[caseItem.id] }));
    setCaseNotesDraft((prev) =>
      prev[caseItem.id] === undefined ? { ...prev, [caseItem.id]: caseItem.review_notes || '' } : prev,
    );
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // --- Handlers: Field Visits ---
  const openVisitModal = () => {
    setVisitError('');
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
    try {
      await api.post('/extension/visits', {
        farmer_id: visitForm.farmer_id,
        visit_date: visitForm.visit_date,
        topic: visitForm.topic.trim(),
        observations: visitForm.observations.trim(),
        recommendations: visitForm.recommendations.trim() || null,
        follow_up_required: Boolean(visitForm.follow_up_required),
        follow_up_date:
          visitForm.follow_up_required && visitForm.follow_up_date
            ? visitForm.follow_up_date
            : null,
      });
      setVisitModalOpen(false);
      await loadAll();
    } catch (err) {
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

  const openQueriesCount = queries.filter((q) => q.status === 'OPEN').length;
  const pendingAiCasesCount = aiCases.filter((c) => c.status === 'PENDING').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Extension Hub</h2>
          <p className="text-sm text-slate-500">
            Log field visits, track follow-ups, respond to farmer queries, and publish crop
            advisories.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {subTab === 'visits' && (
            <button type="button" onClick={openVisitModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Log Field Visit
            </button>
          )}
          {subTab === 'queries' && (
            <button type="button" onClick={openQueryModal} className="btn-primary">
              <MessageSquarePlus className="h-4 w-4" />
              Log Farmer Query
            </button>
          )}
          {subTab === 'advisories' && canPublishAdvisory && (
            <button type="button" onClick={openAdvisoryModal} className="btn-primary">
              <Megaphone className="h-4 w-4" />
              Publish Advisory
            </button>
          )}
          {subTab === 'ai' && (
            <button type="button" onClick={() => setAiOpen(true)} className="btn-primary">
              <Bot className="h-4 w-4" />
              Open VEA Research AI
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E7E5DF] pb-3">
        <button
          type="button"
          onClick={() => setSubTab('visits')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'visits'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          Field Visits
          <span
            className={`rounded-full px-2 py-0.5 text-sm ${
              subTab === 'visits' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {visits.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('queries')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'queries'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          Support Queries
          <span
            className={`rounded-full px-2 py-0.5 text-sm ${
              subTab === 'queries'
                ? 'bg-white/20 text-white'
                : openQueriesCount > 0
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {queries.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('advisories')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'advisories'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <Megaphone className="h-4 w-4" />
          Advisories / Info Centre
          <span
            className={`rounded-full px-2 py-0.5 text-sm ${
              subTab === 'advisories' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {advisories.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setSubTab('ai'); loadAiCases(); }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            subTab === 'ai'
              ? 'bg-padp-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-[#FAF9F5]'
          }`}
        >
          <Bot className="h-4 w-4" />
          VEA Research &amp; AI Cases
          <span
            className={`rounded-full px-2 py-0.5 text-sm ${
              subTab === 'ai'
                ? 'bg-white/20 text-white'
                : pendingAiCasesCount > 0
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-slate-100 text-slate-700'
            }`}
            title={`${pendingAiCasesCount} pending AI escalation case(s)`}
          >
            {pendingAiCasesCount}
          </span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-10 text-center text-sm text-slate-500">
          Loading extension hub records...
        </div>
      ) : (
        <>
          {/* SUB-TAB 1: FIELD VISITS */}
          {subTab === 'visits' && (
            <div className="space-y-4">
              {visits.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No extension visits logged in your operational scope yet.
                </div>
              ) : (
                visits.map((visit) => (
                  <div
                    key={visit.id}
                    className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 border-b border-[#E7E5DF] pb-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{visit.topic}</h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                          <span className="font-semibold text-padp-800">
                            {visit.farmer_name}{' '}
                            <span className="font-mono text-slate-500">({visit.farmer_code})</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {[visit.zone_name, visit.block_name, visit.cell_name]
                              .filter(Boolean)
                              .join(' › ')}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {formatDate(visit.visit_date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            VEA: {visit.officer_name}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {visit.follow_up_required ? (
                          visit.follow_up_completed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Follow-up Completed
                            </span>
                          ) : (
                            <>
                              <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-stone-300">
                                <Clock className="h-3.5 w-3.5" />
                                Follow-up Due
                                {visit.follow_up_date ? `: ${formatDate(visit.follow_up_date)}` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => openFollowUpModal(visit)}
                                className="btn-primary px-3 py-1.5 text-sm"
                              >
                                Mark Follow-up Done
                              </button>
                            </>
                          )
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
                            Routine Visit
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5]/70 p-3.5">
                        <p className="text-[13px] font-semibold uppercase tracking-wide text-slate-500">
                          Field Observations
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                          {visit.observations}
                        </p>
                      </div>
                      <div className="rounded-xl border border-padp-100 bg-padp-50/50 p-3.5">
                        <p className="text-[13px] font-semibold uppercase tracking-wide text-padp-800">
                          Extension Recommendations
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                          {visit.recommendations || 'No additional recommendations recorded.'}
                        </p>
                      </div>
                    </div>

                    {visit.follow_up_completed && visit.follow_up_notes && (
                      <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-sm text-emerald-900">
                        <span className="font-semibold">Follow-up Outcome: </span>
                        {visit.follow_up_notes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* SUB-TAB 2: SUPPORT QUERIES */}
          {subTab === 'queries' && (
            <div className="overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E7E5DF] text-left text-sm">
                  <thead className="bg-[#FAF9F5] text-sm font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Query Ref</th>
                      <th className="px-4 py-3">Farmer &amp; Zone</th>
                      <th className="px-4 py-3">Issue &amp; Response Notes</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5DF] bg-white">
                    {queries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                          No farmer support queries found in your operational scope.
                        </td>
                      </tr>
                    ) : (
                      queries.map((q) => (
                        <tr key={q.id} className="align-top hover:bg-[#FAF9F5]/80">
                          <td className="px-5 py-3.5">
                            <p className="font-mono text-sm font-bold text-padp-800">
                              {q.query_ref}
                            </p>
                            <p className="mt-1 text-[13px] text-slate-400">
                              {formatDate(q.created_at)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {q.farmer_name || 'Unregistered Caller'}
                            </p>
                            <p className="text-sm text-slate-500">{q.farmer_phone}</p>
                            <p className="mt-1 text-sm text-slate-500">
                              {q.zone_name || 'Zone Unspecified'}
                            </p>
                          </td>
                          <td className="max-w-md px-4 py-3.5">
                            <p className="text-sm font-semibold text-slate-800">{q.category}</p>
                            <p className="mt-1 text-sm leading-relaxed text-slate-600">
                              {q.description}
                            </p>
                            {q.response_notes && (
                              <div className="mt-2 rounded-lg border border-padp-100 bg-padp-50/60 px-2.5 py-2 text-sm text-padp-900">
                                <span className="font-semibold">Extension Advice: </span>
                                {q.response_notes}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge value={q.source} />
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge value={q.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openRespondModal(q)}
                              className={
                                q.status === 'OPEN'
                                  ? 'btn-primary px-3 py-1.5 text-sm'
                                  : 'btn-secondary px-3 py-1.5 text-sm'
                              }
                            >
                              Respond
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: ADVISORIES / INFO CENTRE */}
          {subTab === 'advisories' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {advisories.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No extension advisories available for your operational scope.
                </div>
              ) : (
                advisories.map((adv) => (
                  <article
                    key={adv.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-padp-50 px-2.5 py-0.5 text-sm font-semibold text-padp-800 ring-1 ring-inset ring-padp-600/20">
                          {adv.topic}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-medium text-slate-700">
                            <MapPin className="h-3 w-3 text-slate-500" />
                            {adv.zone_name || 'State-wide'}
                          </span>
                          <StatusBadge value={adv.status} />
                        </div>
                      </div>

                      <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">
                        {adv.title}
                      </h3>

                      {adv.crop_focus && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-padp-700">
                          <Sprout className="h-3.5 w-3.5" />
                          Crop Focus: {adv.crop_focus}
                        </p>
                      )}

                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                        {adv.body}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E5DF] pt-3 text-sm text-slate-500">
                      <div>
                        <span className="font-semibold text-slate-700">
                          {adv.published_by_name || 'PADP Technical Desk'}
                        </span>
                        {adv.published_by_title && (
                          <span className="text-slate-400"> • {adv.published_by_title}</span>
                        )}
                      </div>
                      <span>Published {formatDate(adv.published_at || adv.created_at)}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
          {subTab === 'ai' && (
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm lg:col-span-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                      VEA Research Workspace
                    </p>
                    <div
                      className="inline-flex rounded-lg border border-stone-300 bg-stone-50 p-0.5"
                      role="group"
                      aria-label="VEA Research AI language"
                    >
                      {['en', 'ha'].map((langOption) => (
                        <button
                          key={langOption}
                          type="button"
                          onClick={() => setVeaLang(langOption)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                            veaLang === langOption
                              ? 'bg-emerald-800 text-white'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          {langOption === 'en' ? 'English' : 'Hausa'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    Ask PADP AI for field guidance
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Get updated agronomic and pest-control guidance in English or Hausa. Select a
                    quick topic below to launch a VEA research session immediately.
                  </p>
                  <div className="mt-4 space-y-2">
                    {VEA_QUICK_PROMPTS.map((tip) => (
                      <button
                        key={tip}
                        type="button"
                        onClick={() => launchVeaPrompt(tip)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-700/25"
                      >
                        <span>{tip}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-700" />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiOpen(true)}
                    className="btn-primary mt-4 w-full"
                  >
                    <Bot className="h-4 w-4" /> Open VEA Research AI
                  </button>
                </div>

                <div className="rounded-2xl border border-[#E7E5DF] bg-white shadow-sm lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Escalated Farmer AI Cases
                      </h3>
                      <p className="text-sm text-slate-500">
                        {pendingAiCasesCount} pending • {aiCases.length} total cases logged for
                        Block VEA review.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={loadAiCases}
                      className="btn-secondary min-h-[40px] px-3 py-2 text-sm"
                    >
                      Refresh
                    </button>
                  </div>
                  {aiError && (
                    <div className="mx-4 mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                      {aiError}
                    </div>
                  )}
                  {aiLoading ? (
                    <div className="p-8 text-sm text-slate-500">Loading AI cases...</div>
                  ) : aiCases.length === 0 ? (
                    <div className="p-8 text-sm text-slate-500">No escalated AI cases yet.</div>
                  ) : (
                    <div className="space-y-3 p-4 pt-0">
                      {aiCases.map((c) => {
                        const isExpanded = Boolean(expandedCaseIds[c.id]);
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

                        return (
                          <div key={c.id} className="rounded-xl border border-stone-200 bg-white p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-mono text-sm font-bold text-slate-900">
                                    {c.case_ref}
                                  </p>
                                  <StatusBadge value={c.status} />
                                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                                    {c.preferred_language === 'ha' ? 'Hausa' : 'English'}
                                  </span>
                                  {!c.zone_id && (
                                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                      Zone Unassigned
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-sm text-slate-600">
                                  {c.farmer_name || 'Public Farmer'}
                                  {c.farmer_phone ? ` • ${c.farmer_phone}` : ''}
                                  {c.zone_name ? ` • ${c.zone_name}` : ''}
                                  {c.block_name ? ` / ${c.block_name}` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <p className="text-xs text-slate-500">{formatDate(c.created_at)}</p>
                                <button
                                  type="button"
                                  onClick={() => toggleCaseExpanded(c)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-stone-100"
                                >
                                  {isExpanded ? 'Hide Details' : 'Inspect & Review'}
                                  {isExpanded ? (
                                    <ChevronUp className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <p className="mt-3 text-sm text-slate-800">
                              <span className="font-semibold">Question:</span> {c.question}
                            </p>
                            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                              <span className="font-semibold">AI summary:</span>{' '}
                              {c.ai_response_summary}
                            </p>

                            {diag.likely_issue && (
                              <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-sm text-slate-700">
                                <p>
                                  <span className="font-semibold text-slate-900">Likely issue:</span>{' '}
                                  {diag.likely_issue}{' '}
                                  <span className="ml-1 inline-flex rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-stone-300">
                                    {diag.confidence || 'Low'} confidence
                                  </span>
                                </p>
                                {diag.confidence_note && (
                                  <p className="mt-1 text-xs text-slate-600">
                                    {diag.confidence_note}
                                  </p>
                                )}
                              </div>
                            )}

                            {c.review_notes && !isExpanded && (
                              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-sm text-emerald-950">
                                <span className="font-semibold">VEA Review Notes: </span>
                                {c.review_notes}
                                {c.assigned_officer_name && (
                                  <span className="ml-2 text-xs text-emerald-800">
                                    — {c.assigned_officer_name}
                                  </span>
                                )}
                              </div>
                            )}

                            {isExpanded && (
                              <div className="mt-3 space-y-3 rounded-xl bg-stone-50 p-3.5">
                                {(nonChemical.length > 0 ||
                                  immediateActions.length > 0 ||
                                  activeIngredients.length > 0 ||
                                  safeUseNotes.length > 0) && (
                                  <div className="grid gap-3 md:grid-cols-2">
                                    <div className="rounded-lg border border-stone-200 bg-white p-3">
                                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                                        Immediate Field Actions
                                      </p>
                                      {immediateActions.length > 0 ? (
                                        <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                                          {immediateActions.map((step, idx) => (
                                            <li key={idx}>• {step}</li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <p className="mt-1 text-xs text-slate-500">
                                          None recorded.
                                        </p>
                                      )}

                                      {nonChemical.length > 0 && (
                                        <div className="mt-3 rounded-lg bg-emerald-50/70 p-2.5">
                                          <p className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                                            Non-Chemical / IPM First
                                          </p>
                                          <ul className="mt-1 space-y-1 text-sm text-slate-700">
                                            {nonChemical.map((step, idx) => (
                                              <li key={idx}>• {step}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>

                                    <div className="rounded-lg border border-stone-200 bg-white p-3">
                                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                                        Pesticide &amp; Input Guidance
                                      </p>
                                      <p className="mt-1.5 text-xs font-semibold text-slate-600">
                                        Active Ingredients / Types:
                                      </p>
                                      {activeIngredients.length > 0 ? (
                                        <ul className="mt-1 space-y-1 text-sm text-slate-700">
                                          {activeIngredients.map((item, idx) => (
                                            <li key={idx}>• {item}</li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <p className="mt-1 text-xs text-slate-500">
                                          None recorded.
                                        </p>
                                      )}

                                      <p className="mt-2.5 text-xs font-semibold text-slate-600">
                                        PPE &amp; Safe-Use Notes:
                                      </p>
                                      {safeUseNotes.length > 0 ? (
                                        <ul className="mt-1 space-y-1 text-sm text-slate-700">
                                          {safeUseNotes.map((note, idx) => (
                                            <li key={idx}>• {note}</li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <p className="mt-1 text-xs text-slate-500">
                                          None recorded.
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {diag.when_to_escalate && (
                                  <p className="text-xs text-slate-600">
                                    <span className="font-semibold text-slate-800">
                                      Escalation guidance:
                                    </span>{' '}
                                    {diag.when_to_escalate}
                                  </p>
                                )}

                                <div className="rounded-lg border border-stone-200 bg-white p-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label
                                      htmlFor={`case-notes-${c.id}`}
                                      className="text-xs font-bold uppercase tracking-wide text-slate-700"
                                    >
                                      VEA Field Verification &amp; Review Notes
                                    </label>
                                    {c.assigned_officer_name && (
                                      <span className="text-xs text-slate-500">
                                        Assigned: {c.assigned_officer_name}
                                      </span>
                                    )}
                                  </div>
                                  <textarea
                                    id={`case-notes-${c.id}`}
                                    rows={3}
                                    value={notesValue}
                                    onChange={(e) =>
                                      setCaseNotesDraft((prev) => ({
                                        ...prev,
                                        [c.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Record field confirmation findings, farm visit date, or advice shared with the farmer..."
                                    className="input-field mt-2 min-h-[76px] py-2 text-sm"
                                  />
                                  <div className="mt-2.5 flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={Boolean(aiActionId)}
                                      onClick={() => updateAiCase(c.id, undefined, notesValue)}
                                      className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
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
                                        className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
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
                                        className="btn-primary min-h-[36px] px-3 py-1.5 text-xs"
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

                            {!isExpanded && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {c.status !== 'IN_REVIEW' && c.status !== 'RESOLVED' && (
                                  <button
                                    type="button"
                                    disabled={Boolean(aiActionId)}
                                    onClick={() => updateAiCase(c.id, 'IN_REVIEW', notesValue)}
                                    className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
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
                                    className="btn-primary min-h-[36px] px-3 py-1.5 text-xs"
                                  >
                                    {aiActionId === c.id + 'RESOLVED'
                                      ? 'Updating...'
                                      : 'Mark Resolved'}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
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
                    {f.full_name} ({f.farmer_code}) — {f.zone_name}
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

          <div className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] p-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={visitForm.follow_up_required}
                onChange={(e) =>
                  setVisitForm((f) => ({ ...f, follow_up_required: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-padp-700 focus:ring-padp-600"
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

          <div className="flex justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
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

          <div className="flex justify-end gap-2.5 pt-4">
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
                    {z.name}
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

          <div className="flex justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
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

            <div className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] p-3.5 text-sm text-slate-700">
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

          <div className="flex justify-end gap-2.5 pt-4">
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
                    {z.name}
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

          <div className="flex justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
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
