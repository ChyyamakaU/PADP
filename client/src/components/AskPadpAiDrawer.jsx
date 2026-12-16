import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Headphones,
  Loader2,
  Mic,
  Minus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useOptionalLanguage } from '../context/LanguageContext.jsx';

const UI_TEXT = {
  en: {
    name: 'Ama from PADP',
    subtitle: 'Your extension assistant',
    veaSubtitle: 'Your VEA research assistant',
    greeting: "Hi, I'm Ama from PADP. How can I help you today?",
    placeholder: 'Write your message...',
    resetAria: 'Reset conversation',
    closeAria: 'Minimize assistant',
    dismissErrorAria: 'Dismiss error',
    pills: {
      research: 'Research',
      customer_care: 'Customer Care',
      photo_diagnosis: 'Photo Diagnosis',
    },
    listen: 'Listen',
    loadingAudio: 'Loading audio...',
    stop: 'Stop',
    cameraAria: 'Upload crop photo',
    micAria: 'Dictate message with voice',
    micStopAria: 'Stop voice dictation',
    listeningStatus: 'Listening... speak now',
    recordingClipStatus: 'Recording voice note (max 15s)... tap mic to stop',
    voiceNoteReady: 'Voice note ready — tap Send',
    voiceNoteSentFallback: '[Voice note sent]',
    removeVoiceNote: 'Remove',
    micUnsupported: 'Voice dictation is not supported in this browser. Please type your message instead.',
    micDenied: 'Microphone permission was not granted. Please allow access or type your message.',
    sendAria: 'Send message',
    removePhoto: 'Remove',
    photoReady: 'Crop photo ready',
    thinking: 'Ama is checking...',
    talkToAgent: '↗ Talk to an agent',
    enterToSend: 'Enter to send',
    footerLeft: 'Virtual assistant · Non-commercial advice',
    footerRight: "Please don't share payment details.",
    agentCardTitle: 'Talk to a PADP Block Extension Agent (VEA)',
    agentCardSubtitle:
      'Share your question or field issue and your local PADP extension officer will follow up.',
    issueLabel: 'Your question or field issue *',
    issuePlaceholder: 'Describe what is happening on your farm or what help you need...',
    issueRequired: 'Please enter a brief description of your question or field issue.',
    submitEscalate: 'Submit to Block VEA',
    submittingEscalate: 'Submitting...',
    cancel: 'Cancel',
    escalated: 'Logged for Block VEA review',
    caseRefLabel: 'Case Reference',
    zoneLabel: 'Agricultural Zone (optional)',
    zonePlaceholder: 'Select your zone',
    blockLabel: 'LGA / Block (optional)',
    blockPlaceholder: 'Select your LGA / Block',
    farmerNameLabel: 'Farmer Name (optional)',
    farmerNamePlaceholder: 'Your name',
    farmerPhoneLabel: 'Callback Phone (optional)',
    farmerPhonePlaceholder: 'e.g. 0803...',
    ndpaNotice: 'Shared only with your PADP Zone/Block extension officer for follow-up.',
    diagnosisTitle: 'Crop diagnosis',
    likelyIssueLabel: 'Possible pest/disease:',
    immediateActionsLabel: 'Immediate field actions',
    nonChemicalLabel: 'Non-chemical / IPM options first',
    pesticideLabel: 'Pesticide & input guidance',
    activeIngredientsLabel: 'Active ingredients/types (no brands/prices):',
    ppeLabel: 'PPE / safety:',
    whenToEscalateLabel: 'When to escalate:',
    noReply: 'No response received.',
    error: 'Ama could not respond right now. Please try again.',
    wakeUpError: 'Ama is taking a moment to wake up. Please tap Send again.',
    escalateError: 'Could not log case for Block VEA review.',
    imageError: 'Could not process image.',
    invalidImageError: 'Please select a JPEG, PNG, or WEBP image.',
    photoUploadedFallback: '[Crop photo uploaded]',
    confidenceLabels: { High: 'High', Medium: 'Medium', Low: 'Low' },
  },
  ha: {
    name: 'Ama daga PADP',
    subtitle: 'Mataimakiyar aikin gona',
    veaSubtitle: 'Mataimakiyar binciken VEA',
    greeting: 'Sannu, ni ce Ama daga PADP. Ta yaya zan taimaka maka yau?',
    placeholder: 'Rubuta sakonka...',
    resetAria: 'Sake fara tattaunawa',
    closeAria: 'Rufe mataimakiya',
    dismissErrorAria: 'Rufe sanarwar kuskure',
    pills: {
      research: 'Bincike',
      customer_care: 'Taimako',
      photo_diagnosis: 'Hoton Amfani',
    },
    listen: 'Saurara',
    loadingAudio: 'Ana shirya murya...',
    stop: 'Tsayar',
    cameraAria: 'Loda hoton amfanin gona',
    micAria: 'Yi magana da murya',
    micStopAria: 'Tsayar da rikodin murya',
    listeningStatus: 'Ana sauraro... yi magana yanzu',
    recordingClipStatus: 'Ana rikodin murya (iya dakika 15)... danna makirufo don tsayarwa',
    voiceNoteReady: 'Sakon murya ya shirya — danna Aika',
    voiceNoteSentFallback: '[An aika sakon murya]',
    removeVoiceNote: 'Cire',
    micUnsupported: 'Wannan browser ba ta goyon bayan magana da murya ba. Da fatan za a rubuta sakonka.',
    micDenied: 'Ba a ba da izinin makirufo ba. Da fatan za a ba da izini ko a rubuta sakonka.',
    sendAria: 'Aika sako',
    removePhoto: 'Cire',
    photoReady: 'Hoto ya shirya',
    thinking: 'Ama na duba...',
    talkToAgent: "↗ Yi magana da jami'i",
    enterToSend: 'Danna Enter',
    footerLeft: 'Mataimakiyar AI · Shawarar noma kyauta',
    footerRight: 'Kada ka raba bayanan kudi.',
    agentCardTitle: "Yi magana da Jami'in VEA na PADP",
    agentCardSubtitle:
      "Mika tambayarka ko matsalar gonarka domin jami'in tallafin noma na yankinka ya bibiya.",
    issueLabel: 'Tambayarka ko matsalar gona *',
    issuePlaceholder: 'Bayyana abin da ke faruwa a gonarka ko taimakon da kake bukata...',
    issueRequired: 'Da fatan za a rubuta takaitaccen bayanin tambayarka ko matsalar gona.',
    submitEscalate: 'Tura wa Block VEA',
    submittingEscalate: 'Ana turawa...',
    cancel: 'Soke',
    escalated: 'An tura wa Block VEA domin dubawa',
    caseRefLabel: 'Lambar Case',
    zoneLabel: 'Yankin Noma / Zone (ba dole ba)',
    zonePlaceholder: 'Zabi Zone dinka',
    blockLabel: 'Karamar Hukuma / Block (ba dole ba)',
    blockPlaceholder: 'Zabi LGA / Block dinka',
    farmerNameLabel: 'Sunan Manomi (ba dole ba)',
    farmerNamePlaceholder: 'Sunanka',
    farmerPhoneLabel: 'Lambar Wayar Bincike (ba dole ba)',
    farmerPhonePlaceholder: 'misali 0803...',
    ndpaNotice: "Ana raba wannan ne kadai ga jami'in PADP na Zone/Block dinka domin bibiya.",
    diagnosisTitle: 'Sakamakon duba amfanin gona',
    likelyIssueLabel: 'Matsalar da ake zargi:',
    immediateActionsLabel: 'Abin yi yanzu',
    nonChemicalLabel: 'Hanyoyin da ba sinadari ba (IPM)',
    pesticideLabel: 'Jagorar magani / taki',
    activeIngredientsLabel: 'Abubuwan da ke aiki (ba sunan kasuwa ba):',
    ppeLabel: 'Kariyar lafiya (PPE):',
    whenToEscalateLabel: 'Lokacin tuntubar VEA:',
    noReply: 'Ba a samu amsa ba.',
    error: 'Ama ba ta iya amsawa yanzu ba. Sake gwadawa.',
    wakeUpError: 'Ama tana dan daukar lokaci kafin ta amsa. Don Allah a sake danna aika.',
    escalateError: 'Ba a iya tura wannan case ga Block VEA ba.',
    imageError: 'Ba a iya sarrafa hoton ba.',
    invalidImageError: 'Da fatan za a zabi hoton JPEG, PNG ko WEBP.',
    photoUploadedFallback: '[An loda hoton amfanin gona]',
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

  // Convert PNG/JPEG canvas output to JPEG so quality compression reliably shrinks file size below 5 MB.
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

function pickPreferredVoice(voices, langCode) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const prefs =
    langCode === 'ha'
      ? ['ha-ng', 'ha', 'en-ng', 'en-gb']
      : ['en-ng', 'en-gb', 'en-au', 'en-us', 'en'];
  for (const prefix of prefs) {
    const exact = voices.find((v) => String(v.lang || '').toLowerCase() === prefix);
    if (exact) return exact;
    const partial = voices.find((v) => String(v.lang || '').toLowerCase().startsWith(prefix));
    if (partial) return partial;
  }
  return voices[0] || null;
}

function buildDiagnosisSpeechText(diagnosis, t) {
  if (!diagnosis) return '';
  const parts = [];
  if (diagnosis.likely_issue) {
    parts.push(`${t.likelyIssueLabel} ${diagnosis.likely_issue}.`);
  }
  if (diagnosis.confidence_note) {
    parts.push(diagnosis.confidence_note);
  }
  if (Array.isArray(diagnosis.immediate_actions) && diagnosis.immediate_actions.length > 0) {
    parts.push(`${t.immediateActionsLabel}: ${diagnosis.immediate_actions.join('. ')}.`);
  }
  const nonChem =
    Array.isArray(diagnosis.non_chemical_first) && diagnosis.non_chemical_first.length > 0
      ? diagnosis.non_chemical_first
      : diagnosis.pesticide_input_guidance?.non_chemical_first || [];
  if (nonChem.length > 0) {
    parts.push(`${t.nonChemicalLabel}: ${nonChem.join('. ')}.`);
  }
  const safeNotes = diagnosis.pesticide_input_guidance?.safe_use_notes || [];
  if (safeNotes.length > 0) {
    parts.push(`${t.ppeLabel} ${safeNotes.join('. ')}.`);
  }
  return parts.join(' ');
}

function base64ToBlobUrl(base64, mimeType = 'audio/wav') {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not encode voice note'));
    reader.readAsDataURL(blob);
  });
}

