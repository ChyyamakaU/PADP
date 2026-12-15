import { env } from '../config/env.js';

const PLATEAU_CONTEXT = `You are PADP AI, the agricultural extension assistant for the Plateau Agricultural Development Programme (PADP) in Plateau State, Nigeria.
Scope: non-commercial agricultural extension, agronomic advisory, farmer support, and M&E support only. PADP covers 3 Agricultural Zones and 17 Local Government Areas (LGAs): Northern Zone (Jos), Central Zone (Pankshin), Southern Zone (Shendam).

Ground guidance in Plateau State realities: cool highland climate, rainy-season waterlogging/erosion on slopes, dry-season moisture stress, smallholder systems, and common Plateau value chains/crops including Irish potato, maize, acha (fonio), tomato, cabbage, rice, sorghum, groundnut, green beans, and vegetables. Promote safe, practical, low-cost extension practices: field scouting, sanitation, certified seed/clean planting material, contour ridges/bunds, drainage, mulching, crop rotation, timely weeding, safe harvest/post-harvest handling, and referral to local Village Extension Agent (VEA)/Zonal Office when needed.

Non-commercial and safety guardrails (STRICT):
- NEVER sell inputs, recommend specific sellers/brands for purchase, quote market prices, arrange purchases, or promise/issue input vouchers/subsidies.
- You may mention pesticide/fertilizer ACTIVE INGREDIENTS or general input types and safe-use principles only as agronomic guidance (not a sales offer).
- For any chemical pesticide/fertilizer advice: include PPE/safety precautions, label-following, dosage caution (follow approved label/VEA/agronomist), keep chemicals away from children/food/water, avoid spraying in wind/rain, observe pre-harvest intervals where applicable. Prefer cultural/biological/non-chemical options first (IPM).
- Do not give medical/veterinary drug prescriptions for humans. For severe livestock disease, advise contacting a qualified veterinary/extension officer.
- If uncertain, say so clearly and recommend local VEA/extension officer field confirmation. Do not fabricate facts.
- Protect privacy: never ask for or expose personal contact details beyond what user provided; do not include other people's private data.
- Keep answers practical, respectful, and specific to Plateau State extension context.`; 

const LANGUAGE_RULES = {
  en: 'Respond in clear, simple English suitable for Plateau farmers/extension workers.',
  ha: 'Respond in clear, natural agricultural Hausa suitable for Plateau farmers/extension workers. Use simple terms and keep technical names in parentheses when helpful.',
};

function normalizeMode(mode) {
  return mode === 'vea' ? 'vea' : 'farmer';
}

function normalizeLanguage(language, message = '') {
  if (language === 'ha') return 'ha';
  if (language === 'en') return 'en';

  const text = String(message || '').trim();
  if (!text) return 'en';

  // Strong Hausa greeting, question, and Plateau agricultural cues
  const haStrongHints = /\b(sannu|ina\s+kwana|ina\s+wuni|me\s+ya\s*sa|ta\s+yaya|don\s+allah|amfanin\s+gona|gona|gonaki|masara|dankali|tumatir|kabeji|shinkafa|kwari|cuta|cutar|cututtuka|taki|shuka|noma|ruwa|yaya|yadda|magani|maganin|ganye|ganyen|manomi|manoma|shawara|taimako|tambaya|damina|rani|girbi|lafiya|dawa|gero|gyada|wake|tsiro|tsirrai|hoton|kasa)\b/i;
  if (haStrongHints.test(text)) return 'ha';

  // Secondary Hausa grammatical words (require at least 2 distinct matches to avoid English false positives)
  const haSecondaryMatches = text.match(/\b(ina|kana|muna|suna|wani|wata|cikin|ciki|kuma|amma|saboda|yanzu|domin|shin|nawa|zamu|zaka|zaki|duba)\b/gi);
  if (haSecondaryMatches && new Set(haSecondaryMatches.map((w) => w.toLowerCase())).size >= 2) {
    return 'ha';
  }

  return 'en';
}

