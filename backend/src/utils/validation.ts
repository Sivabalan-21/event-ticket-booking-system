import { BadRequestError } from './errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates and trims a required non-empty string field.
 */
export function parseRequiredString(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestError(`${fieldLabel} must be a non-empty string`);
  }
  return value.trim();
}

/**
 * Validates, trims, and lowercases an email address.
 */
export function normalizeEmail(rawEmail: unknown): string {
  if (typeof rawEmail !== 'string') {
    throw new BadRequestError('A valid email address is required');
  }
  const normalized = rawEmail.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new BadRequestError('A valid email address is required');
  }
  return normalized;
}

/**
 * Parses an ISO date or date-time string, optionally expanding YYYY-MM-DD end bounds to end of day.
 */
export function parseDateValue(
  value: unknown,
  fieldLabel: string,
  endOfDayIfDateOnly = false
): Date {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestError(`${fieldLabel} must be a valid ISO date/time string`);
  }
  const trimmed = value.trim();
  const normalized =
    endOfDayIfDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T23:59:59.999Z`
      : trimmed;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${fieldLabel} must be a valid date/time`);
  }
  return parsed;
}

/**
 * Parses a finite non-negative number (supports numeric strings from query params).
 */
export function parseNonNegativeNumber(value: unknown, fieldLabel: string): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0) {
    throw new BadRequestError(`${fieldLabel} must be a non-negative number`);
  }
  return num;
}

/**
 * Validates a whole integer with a configurable minimum threshold (e.g., 0 for seats, 1 for tickets).
 */
export function parseWholeNumber(value: unknown, fieldLabel: string, min = 0): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    const constraint = min === 1 ? 'a whole number of at least 1' : `a whole number >= ${min}`;
    throw new BadRequestError(`${fieldLabel} must be ${constraint}`);
  }
  return value;
}
