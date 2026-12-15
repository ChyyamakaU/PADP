import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';

const UI_TEXT = {
  en: {
    title: 'Ask PADP AI',
    subtitle: 'Farmer support, crop advice, and photo diagnosis',
    greeting: 'Sannu. I am PADP AI. Ask a farming question or upload a crop photo for guidance.',
    placeholder: 'Ask about pests, crops, soil, or extension support...',
    send: 'Send',
    upload: 'Upload Crop Photo',
    remove: 'Remove photo',
    thinking: 'PADP AI is checking...',
    escalate: 'Log for Block VEA Review',
    submitEscalate: 'Submit to Block VEA',
    submittingEscalate: 'Submitting...',
    cancel: 'Cancel',
    escalated: 'Logged for Block VEA review',
    escalateNote: 'Share this case with your Block VEA for field confirmation.',
    zoneLabel: 'Agricultural Zone (optional)',
    zonePlaceholder: 'Select your zone',
    blockLabel: 'LGA / Block (optional)',
    blockPlaceholder: 'Select your LGA / Block',
    farmerNameLabel: 'Farmer Name (optional)',
    farmerNamePlaceholder: 'Your name',
    farmerPhoneLabel: 'Callback Phone (optional)',
    farmerPhonePlaceholder: 'e.g. 0803...',
    ndpaNotice: 'Shared only with your PADP Zone/Block extension officer for follow-up.',
    caseRefLabel: 'Case Reference',
    noReply: 'No response received.',
    error: 'PADP AI could not respond right now. Please try again.',
    escalateError: 'Could not log case for Block VEA review.',
    imageError: 'Could not process image.',
    photoReady: 'Photo ready for diagnosis',
    langLabel: 'Language',
    closeAria: 'Close',
    dismissErrorAria: 'Dismiss error',
    confidenceLabels: { High: 'High', Medium: 'Medium', Low: 'Low' },
  },
  ha: {
    title: 'Tambayi PADP AI',
    subtitle: 'Tallafin manoma, shawarwarin noma, da duba hoton amfanin gona',
    greeting: 'Sannu. Ni PADP AI ne. Yi tambaya game da noma ko loda hoton amfanin gona don samun shawara.',
    placeholder: 'Yi tambaya game da kwari, amfanin gona, kasa, ko tallafin extension...',
    send: 'Aika',
    upload: 'Loda Hoton Amfanin Gona',
    remove: 'Cire hoto',
    thinking: 'PADP AI na duba...',
    escalate: 'Aika wa VEA na Block domin dubawa',
    submitEscalate: 'Tura wa Block VEA',
    submittingEscalate: 'Ana turawa...',
    cancel: 'Soke',
    escalated: 'An tura wa Block VEA domin dubawa',
    escalateNote: 'Aika wannan case ga VEA na Block don tabbatarwa a gona.',
    zoneLabel: 'Yankin Noma / Zone (ba dole ba)',
    zonePlaceholder: 'Zabi Zone dinka',
    blockLabel: 'Karamar Hukuma / Block (ba dole ba)',
    blockPlaceholder: 'Zabi LGA / Block dinka',
    farmerNameLabel: 'Sunan Manomi (ba dole ba)',
    farmerNamePlaceholder: 'Sunanka',
    farmerPhoneLabel: 'Lambar Wayar Bincike (ba dole ba)',
    farmerPhonePlaceholder: 'misali 0803...',
    ndpaNotice: 'Ana raba wannan ne kadai ga jami’in PADP na Zone/Block dinka domin bibiya.',
    caseRefLabel: 'Lambar Case',
    noReply: 'Ba a samu amsa ba.',
    error: 'PADP AI bai iya amsawa yanzu ba. Sake gwadawa.',
    escalateError: 'Ba a iya tura wannan case ga Block VEA ba.',
    imageError: 'Ba a iya sarrafa hoton ba.',
    photoReady: 'Hoto ya shirya don dubawa',
    langLabel: 'Harshe',
    closeAria: 'Rufe',
    dismissErrorAria: 'Rufe sanarwar kuskure',
    confidenceLabels: { High: 'Babba', Medium: 'Matsakaici', Low: 'Karami' },
  },
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });
}

