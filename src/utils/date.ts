/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD date string as DD-MM-YYYY for display.
 */
export function formatDisplayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Checks whether a YYYY-MM-DD date string is strictly after today's local date.
 */
export function isFutureDate(isoDate: string, todayIso: string = getTodayIsoDate()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return false;
  }
  return isoDate > todayIso;
}
