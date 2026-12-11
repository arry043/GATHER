import { z } from 'zod';

export const REGISTRATION_FIELD_TYPES = [
  'SHORT_TEXT',
  'LONG_TEXT',
  'EMAIL',
  'PHONE',
  'NUMBER',
  'SINGLE_CHOICE',
  'MULTIPLE_CHOICE',
  'DROPDOWN',
  'CHECKBOX',
  'RADIO',
  'DATE',
  'TIME',
  'FILE',
] as const;

export type RegistrationFieldType = (typeof REGISTRATION_FIELD_TYPES)[number];

export const CHOICE_FIELD_TYPES = new Set<RegistrationFieldType>([
  'SINGLE_CHOICE',
  'MULTIPLE_CHOICE',
  'DROPDOWN',
  'RADIO',
  'CHECKBOX',
]);

export const fieldValidationRulesSchema = z.object({
  minLength: z.number().int().min(0).max(10000).optional(),
  maxLength: z.number().int().min(1).max(10000).optional(),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  allowedMimeTypes: z.array(z.string()).max(10).optional(),
  maxSizeBytes: z
    .number()
    .int()
    .min(1024)
    .max(10 * 1024 * 1024)
    .optional(),
  customErrorMessage: z.string().trim().max(240).optional(),
});

export type FieldValidationRules = z.infer<typeof fieldValidationRulesSchema>;

export const fieldOptionInputSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1, 'Option label is required').max(160),
  value: z.string().trim().min(1).max(160).optional(),
});

export interface RegistrationFieldOptionDto {
  id: string;
  label: string;
  value: string;
  position: number;
}

export interface RegistrationFieldDto {
  id: string;
  formId: string;
  type: RegistrationFieldType;
  label: string;
  description: string | null;
  placeholder: string | null;
  required: boolean;
  visible: boolean;
  defaultValue: string | null;
  position: number;
  validationRules: FieldValidationRules;
  options: RegistrationFieldOptionDto[];
  createdAt: string;
  updatedAt: string;
}

export interface RegistrationFormDto {
  id: string;
  eventId: string;
  organizationId: string;
  title: string;
  description: string | null;
  fields: RegistrationFieldDto[];
  createdAt: string;
  updatedAt: string;
}

export const updateFormSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
});

export const createFormFieldSchema = z.object({
  type: z.enum(REGISTRATION_FIELD_TYPES),
  label: z.string().trim().min(1, 'Field label is required').max(160).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  placeholder: z.string().trim().max(160).nullable().optional(),
  required: z.boolean().optional(),
  visible: z.boolean().optional(),
  defaultValue: z.string().trim().max(300).nullable().optional(),
  validationRules: fieldValidationRulesSchema.optional(),
  options: z.array(fieldOptionInputSchema).max(50).optional(),
});

export const updateFormFieldSchema = z.object({
  label: z.string().trim().min(1, 'Field label is required').max(160).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  placeholder: z.string().trim().max(160).nullable().optional(),
  required: z.boolean().optional(),
  visible: z.boolean().optional(),
  defaultValue: z.string().trim().max(300).nullable().optional(),
  validationRules: fieldValidationRulesSchema.optional(),
  options: z.array(fieldOptionInputSchema).max(50).optional(),
});

export const reorderFormFieldsSchema = z.object({
  fieldIds: z.array(z.string().uuid()).min(1),
});

export type UpdateFormInput = z.infer<typeof updateFormSchema>;
export type CreateFormFieldInput = z.infer<typeof createFormFieldSchema>;
export type UpdateFormFieldInput = z.infer<typeof updateFormFieldSchema>;
export type ReorderFormFieldsInput = z.infer<typeof reorderFormFieldsSchema>;

export interface FieldTypeDefinition {
  type: RegistrationFieldType;
  label: string;
  description: string;
  supportsOptions: boolean;
  supportedProperties: Array<
    'placeholder' | 'defaultValue' | 'minLength' | 'maxLength' | 'minValue' | 'maxValue' | 'file'
  >;
  defaultConfig: {
    label: string;
    placeholder: string | null;
    description: string | null;
    required: boolean;
    validationRules: FieldValidationRules;
    defaultOptions?: string[];
  };
}

