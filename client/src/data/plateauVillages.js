export const PLATEAU_ZONES_LGAS = Object.freeze({
  'Northern Zone': [
    'Jos North',
    'Jos South',
    'Jos East',
    'Bassa',
    'Riyom',
    'Barkin Ladi',
  ],
  'Central Zone': ['Mangu', 'Bokkos', 'Pankshin', 'Kanke', 'Kanam'],
  'Southern Zone': [
    'Langtang North',
    'Langtang South',
    'Mikang',
    "Qua'an Pan",
    'Shendam',
    'Wase',
  ],
});

export const PLATEAU_LGA_VILLAGES = Object.freeze({
  // Northern Zone
  'Jos North': [
    'Naraguta',
    'Tudun Wada',
    'Kabong',
    'Jenta Adamu',
    'Angwan Rogo',
    'Lamingo',
    'Babale',
    'Dong',
    'Jishe',
    'Mazah',
    'Rafin Pa',
    'Rikkos',
    'Tina Junction',
    'Ali Kazaure',
  ],
  'Jos South': [
    'Bukuru',
    'Du',
    'Gyel',
    'Kuru',
    'Vwang',
    'Zawan',
    'Shen',
    'Vom',
    'Rayfield',
    'Chwelnyap',
    'Sabon Gidan Danyaya',
    'Turu',
  ],
  'Jos East': [
    'Angware',
    'Fobur',
    'Federe',
    'Maigemu',
    'Shere',
    'Fursum',
    'Jarawa',
    'Maijuju',
    'Rizek',
  ],
  Bassa: [
    'Rukuba',
    'Miango',
    'Jengre',
    'Pengana',
    'Amo',
    'Buji',
    'Kwall',
    'Kishika',
    'Mafara',
    'Zagun',
    'Binchi',
  ],
  Riyom: [
    'Riyom',
    'Ganawuri',
    'Bachit',
    'Hoss',
    'Jol',
    'Kwi',
    'Rahoss',
    'Sopp',
    'Tahoss',
    'Wereng',
    'Attakar',
    'Danwal',
  ],
  'Barkin Ladi': [
    'Barkin Ladi',
    'Gwol',
    'Heipang',
    'Foron',
    'Gashish',
    'Ropp',
    'Fan',
    'Dorowa Babuje',
    'Bisichi',
    'Kakuruk',
    'Kassa',
    'Mararaban Foron',
    'Sho',
    'Ex-Lands',
  ],

  // Central Zone
  Mangu: [
    'Mangu',
    'Gindiri',
    'Kerang',
    'Ampang West',
    'Kombun',
    'Panyam',
    'Pushit',
    'Mangun',
    'Langai',
    'Jannaret',
    'Chanso',
    'Halle',
    'Sabon Layi',
    'Bungha',
    'Bwai',
  ],
  Bokkos: [
    'Bokkos',
    'Daffo',
    'Sha',
    'Mushere',
    'Richa',
    'Kamwai',
    'Manguna',
    'Toff',
    'Butura',
    'Horop',
    'Maihakorin Gold',
    'Tangur',
  ],
  Pankshin: [
    'Pankshin',
    'Wokkos',
    'Chip',
    'Fier',
    'Kadung',
    'Lankan',
    'Nyelleng',
    'Tambes',
    'Vel',
    'Amper',
    'Jing',
    'Dokpai',
    'Bet',
  ],
  Kanke: [
    'Kwal',
    'Amper',
    'Kabwir',
    'Dawaki',
    'Garram',
    'Ampang East',
    'Nemel',
    'Seri',
    'Shiwer',
    'Tabulung',
  ],
  Kanam: [
    'Dengi',
    'Gagdi',
    'Garga',
    'Kantana',
    'Dugub',
    'Gumsher',
    'Jarmai',
    'Kyamsar',
    'Munbutbo',
    'Namaran',
    'Birbyang',
  ],

  // Southern Zone
  'Langtang North': [
    'Langtang',
    'Gazum',
    'Pil-Gani',
    'Zamko',
    'Bwarat',
    'Dadur',
    'Funyallang',
    'Kuffen',
    'Kwanpe',
    'Pishe',
    'Reak',
  ],
  'Langtang South': [
    'Mabudi',
    'Dadin Kowa',
    'Sabon Gida',
    'Turaki',
    'Lashel',
    'Timbol',
    'Fajul',
    'Gamakai',
    'Talwang',
  ],
  Mikang: [
    'Tunkus',
    'Garkawa',
    'Piapung',
    'Koenoem',
    'Montol',
    'Baltip',
    'Lalin',
    'Zomo',
  ],
  "Qua'an Pan": [
    "Ba'ap",
    'Doemak',
    'Kwalla',
    'Kwang',
    'Namu',
    'Bwall',
    'Dokan Kasuwa',
    'Kurgwi',
    'Lardang',
    'Pandam',
  ],
  Shendam: [
    'Shendam',
    'Yelwa',
    'Kalong',
    'Shimankar',
    'Nshar',
    'Poeship',
    'Ajikamai',
    'Derteng',
    'Kuka',
    'Pangshom',
  ],
  Wase: [
    'Wase',
    'Bashar',
    'Kadarko',
    'Lamba',
    'Mavo',
    'Kampani Zurak',
    'Gimbi',
    'Nyalum',
    'Saluwe',
    'Yola Wakat',
  ],
});

