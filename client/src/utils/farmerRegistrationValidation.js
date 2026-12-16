import {
  findOtherLgaForVillage,
  getVillagesForLga,
  validateVillageForLga,
} from '../data/plateauVillages.js';

export const NAME_PATTERN = /^[A-Za-z\s'-]+$/;
export const NIGERIAN_PHONE_PATTERN = /^(?:\+234|0)[789][01]\d{8}$/;
export const PHONE_ALLOWED_CHARS_PATTERN = /^\+?[0-9\s-]*$/;
export const VILLAGE_PATTERN = /^(?!\d+$)[A-Za-z0-9\s.,'-]+$/;
export const VILLAGE_ALLOWED_CHARS_PATTERN = /^[A-Za-z0-9\s.,'-]*$/;
export const CROPS_PATTERN = /^(?=.*[A-Za-z])[A-Za-z0-9\s,/'&()-]+$/;
export const CROPS_ALLOWED_CHARS_PATTERN = /^[A-Za-z0-9\s,/'&()-]*$/;
export const GROUP_PATTERN = /^(?!\d+$)[A-Za-z0-9\s.,'&()-]+$/;
export const GROUP_ALLOWED_CHARS_PATTERN = /^[A-Za-z0-9\s.,'&()-]*$/;

export const VALID_GENDERS = ['Female', 'Male', 'Prefer not to say'];

const BASE_INPUT_LAYOUT =
  'block min-h-[48px] w-full rounded-xl px-4 py-3 text-base transition disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-slate-500';

const VALID_INPUT_STYLE =
  'border border-stone-300 bg-white text-slate-900 placeholder:text-slate-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0';

const INVALID_INPUT_STYLE =
  'border-2 border-red-600 bg-red-50/60 text-red-950 placeholder:text-red-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0';

export function getRegistrationInputClass(isInvalid, marginClass = 'mt-1.5') {
  return `${BASE_INPUT_LAYOUT} ${marginClass} ${isInvalid ? INVALID_INPUT_STYLE : VALID_INPUT_STYLE}`;
}

export const PUBLIC_FIELD_ORDER = [
  'full_name',
  'phone_number',
  'zone_id',
  'block_id',
  'village_name',
  'gender',
  'primary_crop',
  'farm_size_hectares',
  'consent_given',
];

export const PUBLIC_FIELD_LABELS = {
  full_name: 'Full Name',
  phone_number: 'Phone Number',
  zone_id: 'Agricultural Zone',
  block_id: 'LGA / Extension Block',
  village_name: 'Village / Community',
  gender: 'Gender',
  primary_crop: 'Primary Crop(s)',
  farm_size_hectares: 'Farm Size',
  consent_given: 'NDPA 2023 Data Consent',
};

export const OFFICER_FIELD_ORDER = [
  'full_name',
  'phone',
  'gender',
  'farm_size_hectares',
  'primary_crops',
  'farmer_group',
  'zone_id',
  'block_id',
  'cell_id',
  'village_id',
  'village_name_text',
];

export const OFFICER_FIELD_LABELS = {
  full_name: 'Full Name',
  phone: 'Phone Number',
  gender: 'Gender',
  farm_size_hectares: 'Farm Size',
  primary_crops: 'Primary Crops',
  farmer_group: 'Farmer Group / Cooperative',
  zone_id: 'Zone',
  block_id: 'Block',
  cell_id: 'Cell',
  village_id: 'Village',
  village_name_text: 'Community / Village Name',
};

export function normalizePhoneForValidation(value) {
  return String(value ?? '').trim().replace(/[\s-]/g, '');
}

export function hasImmediateInvalidInput(field, value, context = {}) {
  const raw = String(value ?? '');
  const trimmed = raw.trim();

  if (!trimmed) {
    return false;
  }

  switch (field) {
    case 'full_name':
      return !NAME_PATTERN.test(raw);
    case 'phone_number':
    case 'phone': {
      if (!PHONE_ALLOWED_CHARS_PATTERN.test(trimmed)) {
        return true;
      }
      const compact = normalizePhoneForValidation(trimmed);
      if (compact.length > 14) {
        return true;
      }
      return false;
    }
    case 'village_name':
    case 'village_name_text': {
      if (!VILLAGE_ALLOWED_CHARS_PATTERN.test(raw) || /^\d{2,}$/.test(trimmed)) {
        return true;
      }
      const selectedLgaName = context.selectedLgaName || '';
      if (selectedLgaName) {
        const allowedVillages = getVillagesForLga(
          selectedLgaName,
          context.extraAllowedVillages || [],
        );
        const lowered = trimmed.toLowerCase();
        const hasPossibleMatch = allowedVillages.some((v) =>
          v.toLowerCase().includes(lowered),
        );
        if (!hasPossibleMatch) {
          return true;
        }
        if (findOtherLgaForVillage(trimmed, selectedLgaName)) {
          const exactInSelected = allowedVillages.some(
            (v) => v.toLowerCase() === lowered,
          );
          if (!exactInSelected) {
            return true;
          }
        }
      }
      return false;
    }
    case 'primary_crop':
    case 'primary_crops':
      return !CROPS_ALLOWED_CHARS_PATTERN.test(raw) || /^\d{2,}$/.test(trimmed);
    case 'farmer_group':
      return !GROUP_ALLOWED_CHARS_PATTERN.test(raw) || /^\d{2,}$/.test(trimmed);
    case 'farm_size_hectares': {
      const num = Number(trimmed);
      return Number.isNaN(num) || num < 0 || num > 10000;
    }
    default:
      return false;
  }
}

export function validateFullName(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return 'Full name is required';
  }
  if (!NAME_PATTERN.test(trimmed)) {
    return 'Name cannot contain numbers or special characters';
  }
  if (trimmed.length < 2) {
    return 'Full name must be at least 2 characters';
  }
  if (trimmed.length > 100) {
    return 'Full name cannot exceed 100 characters';
  }
  return '';
}

export function validateNigerianPhone(value) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return 'Phone number is required';
  }
  if (!PHONE_ALLOWED_CHARS_PATTERN.test(raw)) {
    return 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)';
  }
  const compact = normalizePhoneForValidation(raw);
  if (!NIGERIAN_PHONE_PATTERN.test(compact)) {
    return 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)';
  }
  return '';
}

export function validateGender(value) {
  if (!value) {
    return 'Please select your gender';
  }
  if (!VALID_GENDERS.includes(value)) {
    return 'Select a valid gender option (Female, Male, or Prefer not to say)';
  }
  return '';
}

export function validateZoneSelection(value, zones = []) {
  if (value === '' || value === null || value === undefined) {
    return 'Please select your agricultural zone';
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return 'Please select a valid agricultural zone';
  }
  if (zones.length > 0 && !zones.some((z) => Number(z.id) === num)) {
    return 'Please select a valid agricultural zone';
  }
  return '';
}

export function validateRequiredBlockSelection(value, blocks = []) {
  if (value === '' || value === null || value === undefined) {
    return 'Please select your LGA / extension block';
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return 'Select a valid LGA / extension block';
  }
  if (blocks.length > 0 && !blocks.some((b) => Number(b.id) === num)) {
    return 'Select a valid LGA / extension block';
  }
  return '';
}

export function validateOptionalIdSelection(value, items = [], label = 'option') {
  if (value === '' || value === null || value === undefined) {
    return '';
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return `Select a valid ${label}`;
  }
  if (items.length > 0 && !items.some((item) => Number(item.id) === num)) {
    return `Select a valid ${label}`;
  }
  return '';
}

export function validateVillageName(
  value,
  { required = true, selectedLgaName = '', extraAllowedVillages = [] } = {},
) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? 'Village or community name is required' : '';
  }
  if (!VILLAGE_PATTERN.test(trimmed)) {
    return 'Enter a valid village or community name (cannot be numbers only or invalid symbols)';
  }
  if (trimmed.length < 2) {
    return 'Village or community name must be at least 2 characters';
  }
  if (trimmed.length > 100) {
    return 'Village or community name cannot exceed 100 characters';
  }
  if (selectedLgaName) {
    const lgaCheck = validateVillageForLga(trimmed, selectedLgaName, extraAllowedVillages);
    if (!lgaCheck.valid) {
      return lgaCheck.error;
    }
  }
  return '';
}

