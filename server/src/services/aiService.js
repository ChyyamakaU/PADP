import { env } from '../config/env.js';
import {
  buildConversationContents,
  buildEscalationSummary,
  cleanTextForTts,
  ensurePlayableWavAudio,
  extractAiReplyAndDiagnosis,
  extractJsonObject,
  normalizeDiagnosis,
  normalizeLanguage,
  normalizeMode,
  parseDataAudio,
  parseDataImage,
  sanitizeHistory,
} from './aiHelpers.js';

export {
  buildConversationContents,
  buildEscalationSummary,
  cleanTextForTts,
  ensurePlayableWavAudio,
  extractAiReplyAndDiagnosis,
  extractJsonObject,
  normalizeDiagnosis,
  normalizeLanguage,
  normalizeMode,
  parseDataAudio,
  parseDataImage,
  sanitizeHistory,
};

const PLATEAU_CONTEXT = `You are Ama from PADP, the agricultural extension assistant for the Plateau Agricultural Development Programme (PADP) in Plateau State, Nigeria.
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

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
export const GEMINI_ATTEMPT_TIMEOUT_MS = 18_000;

export const DEPRECATED_GEMINI_MODELS = new Set([
  'gemini-flash-latest',
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
]);

export function resolveModelCandidates(configuredModel = env.GEMINI_MODEL) {
  const cleaned = String(configuredModel || '')
    .trim()
    .replace(/^models\//i, '');
  const normalizedLower = cleaned.toLowerCase();
  const primaryModel =
    !cleaned || DEPRECATED_GEMINI_MODELS.has(normalizedLower) ? DEFAULT_GEMINI_MODEL : cleaned;

  return Array.from(new Set([primaryModel, DEFAULT_GEMINI_MODEL, 'gemini-4-hydrogen']));
}

function sanitizeUpstreamMessage(rawMessage) {
  let msg = String(rawMessage || '').trim();
  if (!msg) return '';

  // Try to unwrap JSON error payload returned by @google/genai
  if (msg.startsWith('{')) {
    try {
      const parsed = JSON.parse(msg);
      if (parsed?.error?.message) {
        msg = String(parsed.error.message);
      }
    } catch {
      // keep raw message
    }
  }

  // Never leak GEMINI_API_KEY or query key parameters
  if (env.GEMINI_API_KEY) {
    msg = msg.split(env.GEMINI_API_KEY).join('[REDACTED]');
  }
  msg = msg.replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]');
  return msg.replace(/\s+/g, ' ').trim().slice(0, 240);
}

function extractGeminiErrorMeta(error) {
  let status = Number(error?.status ?? error?.statusCode ?? error?.error?.code ?? 0) || null;
  let code = String(error?.error?.status ?? error?.code ?? '').toUpperCase();
  const rawMessage = String(error?.message || '');

  if ((!status || !code) && rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage.trim());
      if (!status && parsed?.error?.code) status = Number(parsed.error.code) || null;
      if (!code && parsed?.error?.status) code = String(parsed.error.status).toUpperCase();
    } catch {
      // ignore parse failure
    }
  }

  return {
    status,
    code,
    safeMessage: sanitizeUpstreamMessage(rawMessage),
  };
}

function isModelNotFoundError(meta) {
  const combined = `${meta.code} ${meta.safeMessage}`.toUpperCase();
  return (
    meta.status === 404 ||
    combined.includes('NOT_FOUND') ||
    combined.includes('IS NOT FOUND') ||
    combined.includes('NOT SUPPORTED FOR GENERATECONTENT') ||
    combined.includes('MODEL NOT FOUND') ||
    combined.includes('MODEL_NOT_FOUND')
  );
}

function isTimeoutError(error, meta) {
  const combined = `${meta.code} ${meta.safeMessage}`.toUpperCase();
  return (
    error?.name === 'AbortError' ||
    error?.code === 'UPSTREAM_TIMEOUT' ||
    meta.status === 504 ||
    combined.includes('TIMED OUT') ||
    combined.includes('TIMEOUT') ||
    combined.includes('ABORTED')
  );
}

async function runWithTimeout(taskFn, timeoutMs = GEMINI_ATTEMPT_TIMEOUT_MS) {
  const controller = new AbortController();
  let timerId = null;

  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      controller.abort();
      const timeoutErr = new Error(`Gemini request timed out after ${Math.round(timeoutMs / 1000)}s`);
      timeoutErr.code = 'UPSTREAM_TIMEOUT';
      timeoutErr.status = 504;
      reject(timeoutErr);
    }, timeoutMs);
  });

  try {
    return await Promise.race([taskFn(controller.signal), timeoutPromise]);
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }
}

function mapGeminiApiError(error, modelName) {
  const meta = extractGeminiErrorMeta(error);
  const combined = `${meta.code} ${meta.safeMessage}`.toUpperCase();

  let httpStatus = 502;
  let publicMessage = meta.safeMessage
    ? `PADP AI upstream request failed: ${meta.safeMessage}`
    : 'PADP AI could not reach the Gemini service. Please try again shortly.';

  if (isTimeoutError(error, meta)) {
    httpStatus = 504;
    publicMessage = 'Ama is taking a moment to respond. Please try sending your message again.';
  } else if (
    meta.status === 401 ||
    meta.status === 403 ||
    combined.includes('API_KEY_INVALID') ||
    combined.includes('API KEY NOT VALID') ||
    combined.includes('PERMISSION_DENIED') ||
    combined.includes('INVALID_ARGUMENT: API KEY')
  ) {
    httpStatus = 502;
    publicMessage =
      'PADP AI API key was rejected by Gemini. Verify GEMINI_API_KEY in server/.env and restart the server.';
  } else if (
    meta.status === 429 ||
    combined.includes('RESOURCE_EXHAUSTED') ||
    combined.includes('QUOTA') ||
    combined.includes('RATE LIMIT')
  ) {
    httpStatus = 429;
    publicMessage =
      'PADP AI rate limit or quota reached on the Gemini API key. Wait a moment and try again.';
  } else if (isModelNotFoundError(meta)) {
    httpStatus = 502;
    publicMessage = 'Configured Gemini model is unavailable for this API key.';
  } else if (meta.status === 503 || combined.includes('UNAVAILABLE')) {
    httpStatus = 502;
    publicMessage = meta.safeMessage
      ? `Gemini model (${modelName}) is temporarily unavailable: ${meta.safeMessage}`
      : `Gemini model (${modelName}) is temporarily unavailable. Please try again shortly.`;
  }

  const mapped = new Error(publicMessage);
  mapped.status = httpStatus;
  mapped.publicMessage = publicMessage;
  return mapped;
}

const TOPIC_RULES = {
  general:
    'Topic Focus: General PADP Extension Support. Answer clearly with practical Plateau State agronomy or PADP extension guidance.',
  research:
    'Topic Focus: Agronomy & Crop Research. Provide thorough, practical technical guidance on Plateau State crops (Irish potato, maize, acha/fonio, tomato, cabbage, rice, vegetables), Integrated Pest Management (IPM), soil & contour ridge conservation, and safe post-harvest practices.',
  customer_care:
    'Topic Focus: PADP Farmer Customer Care & Service Desk. Help clearly with PADP farmer registration (online portal or offline USSD *384*7237#), finding Zonal/LGA extension offices (Northern Zone Jos, Central Zone Pankshin, Southern Zone Shendam across 17 LGAs), Women in Agriculture (WIA) and community training programmes, connecting to a Block Village Extension Agent (VEA), and NDPA 2023 privacy assurances (no personal contact info is published publicly).',
  photo_diagnosis:
    'Topic Focus: Crop Photo Triage & Field Diagnosis. Prioritize careful symptom observation, cultural/sanitation and IPM steps first, safe active-ingredient guidance with PPE reminders, and clear referral for Block VEA field confirmation.',
};

function normalizeTopic(topic) {
  if (topic === 'research' || topic === 'customer_care' || topic === 'photo_diagnosis') {
    return topic;
  }
  return 'general';
}

function buildSystemInstruction({ mode, language, topic = 'general' }) {
  const modeRule =
    mode === 'vea'
      ? 'Mode: VEA Research Workspace. Provide technically sound, field-ready agronomic guidance for Village Extension Agents, using concise stepwise protocols and IPM options for Plateau LGAs.'
      : 'Mode: Public Farmer Support. Give direct, practical, farmer-friendly answers. When risk is high, advise contacting the nearest Block VEA/Zonal Office.';
  const brevityRule =
    'Style: Always answer in 2–4 concise, practical sentences (or 3 brief bullet steps) with zero filler, easy to read and listen to aloud in English or Hausa.';
  const topicRule = TOPIC_RULES[normalizeTopic(topic)] || TOPIC_RULES.general;
  return [PLATEAU_CONTEXT, modeRule, brevityRule, topicRule, LANGUAGE_RULES[language]].join('\n\n');
}

function buildUserText({ message, mode, language, hasImage, hasAudio }) {
  const lines = [];
  if (message) lines.push(message);
  if (hasAudio) {
    lines.push(
      'Listen carefully to the attached farmer voice note (English or Hausa), understand their farming question, and answer directly in the same language (Hausa if spoken in Hausa, English if spoken in English).',
    );
  }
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
  "reply": "2–4 concise, practical sentences (or 3 brief steps) with zero filler in ${targetLang} grounded in Plateau State crops and extension practices",
  "diagnosis": null
}
Rules: Keep "reply" concise and natural to listen to aloud (IPM/cultural steps first, then active ingredients and PPE safety only if relevant). Set "diagnosis" to null. Never include prices, sellers, brands, or voucher promises.`);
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

