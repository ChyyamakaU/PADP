export function normalizeMode(mode) {
  return mode === 'vea' ? 'vea' : 'farmer';
}

export function normalizeLanguage(language, message = '') {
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

/**
 * Sanitizes client chat history into valid alternating Gemini turns:
 * - Maps 'assistant' / 'model' -> 'model', 'user' -> 'user'
 * - Filters out empty messages and client welcome bubbles
 * - Strips any leading 'model' turns so contents NEVER starts with 'model'
 * - Merges consecutive turns of the same role so Gemini always receives alternating user -> model turns
 */
export function sanitizeHistory(history = []) {
  if (!Array.isArray(history)) return [];

  const normalized = [];
  for (const item of history.slice(-20)) {
    if (!item || typeof item !== 'object') continue;
    if (item.isWelcome === true) continue;

    const rawRole = String(item.role || '').toLowerCase();
    if (rawRole !== 'user' && rawRole !== 'assistant' && rawRole !== 'model') continue;

    const text = String(item.content || '').trim().slice(0, 2000);
    if (!text) continue;

    const role = rawRole === 'user' ? 'user' : 'model';
    normalized.push({ role, text });
  }

  // Strip any leading model turns (e.g., initial welcome/greeting message)
  while (normalized.length > 0 && normalized[0].role === 'model') {
    normalized.shift();
  }

  // Merge consecutive turns of the same role to guarantee strict alternation
  const merged = [];
  for (const turn of normalized) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === turn.role) {
      if (prev.text !== turn.text) {
        prev.text = `${prev.text}\n\n${turn.text}`.slice(0, 3000);
      }
    } else {
      merged.push({ role: turn.role, text: turn.text });
    }
  }

  // Keep at most the last 4 turns while preserving a leading 'user' turn for fast prompt payloads
  const trimmed = merged.slice(-4);
  while (trimmed.length > 0 && trimmed[0].role === 'model') {
    trimmed.shift();
  }

  return trimmed.map((t) => ({
    role: t.role,
    parts: [{ text: t.text }],
  }));
}

/**
 * Combines sanitized history with the current user turn, ensuring strict
 * alternating user -> model -> user structure (never starts with model,
 * never ends with duplicate consecutive user turns).
 */
export function buildConversationContents({
  history = [],
  userText,
  parsedImage = null,
  parsedAudio = null,
}) {
  const safeHistory = sanitizeHistory(history);
  const currentParts = [
    ...(parsedImage?.data
      ? [{ inlineData: { mimeType: parsedImage.mimeType, data: parsedImage.data } }]
      : []),
    ...(parsedAudio?.data
      ? [{ inlineData: { mimeType: parsedAudio.mimeType, data: parsedAudio.data } }]
      : []),
    { text: userText },
  ];

  // If the last turn in history is an unanswered 'user' turn, merge it into the current user turn
  // so Gemini never receives two consecutive 'user' messages.
  if (safeHistory.length > 0 && safeHistory[safeHistory.length - 1].role === 'user') {
    const danglingUser = safeHistory.pop();
    const prevText = String(danglingUser.parts?.[0]?.text || '').trim();
    if (prevText && !userText.includes(prevText)) {
      currentParts.unshift({ text: `Previous context from user: ${prevText}` });
    }
  }

  return [
    ...safeHistory,
    {
      role: 'user',
      parts: currentParts,
    },
  ];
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
  if (bytes.length > 5 * 1024 * 1024) {
    return { error: 'Image is too large. Maximum size is 5 MB.' };
  }
  return { mimeType, data: bytes.toString('base64'), size: bytes.length };
}

export function parseDataAudio(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl) return null;
  const match = dataUrl.match(
    /^data:(audio\/(?:webm|ogg|mp4|mpeg|wav|x-wav|aac))(?:;[^,]+)?;base64,([A-Za-z0-9+/=\s]+)$/i,
  );
  if (!match) return { error: 'Invalid audio format. Supported formats: WEBM, OGG, MP4, MP3, WAV.' };
  const mimeType = match[1].toLowerCase() === 'audio/x-wav' ? 'audio/wav' : match[1].toLowerCase();
  const base64 = match[2].replace(/\s+/g, '');
  let bytes;
  try {
    bytes = Buffer.from(base64, 'base64');
  } catch {
    return { error: 'Invalid audio data.' };
  }
  if (!bytes.length) return { error: 'Audio clip is empty.' };
  if (bytes.length > 2 * 1024 * 1024) {
    return { error: 'Voice note is too large. Please keep voice notes under 15 seconds.' };
  }
  return { mimeType, data: bytes.toString('base64'), size: bytes.length };
}

