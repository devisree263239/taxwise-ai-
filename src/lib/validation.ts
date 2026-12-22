export const VALIDATION_LIMITS = {
  ID_PATTERN: '^[a-zA-Z0-9_\\-]+$',
  ID_MAX_LEN: 128,
  DISPLAY_NAME_MIN_LEN: 1,
  DISPLAY_NAME_MAX_LEN: 100,
  EMAIL_MAX_LEN: 254,
  PLAN_NAME_MIN_LEN: 1,
  PLAN_NAME_MAX_LEN: 120,
  FINANCIAL_YEAR_PATTERN: '^FY [0-9]{4}-[0-9]{2}$',
  FINANCIAL_YEAR_MAX_LEN: 12,
  MAX_AMOUNT: 500000000, // ₹50 Cr defensive ceiling
  MAX_CHAT_MESSAGE_LEN: 2000,
  MAX_NLP_TEXT_LEN: 3000,
} as const;

export const ALLOWED_AGE_CATEGORIES = ['below_60', 'senior_60_79', 'super_senior_80_plus'] as const;
export const ALLOWED_SECTORS = ['private', 'government'] as const;
export const ALLOWED_CITY_TYPES = ['metro', 'non_metro'] as const;
export const ALLOWED_REGIMES = ['new', 'old'] as const;

export function sanitizePlanName(name: string): string {
  return name.trim().slice(0, VALIDATION_LIMITS.PLAN_NAME_MAX_LEN) || 'FY 2025-26 Tax Plan';
}

export function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name || 'Taxpayer').trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX_LEN);
  return cleaned.length >= VALIDATION_LIMITS.DISPLAY_NAME_MIN_LEN ? cleaned : 'Taxpayer';
}

export function clampMoney(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.round(value), VALIDATION_LIMITS.MAX_AMOUNT);
}

export function isValidFirestoreId(id: string): boolean {
  if (!id || id.length > VALIDATION_LIMITS.ID_MAX_LEN) return false;
  return new RegExp(VALIDATION_LIMITS.ID_PATTERN).test(id);
}