export function validatePrimaryCrops(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return 'Primary crop(s) are required';
  }
  if (!CROPS_PATTERN.test(trimmed)) {
    return 'Enter valid crop names using letters and commas (cannot be numbers only or invalid symbols)';
  }
  if (trimmed.length < 2) {
    return 'Primary crop(s) must be at least 2 characters';
  }
  if (trimmed.length > 300) {
    return 'Primary crop(s) cannot exceed 300 characters';
  }
  return '';
}

export function validateFarmSize(value) {
  if (value === '' || value === null || value === undefined) {
    return '';
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return 'Farm size must be a valid number';
  }
  if (num <= 0) {
    return 'Farm size must be greater than 0 hectares';
  }
  if (num > 10000) {
    return 'Farm size cannot exceed 10,000 hectares';
  }
  return '';
}

export function validateFarmerGroup(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  if (!GROUP_PATTERN.test(trimmed)) {
    return 'Enter a valid farmer group or cooperative name (cannot be numbers only or invalid symbols)';
  }
  if (trimmed.length < 2) {
    return 'Farmer group name must be at least 2 characters';
  }
  if (trimmed.length > 150) {
    return 'Farmer group name cannot exceed 150 characters';
  }
  return '';
}

export function validateConsent(value) {
  if (value !== true) {
    return 'You must confirm NDPA 2023 consent to register with PADP';
  }
  return '';
}