export async function generateExtensionReply({
  message,
  imageDataUrl,
  audioDataUrl,
  mode,
  topic = 'general',
  language,
  history,
}) {
  ensureAiConfigured();
  const normalizedMode = normalizeMode(mode);
  const normalizedTopic = normalizeTopic(topic);
  const normalizedLanguage = normalizeLanguage(language, message);
  const parsedImage = imageDataUrl ? parseDataImage(imageDataUrl) : null;
  if (parsedImage?.error) {
    const err = new Error(parsedImage.error);
    err.status = 400;
    throw err;
  }
  const parsedAudio = audioDataUrl ? parseDataAudio(audioDataUrl) : null;
  if (parsedAudio?.error) {
    const err = new Error(parsedAudio.error);
    err.status = 400;
    throw err;
  }
  const hasImage = Boolean(parsedImage?.data);
  const hasAudio = Boolean(parsedAudio?.data);

  const systemInstruction = buildSystemInstruction({
    mode: normalizedMode,
    language: normalizedLanguage,
    topic: hasImage ? 'photo_diagnosis' : normalizedTopic,
  });
  const userText = buildUserText({
    message: String(message || '').trim(),
    mode: normalizedMode,
    language: normalizedLanguage,
    hasImage,
    hasAudio,
  });
  const contents = buildConversationContents({ history, userText, parsedImage, parsedAudio });

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const candidates = resolveModelCandidates(env.GEMINI_MODEL);

  let response = null;
  let usedModel = candidates[0];
  let lastError = null;
  let lastModel = candidates[0];

  for (let i = 0; i < candidates.length; i += 1) {
    const candidateModel = candidates[i];
    lastModel = candidateModel;

    try {
      response = await runWithTimeout(
        (abortSignal) =>
          ai.models.generateContent({
            model: candidateModel,
            contents,
            config: {
              systemInstruction,
              temperature: 0.25,
              maxOutputTokens: hasImage ? 750 : 350,
              responseMimeType: 'application/json',
              abortSignal,
            },
          }),
        GEMINI_ATTEMPT_TIMEOUT_MS,
      );
      usedModel = candidateModel;
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      const finalMeta = extractGeminiErrorMeta(err);
      console.error('[PADP AI Error]', {
        model: candidateModel,
        status: finalMeta.status,
        code: finalMeta.code || undefined,
        message: finalMeta.safeMessage || 'Unknown Gemini API error',
      });

      const hasNextCandidate = i < candidates.length - 1;
      const shouldFallback =
        hasNextCandidate &&
        (isModelNotFoundError(finalMeta) ||
          finalMeta.status === 503 ||
          isTimeoutError(err, finalMeta));
      if (shouldFallback) {
        continue;
      }
      throw mapGeminiApiError(err, candidateModel);
    }
  }

  if (!response && lastError) {
    throw mapGeminiApiError(lastError, lastModel);
  }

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
    model: usedModel,
    disclaimer:
      normalizedLanguage === 'ha'
        ? 'Wannan shawarwari ne na aikin noma. Tabbatar da shi a gona tare da VEA kafin babban mataki.'
        : 'This is agronomic guidance. Confirm with a local VEA in the field before major action.',
  };
}

