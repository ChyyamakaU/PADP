import Joi from 'joi';

export const NAME_PATTERN = /^[A-Za-z\s'-]+$/;
export const NIGERIAN_PHONE_PATTERN = /^(?:\+234|0)[789][01]\d{8}$/;
export const VILLAGE_PATTERN = /^(?!\d+$)[A-Za-z0-9\s.,'-]+$/;
export const CROPS_PATTERN = /^(?=.*[A-Za-z])[A-Za-z0-9\s,/'&()-]+$/;
export const GROUP_PATTERN = /^(?!\d+$)[A-Za-z0-9\s.,'&()-]+$/;

export const VALID_GENDERS = ['Male', 'Female', 'Not Specified', 'Prefer not to say'];
export const CLIENT_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const clientUuidField = Joi.string()
  .trim()
  .pattern(CLIENT_UUID_PATTERN)
  .allow(null)
  .optional()
  .messages({
    'string.pattern.base': 'client_uuid must be a valid UUID generated on the device',
  });

const capturedAtField = Joi.string()
  .trim()
  .isoDate()
  .allow(null)
  .optional()
  .messages({
    'string.isoDate': 'captured_at must be a valid ISO 8601 timestamp',
  });

const fullNameField = Joi.string()
  .trim()
  .min(2)
  .max(100)
  .pattern(NAME_PATTERN)
  .required()
  .messages({
    'string.base': 'Full name must be text',
    'string.empty': 'Full name is required',
    'any.required': 'Full name is required',
    'string.min': 'Full name must be at least 2 characters',
    'string.max': 'Full name cannot exceed 100 characters',
    'string.pattern.base':
      'Name must contain only letters, spaces, hyphens, or apostrophes (no numbers)',
  });

const nigerianPhoneField = Joi.string()
  .trim()
  .replace(/[\s-]/g, '')
  .pattern(NIGERIAN_PHONE_PATTERN)
  .required()
  .messages({
    'string.base': 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)',
    'string.empty': 'Phone number is required',
    'any.required': 'Phone number is required',
    'string.pattern.base':
      'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)',
  });

const genderField = Joi.string()
  .trim()
  .valid(...VALID_GENDERS)
  .default('Not Specified')
  .messages({
    'any.only': 'Select a valid gender option (Female, Male, or Prefer not to say)',
  });

const primaryCropsField = Joi.string()
  .trim()
  .min(2)
  .max(300)
  .pattern(CROPS_PATTERN)
  .required()
  .messages({
    'string.base': 'Primary crop(s) must be text',
    'string.empty': 'Primary crop(s) are required',
    'any.required': 'Primary crop(s) are required',
    'string.min': 'Primary crop(s) must be at least 2 characters',
    'string.max': 'Primary crop(s) cannot exceed 300 characters',
    'string.pattern.base':
      'Enter valid crop names using letters and commas (cannot be numbers only or invalid symbols)',
  });

const farmSizeField = Joi.number()
  .positive()
  .max(10000)
  .empty('')
  .allow(null)
  .optional()
  .messages({
    'number.base': 'Farm size must be a valid number',
    'number.positive': 'Farm size must be greater than 0 hectares',
    'number.max': 'Farm size cannot exceed 10,000 hectares',
  });

const optionalPositiveId = (label) =>
  Joi.number()
    .integer()
    .positive()
    .empty('')
    .allow(null)
    .optional()
    .messages({
      'number.base': `Select a valid ${label}`,
      'number.integer': `Select a valid ${label}`,
      'number.positive': `Select a valid ${label}`,
    });

export const publicFarmerRegistrationSchema = Joi.object({
  full_name: fullNameField,
  phone_number: nigerianPhoneField,
  gender: genderField,
  zone_id: Joi.number()
    .integer()
    .positive()
    .empty('')
    .required()
    .messages({
      'number.base': 'Please select your agricultural zone',
      'number.integer': 'Please select a valid agricultural zone',
      'number.positive': 'Please select a valid agricultural zone',
      'any.required': 'Please select your agricultural zone',
    }),
  block_id: Joi.number()
    .integer()
    .positive()
    .empty('')
    .required()
    .messages({
      'number.base': 'Please select your LGA / extension block',
      'number.integer': 'Please select a valid LGA / extension block',
      'number.positive': 'Please select a valid LGA / extension block',
      'any.required': 'Please select your LGA / extension block',
    }),
  village_name: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .pattern(VILLAGE_PATTERN)
    .required()
    .messages({
      'string.base': 'Village or community name must be text',
      'string.empty': 'Village or community name is required',
      'any.required': 'Village or community name is required',
      'string.min': 'Village or community name must be at least 2 characters',
      'string.max': 'Village or community name cannot exceed 100 characters',
      'string.pattern.base':
        'Enter a valid village or community name (cannot be numbers only or invalid symbols)',
    }),
  primary_crop: primaryCropsField,
  farm_size_hectares: farmSizeField,
  consent_given: Joi.boolean()
    .valid(true)
    .required()
    .messages({
      'any.only': 'You must confirm NDPA 2023 consent to register with PADP',
      'any.required': 'You must confirm NDPA 2023 consent to register with PADP',
      'boolean.base': 'You must confirm NDPA 2023 consent to register with PADP',
    }),
  client_uuid: clientUuidField,
  captured_at: capturedAtField,
}).options({ abortEarly: false, stripUnknown: true });

export const officerFarmerRegistrationSchema = Joi.object({
  full_name: fullNameField,
  phone: nigerianPhoneField,
  gender: genderField,
  is_wia_member: Joi.boolean().default(false),
  farmer_group: Joi.string()
    .trim()
    .min(2)
    .max(150)
    .pattern(GROUP_PATTERN)
    .empty('')
    .allow(null)
    .optional()
    .messages({
      'string.min': 'Farmer group name must be at least 2 characters',
      'string.max': 'Farmer group name cannot exceed 150 characters',
      'string.pattern.base':
        'Enter a valid farmer group or cooperative name (cannot be numbers only or invalid symbols)',
    }),
  is_contact_farmer: Joi.boolean().default(false),
  zone_id: optionalPositiveId('agricultural zone'),
  block_id: optionalPositiveId('extension block'),
  cell_id: optionalPositiveId('extension cell'),
  village_id: optionalPositiveId('village'),
  village_name_text: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .pattern(VILLAGE_PATTERN)
    .empty('')
    .allow(null)
    .optional()
    .messages({
      'string.min': 'Village or community name must be at least 2 characters',
      'string.max': 'Village or community name cannot exceed 100 characters',
      'string.pattern.base':
        'Enter a valid village or community name (cannot be numbers only or invalid symbols)',
    }),
  primary_crops: primaryCropsField,
  farm_size_hectares: farmSizeField,
  client_uuid: clientUuidField,
  captured_at: capturedAtField,
}).options({ abortEarly: false, stripUnknown: true });

export function formatJoiFieldErrors(joiError) {
  const errors = {};
  for (const detail of joiError.details || []) {
    const fieldName = String(detail.path?.[0] || detail.context?.key || 'form');
    if (!errors[fieldName]) {
      errors[fieldName] = detail.message;
    }
  }
  return errors;
}

export function validateFarmerRegistration(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body ?? {});
    if (error) {
      return res.status(400).json({
        message: 'Please correct the highlighted registration fields.',
        errors: formatJoiFieldErrors(error),
      });
    }
    req.body = value;
    return next();
  };
}

export const validatePublicFarmerRegistration = validateFarmerRegistration(
  publicFarmerRegistrationSchema,
);

export const validateOfficerFarmerRegistration = validateFarmerRegistration(
  officerFarmerRegistrationSchema,
);