function ListenPill({ speaking, loadingAudio = false, onToggle, t }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={loadingAudio}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-75 ${
        speaking
          ? 'border-emerald-700 bg-emerald-800 text-white'
          : 'border-stone-200 bg-stone-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
      }`}
    >
      {loadingAudio ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" />
      ) : speaking ? (
        <Square className="h-3 w-3 fill-current" />
      ) : (
        <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
      )}
      <span>{loadingAudio ? t.loadingAudio : speaking ? t.stop : t.listen}</span>
    </button>
  );
}

function DiagnosisCard({
  diagnosis,
  lang,
  mode,
  zones,
  onSubmitEscalate,
  escalating,
  escalatedCaseRef,
  isSpeaking,
  isLoadingAudio,
  onToggleSpeak,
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-bold text-slate-900">{t.diagnosisTitle}</p>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${confClass}`}>
            {t.confidenceLabels?.[diagnosis.confidence || 'Low'] || diagnosis.confidence || 'Low'}
          </span>
        </div>
        <ListenPill
          speaking={isSpeaking}
          loadingAudio={isLoadingAudio}
          onToggle={onToggleSpeak}
          t={t}
        />
      </div>

      <p className="mt-2 text-sm text-slate-800">
        <span className="font-semibold">{t.likelyIssueLabel}</span> {diagnosis.likely_issue}
      </p>
      {diagnosis.confidence_note && (
        <p className="mt-1 text-xs text-slate-600">{diagnosis.confidence_note}</p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
            {t.immediateActionsLabel}
          </p>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {immediateActions.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>

          {nonChemicalFirst.length > 0 && (
            <div className="mt-3 rounded-lg bg-emerald-50/70 p-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                {t.nonChemicalLabel}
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
            {t.pesticideLabel}
          </p>
          <p className="mt-2 text-xs font-semibold text-slate-600">{t.activeIngredientsLabel}</p>
          <ul className="mt-1 space-y-1 text-sm text-slate-700">
            {activeIngredients.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>
          <p className="mt-2.5 text-xs font-semibold text-slate-600">{t.ppeLabel}</p>
          <ul className="mt-1 space-y-1 text-sm text-slate-700">
            {safeUseNotes.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>
        </div>
      </div>

      {diagnosis.when_to_escalate && (
        <p className="mt-3 text-xs text-slate-600">
          <span className="font-semibold">{t.whenToEscalateLabel}</span>{' '}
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
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            disabled={escalating}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-60"
          >
            {t.talkToAgent}
          </button>
        ) : (
          <form
            onSubmit={handleConfirm}
            className="mt-2 space-y-3 rounded-xl border border-stone-200 bg-white p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                {t.agentCardTitle}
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
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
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
  const languageCtx = useOptionalLanguage();
  const siteLang = mode === 'vea' ? initialLanguage : languageCtx?.lang || initialLanguage || 'en';

  const [detectedLang, setDetectedLang] = useState(siteLang);
  const [activeTopic, setActiveTopic] = useState(mode === 'vea' ? 'research' : 'general');
  const [publicZones, setPublicZones] = useState(providedZones);
  const [input, setInput] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [audioClipDataUrl, setAudioClipDataUrl] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [voiceNotice, setVoiceNotice] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [justRecordedVoice, setJustRecordedVoice] = useState(false);
  const [speakingId, setSpeakingId] = useState('');
  const [loadingAudioId, setLoadingAudioId] = useState('');

  // Diagnosis card escalation states
  const [escalatingId, setEscalatingId] = useState('');
  const [escalatedRefs, setEscalatedRefs] = useState({});

  // Standalone "Talk to an agent" escalation card inside chat
  const [agentFormOpen, setAgentFormOpen] = useState(false);
  const [agentQuestion, setAgentQuestion] = useState('');
  const [agentZoneId, setAgentZoneId] = useState('');
  const [agentBlockId, setAgentBlockId] = useState('');
  const [agentName, setAgentName] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [agentSubmitting, setAgentSubmitting] = useState(false);
  const [agentError, setAgentError] = useState('');
  const [agentSuccessRef, setAgentSuccessRef] = useState('');

  const listRef = useRef(null);
  const fileRef = useRef(null);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const clipTimerRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const ttsCacheRef = useRef(new Map());
  const ttsRequestSeqRef = useRef(0);
  const consumedPromptIdRef = useRef(null);

  const activeLang = detectedLang === 'ha' ? 'ha' : 'en';
  const t = UI_TEXT[activeLang] || UI_TEXT.en;
  const activeZones = providedZones.length > 0 ? providedZones : publicZones;

  // Sync automatically with site-wide / Staff Portal language whenever it changes
  useEffect(() => {
    setDetectedLang(siteLang === 'ha' ? 'ha' : 'en');
  }, [siteLang]);

  // Cancel any active audio playback or browser speech synthesis cleanly
  const stopSpeaking = useCallback(() => {
    ttsRequestSeqRef.current += 1;
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      } catch {
        // ignore audio stop errors
      }
      audioPlayerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
    setLoadingAudioId('');
    setSpeakingId('');
  }, []);

  // Cancel any active speech recognition or MediaRecorder clip cleanly
  const stopRecording = useCallback(() => {
    if (clipTimerRef.current) {
      clearTimeout(clipTimerRef.current);
      clipTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      } catch {
        // ignore track stop errors
      }
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
    setIsRecordingClip(false);
  }, []);

  const speakWithBrowserFallback = useCallback(
    (id, cleanText, targetLang) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeakingId('');
        return;
      }
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = targetLang === 'ha' ? 'ha-NG' : 'en-NG';
      const voices = window.speechSynthesis.getVoices?.() || [];
      const chosenVoice = pickPreferredVoice(voices, targetLang);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.onend = () => setSpeakingId('');
      utterance.onerror = () => setSpeakingId('');
      setSpeakingId(id);
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingId('');
      }
    },
    [],
  );

  const playBlobUrl = useCallback((id, blobUrl, cleanText, targetLang) => {
    const audio = new Audio(blobUrl);
    audioPlayerRef.current = audio;
    audio.onended = () => {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null;
      }
      setSpeakingId('');
    };
    audio.onerror = () => {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null;
      }
      speakWithBrowserFallback(id, cleanText, targetLang);
    };
    setSpeakingId(id);
    audio.play().catch(() => {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null;
      }
      speakWithBrowserFallback(id, cleanText, targetLang);
    });
  }, [speakWithBrowserFallback]);

  const toggleSpeak = useCallback(
    async (id, text, langOverride) => {
      if (speakingId === id || loadingAudioId === id) {
        stopSpeaking();
        return;
      }
      const cleanText = String(text || '').trim();
      if (!cleanText) return;

      stopSpeaking();
      const targetLang = (langOverride || activeLang) === 'ha' ? 'ha' : 'en';
      const cacheKey = `${targetLang}:${cleanText}`;
      const cachedUrl = ttsCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        playBlobUrl(id, cachedUrl, cleanText, targetLang);
        return;
      }

      const seq = ttsRequestSeqRef.current;
      setLoadingAudioId(id);
      try {
        const res = await api.post(
          '/ai/tts',
          { text: cleanText, language: targetLang },
          undefined,
          { timeoutMs: 25_000 },
        );
        if (ttsRequestSeqRef.current !== seq) return;
        if (!res?.audioBase64) {
          throw new Error('Missing audio data');
        }
        const blobUrl = base64ToBlobUrl(res.audioBase64, res.mimeType || 'audio/wav');
        ttsCacheRef.current.set(cacheKey, blobUrl);
        setLoadingAudioId('');
        playBlobUrl(id, blobUrl, cleanText, targetLang);
      } catch {
        if (ttsRequestSeqRef.current !== seq) return;
        setLoadingAudioId('');
        speakWithBrowserFallback(id, cleanText, targetLang);
      }
    },
    [speakingId, loadingAudioId, stopSpeaking, activeLang, playBlobUrl, speakWithBrowserFallback],
  );

  // Stop voice and TTS when drawer closes or unmounts; revoke cached blob URLs on unmount
  useEffect(() => {
    if (!open) {
      stopSpeaking();
      stopRecording();
    }
  }, [open, stopSpeaking, stopRecording]);

  useEffect(() => {
    const cache = ttsCacheRef.current;
    return () => {
      stopSpeaking();
      stopRecording();
      for (const url of cache.values()) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore revoke errors
        }
      }
      cache.clear();
    };
  }, [stopSpeaking, stopRecording]);

  // Wake a sleeping hosted backend silently on drawer open and keep alive every 4 minutes while open
  useEffect(() => {
    if (!open) return;
    const pingHealth = () => {
      api.get('/health', undefined, { timeoutMs: 12_000 }).catch(() => {
        // Silent background warm-up ping; ignore errors
      });
    };
    pingHealth();
    const keepAliveId = setInterval(pingHealth, 4 * 60 * 1000);
    return () => {
      clearInterval(keepAliveId);
    };
  }, [open]);

  // Fetch public zones on demand for the escalation dropdowns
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

  // Auto-size borderless textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input, open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading, agentFormOpen, agentSuccessRef]);

  const history = useMemo(() => {
    const turns = messages
      .filter(
        (m) =>
          !m.isWelcome &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0,
      )
      .slice(-4)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 1500),
      }));
    while (turns.length > 0 && turns[0].role === 'assistant') {
      turns.shift();
    }
    return turns;
  }, [messages]);

  const handleReset = () => {
    stopSpeaking();
    stopRecording();
    setMessages([]);
    setInput('');
    setImageDataUrl('');
    setImageName('');
    setAudioClipDataUrl('');
    setError('');
    setVoiceNotice('');
    setJustRecordedVoice(false);
    setEscalatedRefs({});
    setAgentFormOpen(false);
    setAgentQuestion('');
    setAgentError('');
    setAgentSuccessRef('');
    setActiveTopic(mode === 'vea' ? 'research' : 'general');
    setDetectedLang(siteLang === 'ha' ? 'ha' : 'en');
  };

  const handleClose = () => {
    stopSpeaking();
    stopRecording();
    onClose();
  };

  const handleSelectPill = (pillKey) => {
    setActiveTopic(pillKey);
    if (pillKey === 'photo_diagnosis') {
      fileRef.current?.click();
    } else {
      textareaRef.current?.focus();
    }
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(t.invalidImageError);
      return;
    }
    setError('');
    try {
      const compressed = await compressImage(file);
      setImageDataUrl(compressed);
      setImageName(file.name);
      setActiveTopic('photo_diagnosis');
      textareaRef.current?.focus();
    } catch (e) {
      setError(e.message || t.imageError);
    }
  };

  const startMediaRecorderFallback = useCallback(async () => {
    if (
      typeof window === 'undefined' ||
      typeof MediaRecorder === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setVoiceNotice(t.micUnsupported);
      return;
    }

    stopSpeaking();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'];
      const chosenMime =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported?.(type)) || '';
      const recorderOptions = {
        audioBitsPerSecond: 16_000,
        ...(chosenMime ? { mimeType: chosenMime } : {}),
      };
      const recorder = new MediaRecorder(stream, recorderOptions);
      mediaRecorderRef.current = recorder;

      const chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (clipTimerRef.current) {
          clearTimeout(clipTimerRef.current);
          clipTimerRef.current = null;
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
        }
        mediaRecorderRef.current = null;
        setIsRecording(false);
        setIsRecordingClip(false);

        if (chunks.length > 0) {
          try {
            const blob = new Blob(chunks, {
              type: recorder.mimeType || chosenMime || 'audio/webm',
            });
            if (blob.size > 0) {
              const encoded = await blobToDataUrl(blob);
              setAudioClipDataUrl(encoded);
              setJustRecordedVoice(true);
            }
          } catch {
            setVoiceNotice(t.micUnsupported);
          }
        }
      };

      recorder.onerror = () => {
        stopRecording();
        setVoiceNotice(t.micUnsupported);
      };

      setIsRecording(true);
      setIsRecordingClip(true);
      recorder.start();

      // Cap voice clip strictly at 15 seconds for small, fast uploads
      clipTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          try {
            mediaRecorderRef.current.stop();
          } catch {
            // ignore stop errors
          }
        }
      }, 15_000);
    } catch (err) {
      stopRecording();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setVoiceNotice(t.micDenied);
      } else {
        setVoiceNotice(t.micUnsupported);
      }
    }
  }, [stopSpeaking, stopRecording, t.micDenied, t.micUnsupported]);

  const startVoiceRecognition = useCallback(
    (langTag, fallbackLangTag = null) => {
      if (typeof window === 'undefined') return;
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        startMediaRecorderFallback();
        return;
      }

      stopSpeaking();
      try {
        const recognition = new SpeechRec();
        recognition.lang = langTag;
        recognition.interimResults = false;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        let handedOff = false;

        recognition.onstart = () => {
          setIsRecording(true);
        };

        recognition.onresult = (event) => {
          const transcript = Array.from(event.results || [])
            .map((res) => res?.[0]?.transcript || '')
            .join(' ')
            .trim();
          if (transcript) {
            setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
            setJustRecordedVoice(true);
            textareaRef.current?.focus();
          }
        };

        recognition.onerror = (event) => {
          const code = event?.error || '';
          if (code === 'language-not-supported') {
            handedOff = true;
            recognitionRef.current = null;
            if (fallbackLangTag && fallbackLangTag !== langTag) {
              startVoiceRecognition(fallbackLangTag, null);
            } else {
              setIsRecording(false);
              startMediaRecorderFallback();
            }
            return;
          }
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setVoiceNotice(t.micDenied);
          }
          setIsRecording(false);
          recognitionRef.current = null;
        };

        recognition.onend = () => {
          if (!handedOff) {
            setIsRecording(false);
            recognitionRef.current = null;
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setIsRecording(false);
        recognitionRef.current = null;
        startMediaRecorderFallback();
      }
    },
    [stopSpeaking, startMediaRecorderFallback, t.micDenied],
  );

  const toggleVoiceDictation = () => {
    setVoiceNotice('');
    if (isRecording) {
      stopRecording();
      return;
    }
    const primaryLang = activeLang === 'ha' ? 'ha-NG' : 'en-NG';
    const fallbackLang = activeLang === 'ha' ? 'ha' : 'en-US';
    startVoiceRecognition(primaryLang, fallbackLang);
  };

  const sendMessage = useCallback(
    async ({ textOverride = null, langOverride = null, topicOverride = null } = {}) => {
      const message = String(textOverride !== null ? textOverride : input).trim();
      const imageToSend = textOverride !== null ? '' : imageDataUrl;
      const audioToSend = textOverride !== null ? '' : audioClipDataUrl;
      if ((!message && !imageToSend && !audioToSend) || loading) return;

      stopRecording();
      const currentLang = langOverride || activeLang;
      const sendTopic = imageToSend ? 'photo_diagnosis' : topicOverride || activeTopic;
      // Pin 'ha' when site/staff language is Hausa; use 'auto' on English so typing/speaking Hausa auto-detects cleanly.
      const requestLang = currentLang === 'ha' ? 'ha' : 'auto';

      setError('');
      setVoiceNotice('');
      setJustRecordedVoice(false);
      const userMsg = {
        id: crypto.randomUUID(),
        role: 'user',
        content:
          message || (audioToSend ? t.voiceNoteSentFallback : t.photoUploadedFallback),
        image: imageToSend || null,
      };
      setMessages((prev) => [...prev, userMsg]);
      if (textOverride === null) {
        setInput('');
        setImageDataUrl('');
        setImageName('');
        setAudioClipDataUrl('');
      }
      setLoading(true);
      try {
        const res = await api.post(
          '/ai/assist',
          {
            message,
            image: imageToSend || null,
            ...(audioToSend ? { audio: audioToSend } : {}),
            mode,
            topic: sendTopic,
            language: requestLang,
            history,
          },
          undefined,
          { timeoutMs: 45_000 },
        );
        const responseLang =
          res?.language === 'ha' || res?.language === 'en' ? res.language : currentLang;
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
            language: responseLang,
          },
          question: message,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        if (res?.language === 'ha') {
          setDetectedLang('ha');
        }
      } catch (e) {
        const rawMsg = String(e?.message || e?.data?.error || '').trim();
        const isGenericGatewayOrTimeout =
          Boolean(e?.isGatewayError) ||
          Boolean(e?.isTimeout) ||
          Boolean(e?.isNetworkError) ||
          e?.status === 504 ||
          /^request failed \((502|503|504)\)$/i.test(rawMsg) ||
          /^server error$/i.test(rawMsg);
        setError(isGenericGatewayOrTimeout ? t.wakeUpError : rawMsg || t.error);
      } finally {
        setLoading(false);
      }
    },
    [
      input,
      imageDataUrl,
      audioClipDataUrl,
      loading,
      stopRecording,
      activeLang,
      activeTopic,
      mode,
      history,
      t.voiceNoteSentFallback,
      t.photoUploadedFallback,
      t.noReply,
      t.wakeUpError,
      t.error,
    ],
  );

  // Support VEA Research quick topic prompts from ExtensionPage.jsx
  useEffect(() => {
    if (!open || !pendingPrompt?.text || !pendingPrompt?.id) return;
    if (consumedPromptIdRef.current === pendingPrompt.id) return;
    consumedPromptIdRef.current = pendingPrompt.id;
    const promptLang = pendingPrompt.language || siteLang;
    setDetectedLang(promptLang === 'ha' ? 'ha' : 'en');
    setActiveTopic('research');
    sendMessage({
      textOverride: pendingPrompt.text,
      langOverride: promptLang,
      topicOverride: 'research',
    });
    if (onPromptConsumed) {
      onPromptConsumed();
    }
  }, [open, pendingPrompt, siteLang, sendMessage, onPromptConsumed]);

  const escalateDiagnosis = async (msg, details = {}) => {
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
        language: msg.meta?.language || activeLang,
        source: mode === 'vea' ? 'STAFF_AI' : 'PUBLIC_AI',
      });
      const caseRef = res?.case?.case_ref || 'LOGGED';
      setEscalatedRefs((prev) => ({ ...prev, [msg.id]: caseRef }));
    } catch (e) {
      setError(e?.message || t.escalateError);
      throw e;
    } finally {
      setEscalatingId('');
    }
  };

  const handleToggleAgentForm = () => {
    setAgentError('');
    setAgentSuccessRef('');
    if (!agentFormOpen) {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
      if (!agentQuestion.trim()) {
        setAgentQuestion(input.trim() || lastUserMsg?.content || '');
      }
    }
    setAgentFormOpen((prev) => !prev);
  };

  const handleSubmitAgentForm = async (e) => {
    e.preventDefault();
    const cleanedQ = agentQuestion.trim();
    if (cleanedQ.length < 3) {
      setAgentError(t.issueRequired);
      return;
    }
    setAgentSubmitting(true);
    setAgentError('');
    try {
      const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');
      const res = await api.post('/ai/escalate', {
        question: cleanedQ,
        ai_reply: lastAssistantMsg?.content || null,
        diagnosis: lastAssistantMsg?.diagnosis || null,
        diagnosis_id: lastAssistantMsg?.meta?.diagnosis_case_id || null,
        diagnosis_case_id: lastAssistantMsg?.meta?.diagnosis_case_id || null,
        zone_id: agentZoneId ? Number(agentZoneId) : null,
        block_id: agentBlockId ? Number(agentBlockId) : null,
        farmer_name: agentName.trim() || null,
        farmer_phone: agentPhone.trim() || null,
        language: activeLang,
        source: mode === 'vea' ? 'STAFF_AI' : 'PUBLIC_AI',
      });
      const caseRef = res?.case?.case_ref || 'LOGGED';
      setAgentSuccessRef(caseRef);
      setAgentFormOpen(false);
      setAgentQuestion('');
    } catch (err) {
      setAgentError(err?.message || t.escalateError);
    } finally {
      setAgentSubmitting(false);
    }
  };

  const selectedAgentZone = activeZones.find((z) => String(z.id) === String(agentZoneId));
  const agentBlocks = selectedAgentZone?.blocks || [];

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-slate-900/40" onClick={handleClose} aria-hidden="true" />
      <aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-[460px] flex-col bg-stone-50 shadow-2xl">
        {/* SOLID DARK EMERALD HEADER — AMA FROM PADP */}
        <div className="flex items-center justify-between gap-3 bg-emerald-800 px-5 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/ama-avatar.jpg"
              alt={t.name}
              className="h-11 w-11 shrink-0 rounded-full border-2 border-emerald-600 bg-stone-100 object-cover object-top"
            />
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold leading-tight text-white">{t.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-emerald-100">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="truncate">{mode === 'vea' ? t.veaSubtitle : t.subtitle}</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl bg-emerald-900/70 p-2.5 text-white transition-colors hover:bg-emerald-900"
              aria-label={t.resetAria}
              title={t.resetAria}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl bg-emerald-900/70 p-2.5 text-white transition-colors hover:bg-emerald-900"
              aria-label={t.closeAria}
              title={t.closeAria}
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* THREE CLICKABLE ACTION PILLS */}
        <div className="bg-stone-50 px-4 pb-2 pt-3.5">
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { key: 'research', label: t.pills.research, Icon: Search },
              { key: 'customer_care', label: t.pills.customer_care, Icon: Headphones },
              { key: 'photo_diagnosis', label: t.pills.photo_diagnosis, Icon: Camera },
            ].map(({ key, label, Icon }) => {
              const isSelected = activeTopic === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPill(key)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-stone-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-emerald-800' : 'text-emerald-700'
                    }`}
                  />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CHAT MESSAGES AREA */}
        <div ref={listRef} className="flex-1 overflow-y-auto bg-stone-50 px-4 py-3">
          <div className="space-y-3">
            {/* Initial Ama Greeting Bubble */}
            <div className="flex justify-start">
              <div className="max-w-[88%] rounded-2xl border border-stone-200 bg-white p-4 text-slate-800">
                <p className="text-sm leading-relaxed text-slate-800">{t.greeting}</p>
                <div className="mt-2.5">
                  <ListenPill
                    speaking={speakingId === 'greeting'}
                    loadingAudio={loadingAudioId === 'greeting'}
                    onToggle={() => toggleSpeak('greeting', t.greeting, activeLang)}
                    t={t}
                  />
                </div>
              </div>
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl p-4 ${
                    msg.role === 'user'
                      ? 'bg-emerald-800 text-white'
                      : 'border border-stone-200 bg-white text-slate-800'
                  }`}
                >
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Crop upload"
                      className="mb-2.5 max-h-48 rounded-xl border border-stone-200 object-cover"
                    />
                  )}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  {msg.role === 'assistant' && (
                    <div className="mt-2.5">
                      <ListenPill
                        speaking={speakingId === msg.id}
                        loadingAudio={loadingAudioId === msg.id}
                        onToggle={() =>
                          toggleSpeak(
                            msg.id,
                            msg.content,
                            msg.meta?.language || activeLang,
                          )
                        }
                        t={t}
                      />
                    </div>
                  )}
                  {msg.role === 'assistant' && (
                    <DiagnosisCard
                      diagnosis={msg.diagnosis}
                      lang={activeLang}
                      mode={mode}
                      zones={activeZones}
                      onSubmitEscalate={(details) => escalateDiagnosis(msg, details)}
                      escalating={escalatingId === msg.id}
                      escalatedCaseRef={escalatedRefs[msg.id] || ''}
                      isSpeaking={speakingId === `${msg.id}-diag`}
                      isLoadingAudio={loadingAudioId === `${msg.id}-diag`}
                      onToggleSpeak={() =>
                        toggleSpeak(
                          `${msg.id}-diag`,
                          buildDiagnosisSpeechText(msg.diagnosis, t),
                          msg.meta?.language || activeLang,
                        )
                      }
                    />
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-800" />
                  <span>{t.thinking}</span>
                </div>
              </div>
            )}

            {/* Standalone "Talk to an Agent" Success Confirmation */}
            {agentSuccessRef && !agentFormOpen && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div>
                    <p className="font-semibold">{t.escalated}</p>
                    <p className="mt-1 inline-block rounded-md bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-900">
                      {t.caseRefLabel}: {agentSuccessRef}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Inline "Talk to an Agent" Escalation Card */}
            {agentFormOpen && (
              <form
                onSubmit={handleSubmitAgentForm}
                className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{t.agentCardTitle}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{t.agentCardSubtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAgentFormOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
                    aria-label={t.cancel}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {agentError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {agentError}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.issueLabel}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={agentQuestion}
                    onChange={(e) => setAgentQuestion(e.target.value)}
                    placeholder={t.issuePlaceholder}
                    className="input-field mt-1 min-h-[72px] px-3 py-2 text-sm"
                  />
                </div>

                {mode !== 'vea' && activeZones.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        {t.zoneLabel}
                      </label>
                      <select
                        value={agentZoneId}
                        onChange={(e) => {
                          setAgentZoneId(e.target.value);
                          setAgentBlockId('');
                        }}
                        className="input-field mt-1 min-h-[40px] px-3 py-1.5 text-sm"
                      >
                        <option value="">{t.zonePlaceholder}</option>
                        {activeZones.map((z) => (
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
                        value={agentBlockId}
                        onChange={(e) => setAgentBlockId(e.target.value)}
                        disabled={!agentZoneId || agentBlocks.length === 0}
                        className="input-field mt-1 min-h-[40px] px-3 py-1.5 text-sm"
                      >
                        <option value="">{t.blockPlaceholder}</option>
                        {agentBlocks.map((b) => (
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
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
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
                      value={agentPhone}
                      onChange={(e) => setAgentPhone(e.target.value)}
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
                    disabled={agentSubmitting}
                    className="btn-primary min-h-[40px] px-4 py-2 text-sm disabled:opacity-60"
                  >
                    {agentSubmitting ? t.submittingEscalate : t.submitEscalate}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgentFormOpen(false)}
                    className="btn-secondary min-h-[40px] px-4 py-2 text-sm"
                  >
                    {t.cancel}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* COMPOSER & FOOTER AREA */}
        <div className="bg-stone-50 px-4 pb-4 pt-2">
          {error && (
            <div
              role="alert"
              className="mb-2.5 flex items-start justify-between gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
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

          {voiceNotice && (
            <div className="mb-2.5 flex items-start justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-700">
              <span>{voiceNotice}</span>
              <button
                type="button"
                onClick={() => setVoiceNotice('')}
                className="shrink-0 rounded-md p-0.5 text-slate-400 hover:text-slate-700"
                aria-label={t.dismissErrorAria}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {imageDataUrl && (
            <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-2">
              <img
                src={imageDataUrl}
                alt="Selected crop"
                className="h-12 w-12 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {imageName || t.photoReady}
                </p>
                <p className="text-[11px] text-slate-500">{t.photoReady}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImageDataUrl('');
                  setImageName('');
                }}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-stone-100 hover:text-slate-900"
              >
                {t.removePhoto}
              </button>
            </div>
          )}

          {audioClipDataUrl && (
            <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                <Mic className="h-4 w-4 shrink-0 text-emerald-700" />
                <span>{t.voiceNoteReady}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAudioClipDataUrl('');
                  if (!input.trim()) setJustRecordedVoice(false);
                }}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                {t.removeVoiceNote}
              </button>
            </div>
          )}

          {/* Unified White Composer Card */}
          <div className="rounded-2xl border border-stone-200 bg-white p-3">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                const nextVal = e.target.value;
                setInput(nextVal);
                if (!nextVal.trim() && !audioClipDataUrl) {
                  setJustRecordedVoice(false);
                }
              }}
              rows={1}
              placeholder={
                isRecordingClip
                  ? t.recordingClipStatus
                  : isRecording
                    ? t.listeningStatus
                    : t.placeholder
              }
              className="block max-h-32 w-full resize-none border-0 bg-transparent px-1 py-0.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-stone-100 hover:text-emerald-800"
                  aria-label={t.cameraAria}
                  title={t.cameraAria}
                >
                  <Camera className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                    isRecording
                      ? 'animate-pulse bg-red-600 text-white hover:bg-red-700'
                      : 'text-slate-600 hover:bg-stone-100 hover:text-emerald-800'
                  }`}
                  aria-label={isRecording ? t.micStopAria : t.micAria}
                  title={isRecording ? t.micStopAria : t.micAria}
                >
                  <Mic className="h-4 w-4" />
                </button>
                {isRecording && (
                  <span className="text-xs font-semibold text-red-600">
                    {isRecordingClip ? t.recordingClipStatus : t.listeningStatus}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={loading || (!input.trim() && !imageDataUrl && !audioClipDataUrl)}
                className={`inline-flex items-center justify-center rounded-xl bg-emerald-800 p-2.5 text-white transition-all hover:bg-emerald-900 disabled:opacity-50 ${
                  justRecordedVoice && (input.trim() || audioClipDataUrl)
                    ? 'ring-2 ring-emerald-400 ring-offset-1'
                    : ''
                }`}
                aria-label={t.sendAria}
                title={t.sendAria}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Talk to an agent + Enter to send */}
          <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={handleToggleAgentForm}
              className="text-xs font-medium text-slate-700 transition-colors hover:text-emerald-800"
            >
              {t.talkToAgent}
            </button>
            <span className="text-xs text-slate-400">{t.enterToSend}</span>
          </div>

          {/* Bottom status micro-copy */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
              <span>{t.footerLeft}</span>
            </span>
            <span>{t.footerRight}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