export const FIELD_REGISTRY: Record<RegistrationFieldType, FieldTypeDefinition> = {
  SHORT_TEXT: {
    type: 'SHORT_TEXT',
    label: 'Short text',
    description: 'Single-line text input for names, organizations, or titles.',
    supportsOptions: false,
    supportedProperties: ['placeholder', 'defaultValue', 'minLength', 'maxLength'],
    defaultConfig: {
      label: 'Short answer',
      placeholder: 'Enter your answer',
      description: null,
      required: false,
      validationRules: { maxLength: 200 },
    },
  },
  LONG_TEXT: {
    type: 'LONG_TEXT',
    label: 'Long text',
    description: 'Multi-line text area for bios or detailed responses.',
    supportsOptions: false,
    supportedProperties: ['placeholder', 'defaultValue', 'minLength', 'maxLength'],
    defaultConfig: {
      label: 'Detailed response',
      placeholder: 'Write your response…',
      description: null,
      required: false,
      validationRules: { maxLength: 2000 },
    },
  },
  EMAIL: {
    type: 'EMAIL',
    label: 'Email',
    description: 'Validated email address input.',
    supportsOptions: false,
    supportedProperties: ['placeholder', 'defaultValue'],
    defaultConfig: {
      label: 'Email address',
      placeholder: 'name@example.org',
      description: null,
      required: true,
      validationRules: {},
    },
  },
  PHONE: {
    type: 'PHONE',
    label: 'Phone',
    description: 'Validated telephone number input.',
    supportsOptions: false,
    supportedProperties: ['placeholder', 'defaultValue'],
    defaultConfig: {
      label: 'Phone number',
      placeholder: '+1 (415) 555-0192',
      description: null,
      required: false,
      validationRules: {},
    },
  },
  NUMBER: {
    type: 'NUMBER',
    label: 'Number',
    description: 'Numeric input with optional min/max bounds.',
    supportsOptions: false,
    supportedProperties: ['placeholder', 'defaultValue', 'minValue', 'maxValue'],
    defaultConfig: {
      label: 'Number',
      placeholder: '0',
      description: null,
      required: false,
      validationRules: {},
    },
  },
  SINGLE_CHOICE: {
    type: 'SINGLE_CHOICE',
    label: 'Single choice',
    description: 'Select one option from a list.',
    supportsOptions: true,
    supportedProperties: ['defaultValue'],
    defaultConfig: {
      label: 'Single choice',
      placeholder: null,
      description: null,
      required: false,
      validationRules: {},
      defaultOptions: ['Option 1', 'Option 2'],
    },
  },
  MULTIPLE_CHOICE: {
    type: 'MULTIPLE_CHOICE',
    label: 'Multiple choice',
    description: 'Select one or more options from a list.',
    supportsOptions: true,
    supportedProperties: [],
    defaultConfig: {
      label: 'Multiple choice',
      placeholder: null,
      description: null,
      required: false,
      validationRules: {},
      defaultOptions: ['Choice A', 'Choice B'],
    },
  },
  DROPDOWN: {
    type: 'DROPDOWN',
    label: 'Dropdown',
    description: 'Compact select menu for choosing one option.',
    supportsOptions: true,
    supportedProperties: ['placeholder', 'defaultValue'],
    defaultConfig: {
      label: 'Select option',
      placeholder: 'Choose an option…',
      description: null,
      required: false,
      validationRules: {},
      defaultOptions: ['Option 1', 'Option 2'],
    },
  },
  CHECKBOX: {
    type: 'CHECKBOX',
    label: 'Checkbox',
    description: 'Checkbox agreement or multi-select checklist.',
    supportsOptions: true,
    supportedProperties: [],
    defaultConfig: {
      label: 'Confirmation',
      placeholder: null,
      description: null,
      required: false,
      validationRules: {},
      defaultOptions: ['I agree'],
    },
  },
  RADIO: {
    type: 'RADIO',
    label: 'Radio group',
    description: 'Visible radio buttons for selecting one option.',
    supportsOptions: true,
    supportedProperties: ['defaultValue'],
    defaultConfig: {
      label: 'Choose one',
      placeholder: null,
      description: null,
      required: false,
      validationRules: {},
      defaultOptions: ['Option A', 'Option B'],
    },
  },
  DATE: {
    type: 'DATE',
    label: 'Date',
    description: 'Calendar date picker.',
    supportsOptions: false,
    supportedProperties: ['defaultValue'],
    defaultConfig: {
      label: 'Date',
      placeholder: null,
      description: null,
      required: false,
      validationRules: {},
    },
  },
  TIME: {
    type: 'TIME',
    label: 'Time',
    description: 'Time of day selector.',
    supportsOptions: false,
    supportedProperties: ['defaultValue'],
    defaultConfig: {
      label: 'Time',
      placeholder: null,
      description: null,
      required: false,
      validationRules: {},
    },
  },
  FILE: {
    type: 'FILE',
    label: 'File upload',
    description: 'Secure document or image upload (PDF, PNG, JPEG, WebP).',
    supportsOptions: false,
    supportedProperties: ['file'],
    defaultConfig: {
      label: 'Attachment',
      placeholder: null,
      description: 'Accepted: PDF, PNG, JPEG, WebP (max 5 MB).',
      required: false,
      validationRules: {
        allowedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'],
        maxSizeBytes: 5 * 1024 * 1024,
      },
    },
  },
};

export type FormResponseValue = string | string[] | boolean | null;