export function cleanTextForTts(rawText, maxChars = 600) {
  const cleaned = String(rawText || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_#~]/g, '')
    .replace(/^\s*[-•‣▪▸]\s+/gm, '')
    .replace(/\s*•\s*/g, ', ')
    .replace(/\r?\n+/g, '. ')
    .replace(/([:?!.])\s*\./g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxChars) return cleaned;
  const slice = cleaned.slice(0, maxChars);
  const lastStop = Math.max(slice.lastIndexOf('.'), slice.lastIndexOf('?'), slice.lastIndexOf('!'));
  if (lastStop > maxChars * 0.5) {
    return slice.slice(0, lastStop + 1).trim();
  }
  return slice.trim();
}

export function ensurePlayableWavAudio(base64Data, rawMimeType = 'audio/wav') {
  const mime = String(rawMimeType || 'audio/wav').trim();
  const lower = mime.toLowerCase();
  if (!lower.includes('pcm') && !lower.includes('l16')) {
    return { audioBase64: base64Data, mimeType: mime || 'audio/wav' };
  }

  // Wrap raw signed 16-bit LE PCM from Gemini TTS in a standard 44-byte RIFF/WAVE header
  const rateMatch = lower.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
  const pcmBuffer = Buffer.from(base64Data, 'base64');
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const wavHeader = Buffer.alloc(44);

  wavHeader.write('RIFF', 0);
  wavHeader.writeUInt32LE(36 + pcmBuffer.length, 4);
  wavHeader.write('WAVE', 8);
  wavHeader.write('fmt ', 12);
  wavHeader.writeUInt32LE(16, 16);
  wavHeader.writeUInt16LE(1, 20);
  wavHeader.writeUInt16LE(numChannels, 22);
  wavHeader.writeUInt32LE(sampleRate, 24);
  wavHeader.writeUInt32LE(byteRate, 28);
  wavHeader.writeUInt16LE(blockAlign, 32);
  wavHeader.writeUInt16LE(bitsPerSample, 34);
  wavHeader.write('data', 36);
  wavHeader.writeUInt32LE(pcmBuffer.length, 40);

  return {
    audioBase64: Buffer.concat([wavHeader, pcmBuffer]).toString('base64'),
    mimeType: 'audio/wav',
  };
}

export function stripCodeFences(text) {
  if (typeof text !== 'string') return '';
  return text
    .trim()
    .replace(/^```(?:json|text|markdown)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export function extractJsonObject(text) {
  if (typeof text !== 'string') return null;
  const trimmed = stripCodeFences(text);
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(trimmed.slice(start, end + 1));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function looksLikeJsonPayload(text) {
  const t = stripCodeFences(String(text || ''));
  if (!t) return false;
  return (
    t.startsWith('{') ||
    /"reply"\s*:/.test(t) ||
    /"answer"\s*:/.test(t) ||
    /"diagnosis"\s*:/.test(t)
  );
}

export function salvagePartialReply(text) {
  if (typeof text !== 'string') return '';
  const match = text.match(/"(?:reply|answer|message)"\s*:\s*"((?:\\.|[^"\\])*)"/);
  if (!match) return '';
  try {
    return JSON.parse(`"${match[1]}"`).trim();
  } catch {
    return match[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').trim();
  }
}

export function normalizeDiagnosis(d, hasImage) {
  if (!hasImage || !d || typeof d !== 'object') return null;
  const safeArr = (v, max = 6) =>
    Array.isArray(v)
      ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, max)
      : [];
  const confRaw = String(d.confidence || '').toLowerCase();
  const confidence = confRaw.includes('high')
    ? 'High'
    : confRaw.includes('medium')
      ? 'Medium'
      : 'Low';
  const pig =
    d.pesticide_input_guidance && typeof d.pesticide_input_guidance === 'object'
      ? d.pesticide_input_guidance
      : {};
  const nonChemicalFirst = safeArr(
    d.non_chemical_first || d.nonChemicalFirst || pig.non_chemical_first || pig.nonChemicalFirst,
    6,
  );
  return {
    likely_issue: String(
      d.likely_issue || d.likelyIssue || 'Possible crop stress / pest or disease (needs confirmation)',
    ).slice(0, 200),
    confidence,
    confidence_note: String(
      d.confidence_note ||
        d.confidenceNote ||
        'This is an AI-assisted guide. Confirm in the field with a local VEA before major action.',
    ).slice(0, 300),
    immediate_actions: safeArr(d.immediate_actions || d.immediateActions, 6),
    non_chemical_first: nonChemicalFirst,
    pesticide_input_guidance: {
      recommended_active_ingredients: safeArr(
        pig.recommended_active_ingredients || pig.recommendedActiveIngredients,
        6,
      ),
      safe_use_notes: safeArr(pig.safe_use_notes || pig.safeUseNotes, 8),
      non_chemical_first: nonChemicalFirst,
    },
    when_to_escalate: String(
      d.when_to_escalate ||
        d.whenToEscalate ||
        'Escalate to your Block VEA/Zonal Office if damage spreads, you are unsure, or safe treatment is unclear.',
    ).slice(0, 300),
  };
}

/**
 * Extracts reply and optional diagnosis from Gemini output.
 * Resilient to JSON wrapped in markdown fences, truncated JSON, and plain-text replies.
 */
export function extractAiReplyAndDiagnosis(rawText, { hasImage = false } = {}) {
  const text = String(rawText || '').trim();
  const parsed = extractJsonObject(text);
  let reply = '';

  if (parsed && typeof parsed === 'object') {
    reply = String(parsed.reply || parsed.answer || parsed.message || '').trim();
  } else if (looksLikeJsonPayload(text)) {
    reply = salvagePartialReply(text);
  } else {
    reply = stripCodeFences(text);
  }

  const diagnosis = normalizeDiagnosis(parsed?.diagnosis, hasImage);
  return { reply, diagnosis };
}

export function buildEscalationSummary({ question, aiReply, diagnosis }) {
  const parts = [];
  if (question) parts.push(`Farmer question: ${String(question).slice(0, 500)}`);
  if (diagnosis?.likely_issue) {
    parts.push(`Likely issue: ${diagnosis.likely_issue} (${diagnosis.confidence || 'Low'} confidence)`);
  }
  if (Array.isArray(diagnosis?.immediate_actions) && diagnosis.immediate_actions.length) {
    parts.push(`Immediate actions: ${diagnosis.immediate_actions.slice(0, 3).join('; ')}`);
  }
  if (aiReply) parts.push(`AI reply summary: ${String(aiReply).slice(0, 500)}`);
  return parts.join('\n').slice(0, 3500) || 'Farmer requested VEA review of PADP AI guidance.';
}
