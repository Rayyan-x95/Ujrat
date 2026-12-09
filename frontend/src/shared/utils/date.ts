/**
 * Parses 'YYYY-MM-DD' date strings as LOCAL dates, not UTC. Non-exhaustive
 * strings (full ISO timestamps etc.) fall back to regular Date parsing.
 */
export function parseLocalDate(date: string | Date): Date {
  if (date instanceof Date) return date;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(date);
}

/**
 * Formats a date string or Date object into standard Indian format (dd/mm/yyyy).
 */
export function formatIndianDate(date: string | Date): string {
  const d = parseLocalDate(date);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Formats a brief deadline as "Target Delivery: <date>". Date-only strings
 * keep their exact calendar day (UTC branch); other parseable strings use
 * local formatting; unparseable input passes through unchanged.
 */
export function formatDeadline(deadlineStr: string): string {
  if (!deadlineStr) return '';
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadlineStr.trim());
  if (dateOnlyMatch && dateOnlyMatch[1] && dateOnlyMatch[2] && dateOnlyMatch[3]) {
    const year = Number.parseInt(dateOnlyMatch[1], 10);
    const month = Number.parseInt(dateOnlyMatch[2], 10) - 1;
    const day = Number.parseInt(dateOnlyMatch[3], 10);
    const d = new Date(Date.UTC(year, month, day));
    return `Target Delivery: ${d.toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })}`;
  }
  const d = new Date(deadlineStr);
  if (!Number.isNaN(d.getTime())) {
    return `Target Delivery: ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }
  return deadlineStr;
}

/**
 * Check if a date is in the past (compared against local day start).
 */
export function isPastDate(date: string | Date): boolean {
  const d = parseLocalDate(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}