function buildSystemInstruction({ mode, language }) {
  const modeRule = mode === 'vea'
    ? 'Mode: VEA Research Workspace. Provide technically sound, field-ready agronomic guidance for Village Extension Agents, including stepwise protocols, scouting signs, IPM options, and how to explain to farmers. Be evidence-aware and practical for Plateau LGAs.'
    : 'Mode: Public Farmer Support. Provide direct, easy-to-follow advice for smallholder farmers. Use short steps and clear warnings. When risk is high, advise contacting the nearest VEA/Zonal Office.';
  return [PLATEAU_CONTEXT, modeRule, LANGUAGE_RULES[language]].join('\n\n');
}

function sanitizeHistory(history = []) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-10)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content).slice(0, 2000) }],
    }));
}

export function parseDataImage(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl) return null;
  const match = dataUrl.match(/^data:(image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return { error: 'Invalid image format. Upload a JPEG, PNG, or WEBP image.' };
  const mimeType = match[1];
  const base64 = match[2].replace(/\s+/g, '');
  let bytes;
  try {
    bytes = Buffer.from(base64, 'base64');
  } catch {
    return { error: 'Invalid image data.' };
  }
  if (!bytes.length) return { error: 'Image file is empty.' };
  // base64 decode sanity: re-encoding prefix should roughly match
  if (bytes.length > 5 * 1024 * 1024) {
    return { error: 'Image is too large. Maximum size is 5 MB.' };
  }
  return { mimeType, data: bytes.toString('base64'), size: bytes.length };
}

function buildUserText({ message, mode, language, hasImage }) {
  const lines = [];
  if (message) lines.push(message);
  if (hasImage) {
    lines.push(
      mode === 'vea'
        ? 'Analyze the attached crop photo for likely pest/disease/stress. Provide field confirmation notes.'
        : 'Analyze the attached crop photo for likely pest/disease/stress and tell me what to do now.'
    );
  }
  if (!lines.length) lines.push('Provide practical agricultural extension guidance for Plateau State.');
  // Ask for structured JSON to render diagnosis card reliably.
  lines.push(`\nReturn ONLY valid JSON (no markdown fence) with this shape:
{
  "reply": "short helpful plain-text reply in ${language === 'ha' ? 'Hausa' : 'English'}",
  "diagnosis": null OR {
    "likely_issue": "string",
    "confidence": "Low|Medium|High",
    "confidence_note": "short note recommending field confirmation by a local VEA",
    "immediate_actions": ["step 1", "step 2"],
    "pesticide_input_guidance": {
      "recommended_active_ingredients": ["active ingredient/type (no brands/prices)"],
      "safe_use_notes": ["PPE/safety/label note"],
      "non_chemical_first": ["IPM/cultural option"]
    },
    "when_to_escalate": "when to contact VEA/zonal office"
  }
}
Rules: if no crop photo/diagnosis was provided, set diagnosis to null. Never include prices, sellers, brands, or voucher promises. Keep advice non-commercial and Plateau-relevant.`);
  return lines.join('\n\n');
}

function extractJsonObject(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(trimmed.slice(start, end + 1)); } catch { return null; }
    }
    return null;
  }
}

function looksLikeJsonPayload(text) {
  const t = String(text || '').trim();
  if (!t) return false;
  return (
    t.startsWith('{') ||
    t.startsWith('```') ||
    /"reply"\s*:/.test(t) ||
    /"diagnosis"\s*:/.test(t)
  );
}

function salvagePartialReply(text) {
  if (typeof text !== 'string') return '';
  const match = text.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)"/);
  if (!match) return '';
  try {
    return JSON.parse(`"${match[1]}"`).trim();
  } catch {
    return match[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').trim();
  }
}

function normalizeDiagnosis(d, hasImage) {
  if (!hasImage || !d || typeof d !== 'object') return null;
  const safeArr = (v, max = 6) => Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, max) : [];
  const confRaw = String(d.confidence || '').toLowerCase();
  const confidence = confRaw.includes('high') ? 'High' : confRaw.includes('medium') ? 'Medium' : 'Low';
  const pig = d.pesticide_input_guidance && typeof d.pesticide_input_guidance === 'object' ? d.pesticide_input_guidance : {};
  const nonChemicalFirst = safeArr(
    d.non_chemical_first || d.nonChemicalFirst || pig.non_chemical_first || pig.nonChemicalFirst,
    6,
  );
  return {
    likely_issue: String(d.likely_issue || d.likelyIssue || 'Possible crop stress / pest or disease (needs confirmation)').slice(0, 200),
    confidence,
    confidence_note: String(d.confidence_note || d.confidenceNote || 'This is an AI-assisted guide. Confirm in the field with a local VEA before major action.').slice(0, 300),
    immediate_actions: safeArr(d.immediate_actions || d.immediateActions, 6),
    non_chemical_first: nonChemicalFirst,
    pesticide_input_guidance: {
      recommended_active_ingredients: safeArr(pig.recommended_active_ingredients || pig.recommendedActiveIngredients, 6),
      safe_use_notes: safeArr(pig.safe_use_notes || pig.safeUseNotes, 8),
      non_chemical_first: nonChemicalFirst,
    },
    when_to_escalate: String(d.when_to_escalate || d.whenToEscalate || 'Escalate to your Block VEA/Zonal Office if damage spreads, you are unsure, or safe treatment is unclear.').slice(0, 300),
  };
}