export function validatePublicRegistrationField(
  field,
  form,
  { zones = [], blocks = [], selectedLgaName = '', extraAllowedVillages = [] } = {},
) {
  switch (field) {
    case 'full_name':
      return validateFullName(form.full_name);
    case 'phone_number':
      return validateNigerianPhone(form.phone_number);
    case 'gender':
      return validateGender(form.gender);
    case 'zone_id':
      return validateZoneSelection(form.zone_id, zones);
    case 'block_id':
      return validateRequiredBlockSelection(form.block_id, blocks);
    case 'village_name': {
      if (!form.block_id) {
        return 'Please select an LGA / Block first';
      }
      const matchedBlock = blocks.find((b) => String(b.id) === String(form.block_id));
      const lgaName = selectedLgaName || matchedBlock?.lga || matchedBlock?.name || '';
      const dbVillages =
        extraAllowedVillages.length > 0 ? extraAllowedVillages : matchedBlock?.villages || [];
      return validateVillageName(form.village_name, {
        required: true,
        selectedLgaName: lgaName,
        extraAllowedVillages: dbVillages,
      });
    }
    case 'primary_crop':
      return validatePrimaryCrops(form.primary_crop);
    case 'farm_size_hectares':
      return validateFarmSize(form.farm_size_hectares);
    case 'consent_given':
      return validateConsent(form.consent_given);
    default:
      return '';
  }
}

export function validatePublicRegistrationForm(form, context = {}) {
  const errors = {};
  for (const field of PUBLIC_FIELD_ORDER) {
    const message = validatePublicRegistrationField(field, form, context);
    if (message) {
      errors[field] = message;
    }
  }
  return errors;
}

export function validateOfficerRegistrationField(
  field,
  form,
  {
    zones = [],
    blocks = [],
    cells = [],
    villages = [],
    selectedLgaName = '',
    extraAllowedVillages = [],
  } = {},
) {
  switch (field) {
    case 'full_name':
      return validateFullName(form.full_name);
    case 'phone':
      return validateNigerianPhone(form.phone);
    case 'gender':
      return validateGender(form.gender);
    case 'primary_crops':
      return validatePrimaryCrops(form.primary_crops);
    case 'farm_size_hectares':
      return validateFarmSize(form.farm_size_hectares);
    case 'farmer_group':
      return validateFarmerGroup(form.farmer_group);
    case 'zone_id':
      return validateZoneSelection(form.zone_id, zones);
    case 'block_id':
      return validateOptionalIdSelection(form.block_id, blocks, 'extension block');
    case 'cell_id':
      return validateOptionalIdSelection(form.cell_id, cells, 'extension cell');
    case 'village_id':
      return validateOptionalIdSelection(form.village_id, villages, 'village');
    case 'village_name_text': {
      const trimmed = String(form.village_name_text ?? '').trim();
      if (!trimmed) {
        return '';
      }
      if (!form.block_id) {
        return 'Please select an LGA / Block first';
      }
      const matchedBlock = blocks.find((b) => String(b.id) === String(form.block_id));
      const lgaName = selectedLgaName || matchedBlock?.lga || matchedBlock?.name || '';
      return validateVillageName(form.village_name_text, {
        required: false,
        selectedLgaName: lgaName,
        extraAllowedVillages,
      });
    }
    default:
      return '';
  }
}

export function validateOfficerRegistrationForm(form, context = {}) {
  const errors = {};
  for (const field of OFFICER_FIELD_ORDER) {
    const message = validateOfficerRegistrationField(field, form, context);
    if (message) {
      errors[field] = message;
    }
  }
  return errors;
}

export function extractServerFieldErrors(err) {
  const raw = err?.errors || err?.response?.data?.errors || err?.data?.errors;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const normalized = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string' && value.trim()) {
      normalized[key] = value.trim();
    } else if (Array.isArray(value) && value.length > 0) {
      normalized[key] = String(value[0]);
    }
  }
  return normalized;
}

export function formatValidationBannerMessage(
  errors,
  fieldLabels = {},
  fieldOrder = [],
  fallback = 'Please correct the highlighted registration fields.',
) {
  const keys = Object.keys(errors || {});
  if (keys.length === 0) {
    return fallback;
  }

  const orderedKeys = [
    ...fieldOrder.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !fieldOrder.includes(k)),
  ];

  if (orderedKeys.length === 1) {
    const onlyKey = orderedKeys[0];
    const label = fieldLabels[onlyKey] || onlyKey.replace(/_/g, ' ');
    return `Please fix ${label}: ${errors[onlyKey]}`;
  }

  const labels = orderedKeys.map((k) => fieldLabels[k] || k.replace(/_/g, ' '));
  return `Please fix the following fields: ${labels.join(', ')}.`;
}

export function focusFirstInvalidField(errors, fieldIdMap = {}, fieldOrder = []) {
  if (typeof document === 'undefined' || !errors) {
    return;
  }
  const keys = Object.keys(errors);
  if (keys.length === 0) {
    return;
  }
  const firstKey = fieldOrder.find((k) => keys.includes(k)) || keys[0];
  const elementId = fieldIdMap[firstKey];
  if (!elementId) {
    return;
  }

  window.requestAnimationFrame(() => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    }
  });
}