export const generatePadpAiResponse = generateExtensionReply;

export async function generateSpeechAudio({ text, language = 'en' }) {
  ensureAiConfigured();
  const cleanText = cleanTextForTts(text, 600);
  if (!cleanText) {
    const err = new Error('Text is required to generate speech audio.');
    err.status = 400;
    throw err;
  }

  const targetLang = language === 'ha' ? 'ha' : 'en';
  const deliveryStyle =
    targetLang === 'ha'
      ? 'Warm, natural female Nigerian Hausa speaker from Northern Nigeria with authentic Hausa intonation and clear crop pronunciation.'
      : 'Warm, clear female Nigerian English speaker with natural Jos Plateau accent.';

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

  let response = null;
  let lastError = null;
  let lastModel = GEMINI_TTS_MODELS[0];

  for (let i = 0; i < GEMINI_TTS_MODELS.length; i += 1) {
    const candidateModel = GEMINI_TTS_MODELS[i];
    lastModel = candidateModel;

    const invokeTts = (includeSpeechMetadata) =>
      runWithTimeout(
        (abortSignal) =>
          ai.models.generateContent({
            model: candidateModel,
            contents: [
              {
                role: 'user',
                parts: [{ text: cleanText }],
                ...(includeSpeechMetadata
                  ? { speechMetadata: { prompt: deliveryStyle } }
                  : {}),
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: 'Aoede',
                  },
                },
              },
              abortSignal,
            },
          }),
        GEMINI_ATTEMPT_TIMEOUT_MS,
      );

    try {
      response = await invokeTts(true);
      lastError = null;
      break;
    } catch (err) {
      const meta = extractGeminiErrorMeta(err);
      const combined = `${meta.code} ${meta.safeMessage}`.toUpperCase();
      if (meta.status === 400 && (combined.includes('SPEECHMETADATA') || combined.includes('SPEECH_METADATA') || combined.includes('UNKNOWN NAME'))) {
        try {
          response = await invokeTts(false);
          lastError = null;
          break;
        } catch (retryErr) {
          err = retryErr;
        }
      }

      lastError = err;
      const finalMeta = extractGeminiErrorMeta(err);
      console.error('[PADP AI TTS Error]', {
        model: candidateModel,
        status: finalMeta.status,
        code: finalMeta.code || undefined,
        message: finalMeta.safeMessage || 'Unknown Gemini TTS error',
      });

      const hasNextCandidate = i < GEMINI_TTS_MODELS.length - 1;
      const shouldFallback =
        hasNextCandidate &&
        (isModelNotFoundError(finalMeta) ||
          finalMeta.status === 503 ||
          isTimeoutError(err, finalMeta));
      if (shouldFallback) {
        continue;
      }
      throw mapGeminiApiError(err, candidateModel);
    }
  }

  if (!response && lastError) {
    throw mapGeminiApiError(lastError, lastModel);
  }

  const parts = response?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find((p) => p?.inlineData?.data);
  if (!audioPart?.inlineData?.data) {
    const err = new Error('PADP AI TTS did not return audio data.');
    err.status = 502;
    throw err;
  }

  return ensurePlayableWavAudio(
    audioPart.inlineData.data,
    audioPart.inlineData.mimeType || 'audio/wav',
  );
}