export interface FormValidationError {
  fieldId: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s().-]{6,22}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateFormSubmission(
  fields: RegistrationFieldDto[],
  responses: Record<string, FormResponseValue>,
): {
  valid: boolean;
  errors: FormValidationError[];
  normalized: Record<string, FormResponseValue>;
} {
  const errors: FormValidationError[] = [];
  const normalized: Record<string, FormResponseValue> = {};
  const visibleFields = fields.filter((f) => f.visible);
  const validFieldIds = new Set(visibleFields.map((f) => f.id));

  for (const submittedKey of Object.keys(responses)) {
    if (!validFieldIds.has(submittedKey)) {
      errors.push({
        fieldId: submittedKey,
        message: 'Unknown or hidden form field submitted',
      });
    }
  }

  for (const field of visibleFields) {
    const raw = responses[field.id];
    const customMsg = field.validationRules?.customErrorMessage;

    const isEmpty =
      raw === undefined ||
      raw === null ||
      raw === '' ||
      (Array.isArray(raw) && raw.length === 0) ||
      (field.type === 'CHECKBOX' && field.options.length <= 1 && raw === false);

    if (isEmpty) {
      if (field.required) {
        errors.push({
          fieldId: field.id,
          message: customMsg || `${field.label} is required`,
        });
      } else {
        normalized[field.id] = null;
      }
      continue;
    }

    switch (field.type) {
      case 'SHORT_TEXT':
      case 'LONG_TEXT': {
        if (typeof raw !== 'string') {
          errors.push({ fieldId: field.id, message: customMsg || `${field.label} must be text` });
          break;
        }
        const trimmed = raw.trim();
        if (field.required && trimmed.length === 0) {
          errors.push({ fieldId: field.id, message: customMsg || `${field.label} is required` });
          break;
        }
        const minLen = field.validationRules?.minLength;
        const maxLen = field.validationRules?.maxLength;
        if (minLen !== undefined && trimmed.length < minLen) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `${field.label} must be at least ${minLen} characters`,
          });
          break;
        }
        if (maxLen !== undefined && trimmed.length > maxLen) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `${field.label} must be at most ${maxLen} characters`,
          });
          break;
        }
        normalized[field.id] = trimmed;
        break;
      }

      case 'EMAIL': {
        if (typeof raw !== 'string' || !EMAIL_REGEX.test(raw.trim())) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Enter a valid email address for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = raw.trim().toLowerCase();
        break;
      }

      case 'PHONE': {
        if (typeof raw !== 'string' || !PHONE_REGEX.test(raw.trim())) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Enter a valid phone number for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = raw.trim();
        break;
      }

      case 'NUMBER': {
        const num = typeof raw === 'number' ? raw : Number(raw);
        if (typeof raw === 'boolean' || Number.isNaN(num) || !Number.isFinite(num)) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `${field.label} must be a valid number`,
          });
          break;
        }
        const minVal = field.validationRules?.minValue;
        const maxVal = field.validationRules?.maxValue;
        if (minVal !== undefined && num < minVal) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `${field.label} must be at least ${minVal}`,
          });
          break;
        }
        if (maxVal !== undefined && num > maxVal) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `${field.label} must be at most ${maxVal}`,
          });
          break;
        }
        normalized[field.id] = String(num);
        break;
      }

      case 'DROPDOWN':
      case 'RADIO':
      case 'SINGLE_CHOICE': {
        if (typeof raw !== 'string') {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Invalid selection for ${field.label}`,
          });
          break;
        }
        const allowed = new Set(field.options.map((o) => o.value));
        if (!allowed.has(raw)) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Invalid option for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = raw;
        break;
      }

      case 'MULTIPLE_CHOICE': {
        const arr = Array.isArray(raw) ? raw : [String(raw)];
        const allowed = new Set(field.options.map((o) => o.value));
        if (arr.some((v) => typeof v !== 'string' || !allowed.has(v))) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Invalid option for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = arr;
        break;
      }

      case 'CHECKBOX': {
        if (field.options.length > 1) {
          const arr = Array.isArray(raw) ? raw : [String(raw)];
          const allowed = new Set(field.options.map((o) => o.value));
          if (arr.some((v) => typeof v !== 'string' || !allowed.has(v))) {
            errors.push({
              fieldId: field.id,
              message: customMsg || `Invalid option for ${field.label}`,
            });
            break;
          }
          normalized[field.id] = arr;
        } else {
          const checked = raw === true || raw === 'true' || (Array.isArray(raw) && raw.length > 0);
          if (field.required && !checked) {
            errors.push({ fieldId: field.id, message: customMsg || `${field.label} is required` });
            break;
          }
          normalized[field.id] = checked;
        }
        break;
      }

      case 'DATE': {
        if (typeof raw !== 'string' || !DATE_REGEX.test(raw.trim())) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Enter a valid date (YYYY-MM-DD) for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = raw.trim();
        break;
      }

      case 'TIME': {
        if (typeof raw !== 'string' || !TIME_REGEX.test(raw.trim())) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Enter a valid time (HH:MM) for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = raw.trim();
        break;
      }

      case 'FILE': {
        if (typeof raw !== 'string' || raw.trim().length === 0) {
          errors.push({
            fieldId: field.id,
            message: customMsg || `Upload a valid file for ${field.label}`,
          });
          break;
        }
        normalized[field.id] = raw.trim();
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors, normalized };
}