function normalizeLookupText(value) {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeLgaName(rawName) {
  if (!rawName) return '';
  return normalizeLookupText(rawName)
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+(local government area|extension block|lga|block)$/i, '')
    .trim()
    .replace(/\s+/g, ' ');
}

const LGA_KEY_BY_NORMALIZED = new Map();
for (const lgaName of Object.keys(PLATEAU_LGA_VILLAGES)) {
  const norm = normalizeLgaName(lgaName);
  LGA_KEY_BY_NORMALIZED.set(norm, lgaName);
  const noApos = norm.replace(/'/g, '');
  if (noApos !== norm) {
    LGA_KEY_BY_NORMALIZED.set(noApos, lgaName);
  }
}

export function resolveCanonicalLgaName(rawName) {
  const norm = normalizeLgaName(rawName);
  if (!norm) return '';
  return (
    LGA_KEY_BY_NORMALIZED.get(norm) ||
    LGA_KEY_BY_NORMALIZED.get(norm.replace(/'/g, '')) ||
    String(rawName ?? '')
      .trim()
      .replace(/\s+(local government area|extension block|lga|block)$/i, '')
      .trim()
  );
}

export function formatLgaDisplayName(rawName) {
  const canonical = resolveCanonicalLgaName(rawName);
  if (!canonical) return 'selected LGA';
  return /\blga$/i.test(canonical) ? canonical : `${canonical} LGA`;
}

export function getVillagesForLga(selectedLgaName, extraAllowedVillages = []) {
  const canonicalLga = resolveCanonicalLgaName(selectedLgaName);
  const directoryList = PLATEAU_LGA_VILLAGES[canonicalLga] || [];

  const seen = new Set();
  const merged = [];

  for (const item of [...directoryList, ...(extraAllowedVillages || [])]) {
    const clean = String(item ?? '').trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = normalizeLookupText(clean);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(clean);
    }
  }

  return merged;
}

export function findOtherLgaForVillage(villageInput, excludedLgaName = '') {
  const targetKey = normalizeLookupText(villageInput);
  if (!targetKey) return null;
  const targetNoApos = targetKey.replace(/'/g, '');
  const excludedCanonical = resolveCanonicalLgaName(excludedLgaName);

  for (const [lgaName, villages] of Object.entries(PLATEAU_LGA_VILLAGES)) {
    if (excludedCanonical && lgaName === excludedCanonical) {
      continue;
    }
    for (const v of villages) {
      const vKey = normalizeLookupText(v);
      if (vKey === targetKey || vKey.replace(/'/g, '') === targetNoApos) {
        return { lgaName, canonicalName: v };
      }
    }
  }

  return null;
}

export function validateVillageForLga(
  villageInput,
  selectedLgaName,
  extraAllowedVillages = [],
) {
  const trimmed = String(villageInput ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return { valid: false, error: 'Village or community name is required' };
  }

  const canonicalLga = resolveCanonicalLgaName(selectedLgaName);
  if (!canonicalLga) {
    return { valid: false, error: 'Please select an LGA / Block first' };
  }

  const allowedVillages = getVillagesForLga(canonicalLga, extraAllowedVillages);
  const inputKey = normalizeLookupText(trimmed);
  const inputNoApos = inputKey.replace(/'/g, '');

  for (const allowed of allowedVillages) {
    const allowedKey = normalizeLookupText(allowed);
    if (allowedKey === inputKey || allowedKey.replace(/'/g, '') === inputNoApos) {
      return { valid: true, canonicalName: allowed };
    }
  }

  const lgaLabel = formatLgaDisplayName(canonicalLga);
  const otherMatch = findOtherLgaForVillage(trimmed, canonicalLga);
  if (otherMatch) {
    return {
      valid: false,
      otherLga: otherMatch.lgaName,
      error: `"${otherMatch.canonicalName}" belongs to ${otherMatch.lgaName} LGA, not ${lgaLabel}. Please choose a community within ${lgaLabel}.`,
    };
  }

  return {
    valid: false,
    error: `"${trimmed}" is not a recognized village or community in ${lgaLabel}. Please select a valid community from the list.`,
  };
}
