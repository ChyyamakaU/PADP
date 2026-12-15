import { env } from '../config/env.js';
import {
  buildConversationContents,
  buildEscalationSummary,
  extractAiReplyAndDiagnosis,
  extractJsonObject,
  normalizeDiagnosis,
  normalizeLanguage,
  normalizeMode,
  parseDataImage,
  sanitizeHistory,
} from './aiHelpers.js';

export {
  buildConversationContents,
  buildEscalationSummary,
  extractAiReplyAndDiagnosis,
  extractJsonObject,
  normalizeDiagnosis,
  normalizeLanguage,
  normalizeMode,
  parseDataImage,
  sanitizeHistory,
};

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

export const MISSING_API_KEY_ERROR =
  'PADP AI service is not configured yet (missing GEMINI_API_KEY on server).';

function buildSystemInstruction({ mode, language }) {
  const modeRule =
    mode === 'vea'
      ? 'Mode: VEA Research Workspace. Provide technically sound, field-ready agronomic guidance for Village Extension Agents, including stepwise protocols, scouting signs, IPM options, and how to explain to farmers. Be evidence-aware and practical for Plateau LGAs.'
      : 'Mode: Public Farmer Support. Provide direct, easy-to-follow advice for smallholder farmers. Use clear practical steps and safety warnings. When risk is high, advise contacting the nearest VEA/Zonal Office.';
  return [PLATEAU_CONTEXT, modeRule, LANGUAGE_RULES[language]].join('\n\n');
}

function buildUserText({ message, mode, language, hasImage }) {
  const lines = [];
  if (message) lines.push(message);
  if (hasImage) {
    lines.push(
      mode === 'vea'
        ? 'Analyze the attached crop photo for likely pest/disease/stress. Provide field confirmation notes.'
        : 'Analyze the attached crop photo for likely pest/disease/stress and tell me what to do now.',
    );
  }
  if (!lines.length) {
    lines.push('Provide practical agricultural extension guidance for Plateau State.');
  }

  const targetLang = language === 'ha' ? 'Hausa' : 'English';

  if (!hasImage) {
    lines.push(`Return ONLY valid JSON (no markdown code fence) with this shape:
{
  "reply": "complete, practical, easy-to-follow agricultural answer in ${targetLang} grounded in Plateau State crops and extension practices",
  "diagnosis": null
}
Rules: Give a thorough, actionable answer in "reply" with clear steps (IPM/cultural practices first, then active ingredients and PPE safety if pesticides are relevant). Set "diagnosis" to null since no crop photo was provided. Never include prices, sellers, brands, or voucher promises.`);
    return lines.join('\n\n');
  }

  lines.push(`Return ONLY valid JSON (no markdown code fence) with this shape:
{
  "reply": "clear, helpful plain-text summary in ${targetLang} explaining what is seen and key next steps",
  "diagnosis": {
    "likely_issue": "string",
    "confidence": "Low|Medium|High",
    "confidence_note": "short note recommending field confirmation by a local VEA",
    "immediate_actions": ["step 1", "step 2"],
    "non_chemical_first": ["IPM/cultural option"],
    "pesticide_input_guidance": {
      "recommended_active_ingredients": ["active ingredient/type (no brands/prices)"],
      "safe_use_notes": ["PPE/safety/label note"],
      "non_chemical_first": ["IPM/cultural option"]
    },
    "when_to_escalate": "when to contact VEA/zonal office"
  }
}
Rules: Never include prices, sellers, brands, or voucher promises. Keep advice non-commercial and Plateau-relevant.`);
  return lines.join('\n\n');
}

export function ensureAiConfigured() {
  if (!env.GEMINI_API_KEY) {
    const err = new Error(MISSING_API_KEY_ERROR);
    err.status = 503;
    err.publicMessage = MISSING_API_KEY_ERROR;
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

  const systemInstruction = buildSystemInstruction({
    mode: normalizedMode,
    language: normalizedLanguage,
  });
  const userText = buildUserText({
    message: String(message || '').trim(),
    mode: normalizedMode,
    language: normalizedLanguage,
    hasImage,
  });
  const contents = buildConversationContents({ history, userText, parsedImage });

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

  const rawText =
    typeof response?.text === 'string'
      ? response.text
      : (response?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n');

  const { reply, diagnosis } = extractAiReplyAndDiagnosis(rawText, { hasImage });

  if (!reply && !diagnosis) {
    const err = new Error('PADP AI could not generate a response. Please try again.');
    err.status = 502;
    throw err;
  }

  return {
    reply:
      reply ||
      (normalizedLanguage === 'ha'
        ? 'Na duba hoton amfanin gona. Duba sakamakon da ke kasa sannan ka tuntubi VEA na yankinka don tabbaci.'
        : 'I reviewed the crop photo. Please see the structured guidance below and confirm with your local VEA before major action.'),
    diagnosis,
    mode: normalizedMode,
    language: normalizedLanguage,
    model: env.GEMINI_MODEL,
    disclaimer:
      normalizedLanguage === 'ha'
        ? 'Wannan shawarwari ne na aikin noma. Tabbatar da shi a gona tare da VEA kafin babban mataki.'
        : 'This is agronomic guidance. Confirm with a local VEA in the field before major action.',
  };
}