async function compressImage(file, maxDim = 1280, quality = 0.82) {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load image'));
    image.src = dataUrl;
  });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  // Convert PNG/JPEG/WEBP canvas output to JPEG so quality compression reliably shrinks file size below 5 MB.
  const outMime = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  let out = canvas.toDataURL(outMime, quality);
  let approxBytes = Math.ceil(((out.length - out.indexOf(',') - 1) * 3) / 4);

  if (approxBytes > 5 * 1024 * 1024) {
    out = canvas.toDataURL('image/jpeg', 0.6);
    approxBytes = Math.ceil(((out.length - out.indexOf(',') - 1) * 3) / 4);
  }
  if (approxBytes > 5 * 1024 * 1024) {
    out = canvas.toDataURL('image/jpeg', 0.45);
  }
  return out;
}

function buildSafeEscalationQuestion(questionText) {
  const cleaned = String(questionText || '').trim();
  if (cleaned.length >= 10) return cleaned;
  if (cleaned.length >= 3) {
    return `${cleaned} — Crop photo diagnosis request for Block VEA field verification`;
  }
  return 'Crop photo diagnosis request for Block VEA field verification';
}

function DiagnosisCard({
  diagnosis,
  lang,
  mode,
  zones,
  onSubmitEscalate,
  escalating,
  escalatedCaseRef,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [zoneId, setZoneId] = useState('');
  const [blockId, setBlockId] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [farmerPhone, setFarmerPhone] = useState('');
  const [formError, setFormError] = useState('');

  if (!diagnosis) return null;
  const t = UI_TEXT[lang] || UI_TEXT.en;
  const confClass =
    diagnosis.confidence === 'High'
      ? 'bg-emerald-100 text-emerald-900'
      : diagnosis.confidence === 'Medium'
        ? 'bg-stone-200 text-slate-800'
        : 'bg-rose-50 text-rose-800';

  const nonChemicalFirst =
    Array.isArray(diagnosis.non_chemical_first) && diagnosis.non_chemical_first.length > 0
      ? diagnosis.non_chemical_first
      : diagnosis.pesticide_input_guidance?.non_chemical_first || [];

  const activeIngredients = diagnosis.pesticide_input_guidance?.recommended_active_ingredients || [];
  const safeUseNotes = diagnosis.pesticide_input_guidance?.safe_use_notes || [];
  const immediateActions = diagnosis.immediate_actions || [];

  const selectedZone = zones.find((z) => String(z.id) === String(zoneId));
  const availableBlocks = selectedZone?.blocks || [];

  const handleZoneChange = (nextZoneId) => {
    setZoneId(nextZoneId);
    setBlockId('');
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await onSubmitEscalate({
        zone_id: zoneId ? Number(zoneId) : null,
        block_id: blockId ? Number(blockId) : null,
        farmer_name: farmerName.trim() || null,
        farmer_phone: farmerPhone.trim() || null,
      });
      setFormOpen(false);
    } catch (err) {
      setFormError(err?.message || t.escalateError);
    }
  };

  return (
    <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-bold text-slate-900">
          {lang === 'ha' ? 'Sakamakon duba amfanin gona' : 'Crop diagnosis'}
        </p>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${confClass}`}>
          {t.confidenceLabels?.[diagnosis.confidence || 'Low'] || diagnosis.confidence || 'Low'}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-800">
        <span className="font-semibold">
          {lang === 'ha' ? 'Matsalar da ake zargi:' : 'Possible pest/disease:'}
        </span>{' '}
        {diagnosis.likely_issue}
      </p>
      {diagnosis.confidence_note && (
        <p className="mt-1 text-xs text-slate-600">{diagnosis.confidence_note}</p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
            {lang === 'ha' ? 'Abin yi yanzu' : 'Immediate field actions'}
          </p>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {immediateActions.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>

          {nonChemicalFirst.length > 0 && (
            <div className="mt-3 rounded-lg bg-emerald-50/70 p-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                {lang === 'ha' ? 'Hanyoyin da ba sinadari ba (IPM)' : 'Non-chemical / IPM options first'}
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                {nonChemicalFirst.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
            {lang === 'ha' ? 'Jagorar magani / taki' : 'Pesticide & input guidance'}
          </p>
          <p className="mt-2 text-xs font-semibold text-slate-600">
            {lang === 'ha'
              ? 'Abubuwan da ke aiki (ba sunan kasuwa ba):'
              : 'Active ingredients/types (no brands/prices):'}
          </p>
          <ul className="mt-1 space-y-1 text-sm text-slate-700">
            {activeIngredients.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>
          <p className="mt-2.5 text-xs font-semibold text-slate-600">
            {lang === 'ha' ? 'Kariyar lafiya (PPE):' : 'PPE / safety:'}
          </p>
          <ul className="mt-1 space-y-1 text-sm text-slate-700">
            {safeUseNotes.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>
        </div>
      </div>

      {diagnosis.when_to_escalate && (
        <p className="mt-3 text-xs text-slate-600">
          <span className="font-semibold">
            {lang === 'ha' ? 'Lokacin tuntubar VEA:' : 'When to escalate:'}
          </span>{' '}
          {diagnosis.when_to_escalate}
        </p>
      )}

      <div className="mt-3">
        {escalatedCaseRef ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="font-semibold">{t.escalated}</span>
            <span className="rounded-md bg-white px-2 py-0.5 font-mono font-bold text-emerald-900">
              {t.caseRefLabel}: {escalatedCaseRef}
            </span>
          </div>
        ) : !formOpen ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              disabled={escalating}
              className="btn-primary min-h-[40px] px-4 py-2 text-sm disabled:opacity-60"
            >
              {t.escalate}
            </button>
            <span className="text-xs text-slate-500">{t.escalateNote}</span>
          </div>
        ) : (
          <form
            onSubmit={handleConfirm}
            className="mt-2 space-y-3 rounded-xl border border-stone-200 bg-white p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                {t.escalate}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setFormError('');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                {t.cancel}
              </button>
            </div>

            {formError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {formError}
              </p>
            )}

            {mode !== 'vea' && zones.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.zoneLabel}
                  </label>
                  <select
                    value={zoneId}
                    onChange={(e) => handleZoneChange(e.target.value)}
                    className="input-field mt-1 min-h-[40px] px-3 py-1.5 text-sm"
                  >
                    <option value="">{t.zonePlaceholder}</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.blockLabel}
                  </label>
                  <select
                    value={blockId}
                    onChange={(e) => setBlockId(e.target.value)}
                    disabled={!zoneId || availableBlocks.length === 0}
                    className="input-field mt-1 min-h-[40px] px-3 py-1.5 text-sm"
                  >
                    <option value="">{t.blockPlaceholder}</option>
                    {availableBlocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                        {b.lga && b.lga !== b.name ? ` (${b.lga})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.farmerNameLabel}
                </label>
                <input
                  type="text"
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  placeholder={t.farmerNamePlaceholder}
                  maxLength={150}
                  className="input-field mt-1 min-h-[40px] px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.farmerPhoneLabel}
                </label>
                <input
                  type="tel"
                  value={farmerPhone}
                  onChange={(e) => setFarmerPhone(e.target.value)}
                  placeholder={t.farmerPhonePlaceholder}
                  maxLength={30}
                  className="input-field mt-1 min-h-[40px] px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-slate-700">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-800" />
              <span>{t.ndpaNotice}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={escalating}
                className="btn-primary min-h-[40px] px-4 py-2 text-sm disabled:opacity-60"
              >
                {escalating ? t.submittingEscalate : t.submitEscalate}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setFormError('');
                }}
                className="btn-secondary min-h-[40px] px-4 py-2 text-sm"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AskPadpAiDrawer({
  open,
  onClose,
  initialLanguage = 'en',
  mode = 'farmer',
  zones: providedZones = [],
  pendingPrompt = null,
  onPromptConsumed,
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const [languagePinned, setLanguagePinned] = useState(initialLanguage === 'ha');
  const [publicZones, setPublicZones] = useState(providedZones);
  const [input, setInput] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [escalatingId, setEscalatingId] = useState('');
  const [escalatedRefs, setEscalatedRefs] = useState({});
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const consumedPromptIdRef = useRef(null);
  const t = UI_TEXT[language] || UI_TEXT.en;

  const activeZones = providedZones.length > 0 ? providedZones : publicZones;

  useEffect(() => {
    setLanguage(initialLanguage);
    setLanguagePinned(initialLanguage === 'ha');
  }, [initialLanguage]);

  useEffect(() => {
    if (open) {
      setLanguage(initialLanguage);
      setLanguagePinned(initialLanguage === 'ha');
    }
  }, [open, initialLanguage]);

  useEffect(() => {
    if (!open || mode === 'vea' || providedZones.length > 0 || publicZones.length > 0) return;
    let active = true;
    api
      .get('/public/overview')
      .then((data) => {
        if (active && Array.isArray(data?.zones)) {
          setPublicZones(data.zones);
        }
      })
      .catch(() => {
        // Optional dropdown data; escalation still works without zones
      });
    return () => {
      active = false;
    };
  }, [open, mode, providedZones.length, publicZones.length]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const history = useMemo(() => {
    const turns = messages
      .filter(
        (m) =>
          !m.isWelcome &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0,
      )
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));
    while (turns.length > 0 && turns[0].role === 'assistant') {
      turns.shift();
    }
    return turns;
  }, [messages]);

  const handleToggleLanguage = (nextLang) => {
    setLanguage(nextLang);
    setLanguagePinned(true);
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(
        language === 'ha'
          ? 'Da fatan za a zabi hoton JPEG, PNG ko WEBP.'
          : 'Please select a JPEG, PNG, or WEBP image.',
      );
      return;
    }
    setError('');
    try {
      const compressed = await compressImage(file);
      setImageDataUrl(compressed);
      setImageName(file.name);
    } catch (e) {
      setError(e.message || t.imageError);
    }
  };

  const sendMessage = useCallback(
    async ({ textOverride = null, langOverride = null, pinnedOverride = null } = {}) => {
      const message = String(textOverride !== null ? textOverride : input).trim();
      const imageToSend = textOverride !== null ? '' : imageDataUrl;
      if ((!message && !imageToSend) || loading) return;

      const currentLang = langOverride || language;
      const isPinned = pinnedOverride !== null ? pinnedOverride : languagePinned;

      setError('');
      const userMsg = {
        id: crypto.randomUUID(),
        role: 'user',
        content:
          message ||
          (currentLang === 'ha' ? '[An loda hoton amfanin gona]' : '[Crop photo uploaded]'),
        image: imageToSend || null,
      };
      setMessages((prev) => [...prev, userMsg]);
      if (textOverride === null) {
        setInput('');
        setImageDataUrl('');
        setImageName('');
      }
      setLoading(true);
      try {
        const res = await api.post('/ai/assist', {
          message,
          image: imageToSend || null,
          mode,
          language: isPinned ? currentLang : 'auto',
          history,
        });
        const detectedLang = res?.language === 'ha' || res?.language === 'en' ? res.language : currentLang;
        const replyText = String(res?.reply || res?.answer || res?.message || '').trim();
        const resolvedDiagnosisId = res?.diagnosis_id || res?.diagnosis_case_id || null;
        const assistantMsg = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: replyText || t.noReply,
          diagnosis: res?.diagnosis || null,
          meta: {
            case_ref: res?.case_ref || null,
            diagnosis_case_id: resolvedDiagnosisId,
            language: detectedLang,
          },
          question: message,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        if (res?.language === 'ha' || res?.language === 'en') {
          setLanguage(res.language);
        }
      } catch (e) {
        setError(e?.message || e?.data?.error || t.error);
      } finally {
        setLoading(false);
      }
    },
    [input, imageDataUrl, loading, language, languagePinned, mode, history, t.noReply, t.error],
  );

  useEffect(() => {
    if (!open || !pendingPrompt?.text || !pendingPrompt?.id) return;
    if (consumedPromptIdRef.current === pendingPrompt.id) return;
    consumedPromptIdRef.current = pendingPrompt.id;
    const promptLang = pendingPrompt.language || initialLanguage;
    setLanguage(promptLang);
    setLanguagePinned(promptLang === 'ha');
    sendMessage({
      textOverride: pendingPrompt.text,
      langOverride: promptLang,
      pinnedOverride: promptLang === 'ha',
    });
    if (onPromptConsumed) {
      onPromptConsumed();
    }
  }, [open, pendingPrompt, initialLanguage, sendMessage, onPromptConsumed]);

  const escalate = async (msg, details = {}) => {
    setEscalatingId(msg.id);
    setError('');
    try {
      const safeQuestion = buildSafeEscalationQuestion(msg.question);
      const res = await api.post('/ai/escalate', {
        question: safeQuestion,
        ai_reply: msg.content,
        diagnosis: msg.diagnosis || null,
        diagnosis_id: msg.meta?.diagnosis_case_id || null,
        diagnosis_case_id: msg.meta?.diagnosis_case_id || null,
        zone_id: details.zone_id || null,
        block_id: details.block_id || null,
        farmer_name: details.farmer_name || null,
        farmer_phone: details.farmer_phone || null,
        language: msg.meta?.language || language,
        source: mode === 'vea' ? 'STAFF_AI' : 'PUBLIC_AI',
      });
      const caseRef = res?.case?.case_ref || 'LOGGED';
      setEscalatedRefs((prev) => ({ ...prev, [msg.id]: caseRef }));
    } catch (e) {
      setError(e.message || t.escalateError);
      throw e;
    } finally {
      setEscalatingId('');
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-2xl flex-col border-l border-stone-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-stone-100 px-4 py-4 sm:px-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {mode === 'vea' ? 'VEA Research AI' : t.title}
                </h2>
                <p className="text-sm text-slate-600">
                  {mode === 'vea'
                    ? language === 'ha'
                      ? 'Bincike da shawarwarin aikin gona ga VEA'
                      : 'Agronomic research workspace for VEAs'
                    : t.subtitle}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
              {['en', 'ha'].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => handleToggleLanguage(l)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                    language === l
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-700 hover:bg-stone-50'
                  }`}
                >
                  {l === 'en' ? 'English' : 'Hausa'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 hover:bg-stone-100 hover:text-slate-800"
              aria-label={t.closeAria}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 text-sm text-slate-700">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
              <p>{t.greeting}</p>
            </div>
          </div>

          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-emerald-800 text-white'
                      : 'border border-stone-200 bg-white text-slate-800'
                  }`}
                >
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Crop upload"
                      className="mb-2 max-h-48 rounded-lg border border-stone-200 object-cover"
                    />
                  )}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  {msg.role === 'assistant' && (
                    <DiagnosisCard
                      diagnosis={msg.diagnosis}
                      lang={language}
                      mode={mode}
                      zones={activeZones}
                      onSubmitEscalate={(details) => escalate(msg, details)}
                      escalating={escalatingId === msg.id}
                      escalatedCaseRef={escalatedRefs[msg.id] || ''}
                    />
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-800" /> {t.thinking}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-stone-50 px-4 py-3 sm:px-5">
          {error && (
            <div
              role="alert"
              className="mb-2.5 flex items-start justify-between gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                className="shrink-0 rounded-md p-0.5 text-red-600 hover:bg-red-100 hover:text-red-900"
                aria-label={t.dismissErrorAria}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {imageDataUrl && (
            <div className="mb-2 flex items-center gap-3 rounded-lg border border-stone-200 bg-white p-2">
              <img
                src={imageDataUrl}
                alt="Selected crop"
                className="h-14 w-14 rounded-md object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">
                  {imageName || t.photoReady}
                </p>
                <p className="text-xs text-slate-500">{t.photoReady}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImageDataUrl('');
                  setImageName('');
                }}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                {t.remove}
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-50"
              aria-label={t.upload}
              title={t.upload}
            >
              <Camera className="h-5 w-5" />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={2}
              placeholder={t.placeholder}
              className="input-field min-h-[44px] resize-none py-2"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={loading || (!input.trim() && !imageDataUrl)}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> <span className="hidden sm:inline">{t.send}</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {language === 'ha'
              ? 'Ba a sayar da kaya ko bayar da farashi/voucher. Don gaggawa tuntubi VEA na yankinku.'
              : 'No input sales, prices, or vouchers. For urgent field issues, contact your local VEA.'}
          </p>
        </div>
      </aside>
    </div>
  );
}
