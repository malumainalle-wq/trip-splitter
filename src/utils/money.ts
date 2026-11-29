export const MAX_EXPENSE_PAISE = 100_000_000; // ₹10,00,000.00

export type ParseRupeesResult =
  | { ok: true; paise: number }
  | { ok: false; reason: 'required' | 'invalid' | 'negative' | 'too_many_decimals' };

export type ParsePercentResult =
  | { ok: true; basisPoints: number; percent: number }
  | { ok: false; reason: 'invalid' | 'out_of_range' | 'too_many_decimals' };

/**
 * Formats an integer amount in paise using Indian numbering (e.g. ₹1,00,000.00).
 */
export function formatPaise(paise: number): string {
  const rounded = Math.round(paise);
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);
  const rupees = Math.floor(abs / 100);
  const remainderPaise = abs % 100;

  const rupeesFormatted = formatIndianInteger(rupees);
  const paiseFormatted = String(remainderPaise).padStart(2, '0');

  return `${isNegative ? '-' : ''}₹${rupeesFormatted}.${paiseFormatted}`;
}

function formatIndianInteger(value: number): string {
  const digits = String(value);
  if (digits.length <= 3) {
    return digits;
  }

  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');

  return `${groupedRest},${lastThree}`;
}

/**
 * Parses a rupee string into exact integer paise using string math
 * to avoid IEEE-754 floating-point rounding errors.
 */
export function parseRupeesInput(raw: string): ParseRupeesResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: 'required' };
  }

  const match = /^(-)?(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(trimmed);
  if (!match) {
    return { ok: false, reason: 'invalid' };
  }

  const isNegative = Boolean(match[1]);
  const wholePart = match[2] ?? '0';
  const decimalPart = match[3] ?? match[4] ?? '';

  if (decimalPart.length > 2) {
    return { ok: false, reason: 'too_many_decimals' };
  }

  const paise = Number(wholePart) * 100 + Number(decimalPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise)) {
    return { ok: false, reason: 'invalid' };
  }

  if (isNegative && paise > 0) {
    return { ok: false, reason: 'negative' };
  }

  if (isNegative && paise === 0) {
    return { ok: false, reason: 'negative' };
  }

  return { ok: true, paise };
}

/**
 * Parses a percentage string into integer basis points (1% = 100 bp)
 * and a normalized numeric percentage with up to 2 decimal places.
 */
export function parsePercentInput(raw: string): ParsePercentResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: true, basisPoints: 0, percent: 0 };
  }

  const match = /^(-)?(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(trimmed);
  if (!match) {
    return { ok: false, reason: 'invalid' };
  }

  const isNegative = Boolean(match[1]);
  const wholePart = match[2] ?? '0';
  const decimalPart = match[3] ?? match[4] ?? '';

  if (decimalPart.length > 2) {
    return { ok: false, reason: 'too_many_decimals' };
  }

  const basisPoints = Number(wholePart) * 100 + Number(decimalPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(basisPoints)) {
    return { ok: false, reason: 'invalid' };
  }

  if (isNegative || basisPoints > 10_000) {
    return { ok: false, reason: 'out_of_range' };
  }

  return {
    ok: true,
    basisPoints,
    percent: basisPoints / 100,
  };
}
