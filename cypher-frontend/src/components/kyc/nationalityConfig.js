/**
 * nationalityConfig.js — Maps ISO-3166-1 alpha-2 country codes to ID document config.
 *
 * type: 'NATIONAL_ID' — a single national ID number field
 *       'MULTI'       — user must choose between PASSPORT and DRIVER_LICENSE
 */

const CONFIGS = {
  EG: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '14 digits',
    maxLength: 14,
    validate: (v) => /^\d{14}$/.test(v) ? null : 'Must be exactly 14 digits',
  },
  SA: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '10 digits starting with 1 or 2',
    maxLength: 10,
    validate: (v) => /^[12]\d{9}$/.test(v) ? null : 'Must be 10 digits starting with 1 or 2',
  },
  AE: {
    type: 'NATIONAL_ID',
    label: 'Emirates ID',
    hint: '784-XXXX-XXXXXXX-X',
    maxLength: 18,
    autoFormat: (raw) => {
      const digits = raw.replace(/\D/g, '');
      if (digits.length <= 3) return digits;
      if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
      if (digits.length <= 14) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
      return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 14)}-${digits.slice(14, 15)}`;
    },
    validate: (v) => /^784-\d{4}-\d{7}-\d$/.test(v) ? null : 'Format: 784-XXXX-XXXXXXX-X',
  },
  JO: {
    type: 'NATIONAL_ID',
    label: 'National Number',
    hint: '10 digits',
    maxLength: 10,
    validate: (v) => /^\d{10}$/.test(v) ? null : 'Must be exactly 10 digits',
  },
  KW: {
    type: 'NATIONAL_ID',
    label: 'Civil ID Number',
    hint: '12 digits',
    maxLength: 12,
    validate: (v) => /^\d{12}$/.test(v) ? null : 'Must be exactly 12 digits',
  },
  BH: {
    type: 'NATIONAL_ID',
    label: 'CPR Number',
    hint: '9 digits',
    maxLength: 9,
    validate: (v) => /^\d{9}$/.test(v) ? null : 'Must be exactly 9 digits',
  },
  QA: {
    type: 'NATIONAL_ID',
    label: 'QID Number',
    hint: '11 digits',
    maxLength: 11,
    validate: (v) => /^\d{11}$/.test(v) ? null : 'Must be exactly 11 digits',
  },
  OM: {
    type: 'NATIONAL_ID',
    label: 'Civil ID Number',
    hint: '8 digits',
    maxLength: 8,
    validate: (v) => /^\d{8}$/.test(v) ? null : 'Must be exactly 8 digits',
  },
  IQ: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '12 digits',
    maxLength: 12,
    validate: (v) => /^\d{12}$/.test(v) ? null : 'Must be exactly 12 digits',
  },
  LB: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: 'Up to 12 characters',
    maxLength: 12,
    validate: (v) => v.trim().length >= 4 ? null : 'Enter a valid ID number',
  },
  SY: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '11 digits',
    maxLength: 11,
    validate: (v) => /^\d{11}$/.test(v) ? null : 'Must be exactly 11 digits',
  },
  PS: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '9 digits',
    maxLength: 9,
    validate: (v) => /^\d{9}$/.test(v) ? null : 'Must be exactly 9 digits',
  },
  MA: {
    type: 'NATIONAL_ID',
    label: 'CIN Number',
    hint: 'e.g. AB123456',
    maxLength: 10,
    validate: (v) => /^[A-Za-z]{1,2}\d{5,9}$/.test(v) ? null : 'Enter a valid CIN (e.g. AB123456)',
  },
  TN: {
    type: 'NATIONAL_ID',
    label: 'CIN Number',
    hint: '8 digits',
    maxLength: 8,
    validate: (v) => /^\d{8}$/.test(v) ? null : 'Must be exactly 8 digits',
  },
  DZ: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '18 digits',
    maxLength: 18,
    validate: (v) => /^\d{18}$/.test(v) ? null : 'Must be exactly 18 digits',
  },
  LY: {
    type: 'NATIONAL_ID',
    label: 'National ID Number',
    hint: '12 digits',
    maxLength: 12,
    validate: (v) => /^\d{12}$/.test(v) ? null : 'Must be exactly 12 digits',
  },
  TR: {
    type: 'NATIONAL_ID',
    label: 'TC Identity Number',
    hint: '11 digits',
    maxLength: 11,
    validate: (v) => /^\d{11}$/.test(v) ? null : 'Must be exactly 11 digits',
  },
  IN: {
    type: 'NATIONAL_ID',
    label: 'Aadhaar Number',
    hint: '12 digits',
    maxLength: 12,
    validate: (v) => /^\d{12}$/.test(v) ? null : 'Must be exactly 12 digits',
  },
  PK: {
    type: 'NATIONAL_ID',
    label: 'CNIC Number',
    hint: 'XXXXX-XXXXXXX-X',
    maxLength: 15,
    autoFormat: (raw) => {
      const digits = raw.replace(/\D/g, '');
      if (digits.length <= 5) return digits;
      if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
      return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12, 13)}`;
    },
    validate: (v) => /^\d{5}-\d{7}-\d$/.test(v) ? null : 'Format: XXXXX-XXXXXXX-X',
  },
};

