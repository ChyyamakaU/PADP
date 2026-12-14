export const NAME_PATTERN = /^[A-Za-z\s'-]+$/;
export const NIGERIAN_PHONE_PATTERN = /^(?:\+234|0)[789][01]\d{8}$/;
export const VILLAGE_PATTERN = /^(?!\d+$)[A-Za-z0-9\s.,'-]+$/;
export const CROPS_PATTERN = /^(?=.*[A-Za-z])[A-Za-z0-9\s,/'&()-]+$/;
export const GROUP_PATTERN = /^(?!\d+$)[A-Za-z0-9\s.,'&()-]+$/;

export const VALID_GENDERS = ['Male', 'Female', 'Not Specified'];

export function normalizePhoneForValidation(value) {
  return String(value ?? '').trim().replace(/[\s-]/g, '');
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
  const compact = normalizePhoneForValidation(value);
  if (!compact) {
    return 'Phone number is required';
  }
  if (!NIGERIAN_PHONE_PATTERN.test(compact)) {
    return 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)';
  }
  return '';
}

export function validateGender(value) {
  if (!VALID_GENDERS.includes(value)) {
    return 'Select a valid gender option (Male, Female, or Not Specified)';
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

export function validateVillageName(value, { required = true } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? 'Village or community name is required' : '';
  }
  if (trimmed.length < 2) {
    return 'Village or community name must be at least 2 characters';
  }
  if (trimmed.length > 100) {
    return 'Village or community name cannot exceed 100 characters';
  }
  if (!VILLAGE_PATTERN.test(trimmed)) {
    return 'Enter a valid village or community name (cannot be numbers only or invalid symbols)';
  }
  return '';
}

export function validatePrimaryCrops(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return 'Primary crop(s) are required';
  }
  if (trimmed.length < 2) {
    return 'Primary crop(s) must be at least 2 characters';
  }
  if (trimmed.length > 300) {
    return 'Primary crop(s) cannot exceed 300 characters';
  }
  if (!CROPS_PATTERN.test(trimmed)) {
    return 'Enter valid crop names using letters and commas (cannot be numbers only or invalid symbols)';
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
  if (trimmed.length < 2) {
    return 'Farmer group name must be at least 2 characters';
  }
  if (trimmed.length > 150) {
    return 'Farmer group name cannot exceed 150 characters';
  }
  if (!GROUP_PATTERN.test(trimmed)) {
    return 'Enter a valid farmer group or cooperative name (cannot be numbers only or invalid symbols)';
  }
  return '';
}

export function validateConsent(value) {
  if (value !== true) {
    return 'You must confirm NDPA 2023 consent to register with PADP';
  }
  return '';
}

export function validatePublicRegistrationField(field, form, { zones = [], blocks = [] } = {}) {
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
      return validateOptionalIdSelection(form.block_id, blocks, 'LGA / extension block');
    case 'village_name':
      return validateVillageName(form.village_name, { required: true });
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
  const fields = [
    'full_name',
    'phone_number',
    'gender',
    'zone_id',
    'block_id',
    'village_name',
    'primary_crop',
    'farm_size_hectares',
    'consent_given',
  ];
  const errors = {};
  for (const field of fields) {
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
  { zones = [], blocks = [], cells = [], villages = [] } = {},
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
    case 'village_name_text':
      return validateVillageName(form.village_name_text, { required: false });
    default:
      return '';
  }
}

export function validateOfficerRegistrationForm(form, context = {}) {
  const fields = [
    'full_name',
    'phone',
    'gender',
    'primary_crops',
    'farm_size_hectares',
    'farmer_group',
    'zone_id',
    'block_id',
    'cell_id',
    'village_id',
    'village_name_text',
  ];
  const errors = {};
  for (const field of fields) {
    const message = validateOfficerRegistrationField(field, form, context);
    if (message) {
      errors[field] = message;
    }
  }
  return errors;
}
