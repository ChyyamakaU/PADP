import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, MessageCircle, Send, ShieldCheck, X } from 'lucide-react';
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
    escalated: 'Logged for VEA review',
    escalateNote: 'Share this case with your Block VEA for field confirmation.',
    noReply: 'No response received.',
    error: 'PADP AI could not respond right now. Please try again.',
    photoReady: 'Photo ready for diagnosis',
    langLabel: 'Language',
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
    escalated: 'An aika wa VEA',
    escalateNote: 'Aika wannan case ga VEA na Block don tabbatarwa a gona.',
    noReply: 'Ba a samu amsa ba.',
    error: 'PADP AI bai iya amsawa yanzu ba. Sake gwadawa.',
    photoReady: 'Hoto ya shirya don dubawa',
    langLabel: 'Harshe',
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
  const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const out = canvas.toDataURL(mime, mime === 'image/jpeg' ? quality : undefined);
  // rough size check
  const approxBytes = Math.ceil((out.length - out.indexOf(',') - 1) * 3 / 4);
  if (approxBytes > 5 * 1024 * 1024 && mime === 'image/jpeg' && quality > 0.55) {
    return canvas.toDataURL('image/jpeg', 0.6);
  }
  return out;
}

function DiagnosisCard({ diagnosis, lang, onEscalate, escalating, escalated }) {
  if (!diagnosis) return null;
  const t = UI_TEXT[lang] || UI_TEXT.en;
  const confClass = diagnosis.confidence === 'High'
    ? 'bg-emerald-100 text-emerald-900'
    : diagnosis.confidence === 'Medium'
      ? 'bg-stone-100 text-slate-800'
      : 'bg-rose-50 text-rose-800';
  return (
    <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-bold text-slate-900">{lang === 'ha' ? 'Sakamakon duba amfanin gona' : 'Crop diagnosis'}</p>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${confClass}`}>{diagnosis.confidence || 'Low'}</span>
      </div>
      <p className="mt-2 text-sm text-slate-800"><span className="font-semibold">{lang === 'ha' ? 'Matsalar da ake zargi:' : 'Possible pest/disease:'}</span> {diagnosis.likely_issue}</p>
      {diagnosis.confidence_note && <p className="mt-1 text-xs text-slate-600">{diagnosis.confidence_note}</p>}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{lang === 'ha' ? 'Abin yi yanzu' : 'Immediate field actions'}</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {(diagnosis.immediate_actions || []).map((item, i) => <li key={i}>• {item}</li>)}
          </ul>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{lang === 'ha' ? 'Jagorar magani / taki' : 'Pesticide & input guidance'}</p>
          <p className="mt-2 text-xs font-semibold text-slate-600">{lang === 'ha' ? 'Abubuwan da ke aiki (ba sunan kasuwa ba):' : 'Active ingredients/types (no brands/prices):'}</p>
          <ul className="mt-1 space-y-1 text-sm text-slate-700">
            {(diagnosis.pesticide_input_guidance?.recommended_active_ingredients || []).map((item, i) => <li key={i}>• {item}</li>)}
          </ul>
          <p className="mt-2 text-xs font-semibold text-slate-600">{lang === 'ha' ? 'Kariyar lafiya (PPE):' : 'PPE / safety:'}</p>
          <ul className="mt-1 space-y-1 text-sm text-slate-700">
            {(diagnosis.pesticide_input_guidance?.safe_use_notes || []).map((item, i) => <li key={i}>• {item}</li>)}
          </ul>
        </div>
      </div>
      {diagnosis.when_to_escalate && <p className="mt-3 text-xs text-slate-600"><span className="font-semibold">{lang === 'ha' ? 'Lokacin tuntubar VEA:' : 'When to escalate:'}</span> {diagnosis.when_to_escalate}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onEscalate} disabled={escalating || escalated} className="btn-primary min-h-[40px] px-4 py-2 text-sm disabled:opacity-60">
          {escalated ? t.escalated : escalating ? '...' : t.escalate}
        </button>
        <span className="text-xs text-slate-500">{t.escalateNote}</span>
      </div>
    </div>
  );
}