// Default config for any country not in the map above
const DEFAULT_MULTI_CONFIG = {
  type: 'MULTI',
  label: '',
  hint: '',
  maxLength: 50,
  validate: (v) => v.trim().length >= 4 ? null : 'Enter a valid document number',
};

// Passport config (used inside MULTI flow)
export const PASSPORT_CONFIG = {
  label: 'Passport Number',
  hint: 'e.g. AB1234567',
  maxLength: 20,
  validate: (v) => v.trim().length >= 5 ? null : 'Enter a valid passport number',
};

// Driver's license config (used inside MULTI flow)
export const DRIVERS_LICENSE_CONFIG = {
  label: "Driver's License Number",
  hint: 'As printed on your license',
  maxLength: 30,
  validate: (v) => v.trim().length >= 4 ? null : "Enter a valid license number",
};

/**
 * Returns the ID config for a given ISO country code.
 * Falls back to MULTI (passport / driver's license) for unmapped countries.
 */
export function getNationalityConfig(code) {
  return CONFIGS[code] ?? DEFAULT_MULTI_CONFIG;
}

/** Full list for the dropdown, sorted A→Z by label. */
export const NATIONALITY_LIST = [
  { code: 'DZ', label: 'Algeria' },
  { code: 'BH', label: 'Bahrain' },
  { code: 'BD', label: 'Bangladesh' },
  { code: 'BR', label: 'Brazil' },
  { code: 'CA', label: 'Canada' },
  { code: 'CN', label: 'China' },
  { code: 'EG', label: 'Egypt' },
  { code: 'FR', label: 'France' },
  { code: 'DE', label: 'Germany' },
  { code: 'IN', label: 'India' },
  { code: 'ID', label: 'Indonesia' },
  { code: 'IR', label: 'Iran' },
  { code: 'IQ', label: 'Iraq' },
  { code: 'IT', label: 'Italy' },
  { code: 'JP', label: 'Japan' },
  { code: 'JO', label: 'Jordan' },
  { code: 'KW', label: 'Kuwait' },
  { code: 'LB', label: 'Lebanon' },
  { code: 'LY', label: 'Libya' },
  { code: 'MY', label: 'Malaysia' },
  { code: 'MA', label: 'Morocco' },
  { code: 'NL', label: 'Netherlands' },
  { code: 'NG', label: 'Nigeria' },
  { code: 'OM', label: 'Oman' },
  { code: 'PK', label: 'Pakistan' },
  { code: 'PS', label: 'Palestine' },
  { code: 'PH', label: 'Philippines' },
  { code: 'QA', label: 'Qatar' },
  { code: 'RU', label: 'Russia' },
  { code: 'SA', label: 'Saudi Arabia' },
  { code: 'SG', label: 'Singapore' },
  { code: 'ZA', label: 'South Africa' },
  { code: 'KR', label: 'South Korea' },
  { code: 'ES', label: 'Spain' },
  { code: 'SD', label: 'Sudan' },
  { code: 'SY', label: 'Syria' },
  { code: 'TN', label: 'Tunisia' },
  { code: 'TR', label: 'Turkey' },
  { code: 'AE', label: 'United Arab Emirates' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'YE', label: 'Yemen' },
].sort((a, b) => a.label.localeCompare(b.label));