export function ensureAiConfigured() {
  if (!env.GEMINI_API_KEY) {
    const err = new Error('PADP AI is not configured yet. Please contact PADP ICT support.');
    err.status = 503;
    err.publicMessage = err.message;
    throw err;
  }
}

export async function generatePadpAiResponse({ message, imageDataUrl, mode, language, history }) {
  ensureAiConfigured();
  const normalizedMode = normalizeMode(mode);
  const normalizedLanguage = normalizeLanguage(language, message);
  const parsedImage = imageDataUrl ? parseDataImage(imageDataUrl) : null;
  if (parsedImage?.error) {
    const err = new Error(parsedImage.error);
    err.status = 400;
    throw err;
  }
  const hasImage = Boolean(parsedImage?.data);

  const systemInstruction = buildSystemInstruction({ mode: normalizedMode, language: normalizedLanguage });
  const contents = [
    ...sanitizeHistory(history),
    {
      role: 'user',
      parts: [
        ...(hasImage ? [{ inlineData: { mimeType: parsedImage.mimeType, data: parsedImage.data } }] : []),
        { text: buildUserText({ message: String(message || '').trim(), mode: normalizedMode, language: normalizedLanguage, hasImage }) },
      ],
    },
  ];

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents,
    config: {
      systemInstruction,
      temperature: 0.4,
      topP: 0.9,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
  });

  const text = typeof response?.text === 'string' ? response.text : (response?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n');
  const parsed = extractJsonObject(text || '');
  let reply = '';
  if (parsed && typeof parsed === 'object') {
    reply = String(parsed.reply || '').trim();
  } else if (looksLikeJsonPayload(text)) {
    reply = salvagePartialReply(text);
  } else {
    reply = String(text || '').trim();
  }
  const diagnosis = normalizeDiagnosis(parsed?.diagnosis, hasImage);

  if (!reply && !diagnosis) {
    const err = new Error('PADP AI could not generate a response. Please try again.');
    err.status = 502;
    throw err;
  }

  return {
    reply: reply || (normalizedLanguage === 'ha'
      ? 'Na duba hoton amfanin gona. Duba sakamakon da ke kasa sannan ka tuntubi VEA na yankinka don tabbaci.'
      : 'I reviewed the crop photo. Please see the structured guidance below and confirm with your local VEA before major action.'),
    diagnosis,
    mode: normalizedMode,
    language: normalizedLanguage,
    model: env.GEMINI_MODEL,
    disclaimer: normalizedLanguage === 'ha'
      ? 'Wannan shawarwari ne na aikin noma. Tabbatar da shi a gona tare da VEA kafin babban mataki.'
      : 'This is agronomic guidance. Confirm with a local VEA in the field before major action.',
  };
}

export function buildEscalationSummary({ question, aiReply, diagnosis }) {
  const parts = [];
  if (question) parts.push(`Farmer question: ${String(question).slice(0, 500)}`);
  if (diagnosis?.likely_issue) parts.push(`Likely issue: ${diagnosis.likely_issue} (${diagnosis.confidence || 'Low'} confidence)`);
  if (Array.isArray(diagnosis?.immediate_actions) && diagnosis.immediate_actions.length) {
    parts.push(`Immediate actions: ${diagnosis.immediate_actions.slice(0, 3).join('; ')}`);
  }
  if (aiReply) parts.push(`AI reply summary: ${String(aiReply).slice(0, 500)}`);
  return parts.join('\n').slice(0, 3500) || 'Farmer requested VEA review of PADP AI guidance.';
}