export default function AskPadpAiDrawer({ open, onClose, initialLanguage = 'en', mode = 'farmer' }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [input, setInput] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [escalatingId, setEscalatingId] = useState('');
  const [escalated, setEscalated] = useState({});
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const t = UI_TEXT[language] || UI_TEXT.en;

  useEffect(() => { if (open) setLanguage(initialLanguage); }, [open, initialLanguage]);
  useEffect(() => { if (!open) return; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, [open]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, loading]);

  const history = useMemo(() => messages.filter(m => m.role === 'user' || m.role === 'assistant').slice(-8).map(m => ({ role: m.role, content: m.content })), [messages]);

  const handleFile = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(language === 'ha' ? 'Da fatan za a zabi hoton JPEG, PNG ko WEBP.' : 'Please select a JPEG, PNG, or WEBP image.');
      return;
    }
    setError('');
    try {
      const compressed = await compressImage(file);
      setImageDataUrl(compressed);
      setImageName(file.name);
    } catch (e) {
      setError(e.message || 'Could not process image.');
    }
  };

  const send = async () => {
    const message = input.trim();
    if ((!message && !imageDataUrl) || loading) return;
    setError('');
    const userMsg = { id: crypto.randomUUID(), role: 'user', content: message || (language === 'ha' ? '[An loda hoton amfanin gona]' : '[Crop photo uploaded]'), image: imageDataUrl || null };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    const imageToSend = imageDataUrl;
    setImageDataUrl('');
    setImageName('');
    setLoading(true);
    try {
      const res = await api.post('/ai/assist', { message, image: imageToSend || null, mode, language, history });
      const assistantMsg = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: res.reply || t.noReply,
        diagnosis: res.diagnosis || null,
        meta: { case_ref: res.case_ref, diagnosis_case_id: res.diagnosis_case_id, language: res.language || language },
        question: message,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      if (res.language && (res.language === 'en' || res.language === 'ha')) setLanguage(res.language);
    } catch (e) {
      setError(e.message || t.error);
    } finally {
      setLoading(false);
    }
  };

  const escalate = async (msg) => {
    setEscalatingId(msg.id);
    setError('');
    try {
      await api.post('/ai/escalate', {
        question: msg.question || msg.content || 'Farmer requested VEA review.',
        ai_reply: msg.content,
        diagnosis: msg.diagnosis || null,
        language,
        source: mode === 'vea' ? 'STAFF_AI' : 'PUBLIC_AI',
        diagnosis_case_id: msg.meta?.diagnosis_case_id || null,
      });
      setEscalated((prev) => ({ ...prev, [msg.id]: true }));
    } catch (e) {
      setError(e.message || 'Could not log case for VEA review.');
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
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white"><MessageCircle className="h-5 w-5" /></div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{mode === 'vea' ? 'VEA Research AI' : t.title}</h2>
                <p className="text-sm text-slate-600">{mode === 'vea' ? (language === 'ha' ? 'Bincike da shawarwarin aikin gona ga VEA' : 'Agronomic research workspace for VEAs') : t.subtitle}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
              {['en','ha'].map((l) => (
                <button key={l} type="button" onClick={() => setLanguage(l)} className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${language===l ? 'bg-emerald-800 text-white' : 'text-slate-700 hover:bg-stone-50'}`}>
                  {l === 'en' ? 'English' : 'Hausa'}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-stone-100 hover:text-slate-800" aria-label="Close"><X className="h-5 w-5" /></button>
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
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[92%] rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-emerald-800 text-white' : 'border border-stone-200 bg-white text-slate-800'}`}>
                  {msg.image && <img src={msg.image} alt="Crop upload" className="mb-2 max-h-48 rounded-lg border border-stone-200 object-cover" />}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  {msg.role === 'assistant' && <DiagnosisCard diagnosis={msg.diagnosis} lang={language} onEscalate={() => escalate(msg)} escalating={escalatingId===msg.id} escalated={!!escalated[msg.id]} />}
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
          {error && <p className="mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          {imageDataUrl && (
            <div className="mb-2 flex items-center gap-3 rounded-lg border border-stone-200 bg-white p-2">
              <img src={imageDataUrl} alt="Selected crop" className="h-14 w-14 rounded-md object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{imageName || t.photoReady}</p>
                <p className="text-xs text-slate-500">{t.photoReady}</p>
              </div>
              <button type="button" onClick={() => { setImageDataUrl(''); setImageName(''); }} className="text-xs font-semibold text-slate-600 hover:text-slate-900">{t.remove}</button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value=''; }} />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-50" aria-label={t.upload} title={t.upload}>
              <Camera className="h-5 w-5" />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={2}
              placeholder={t.placeholder}
              className="input-field min-h-[44px] resize-none py-2"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            />
            <button type="button" onClick={send} disabled={loading || (!input.trim() && !imageDataUrl)} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">
              <Send className="h-4 w-4" /> <span className="hidden sm:inline">{t.send}</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">{language === 'ha' ? 'Ba a sayar da kaya ko bayar da farashi/voucher. Don gaggawa tuntubi VEA na yankinku.' : 'No input sales, prices, or vouchers. For urgent field issues, contact your local VEA.'}</p>
        </div>
      </aside>
    </div>
  );
}
