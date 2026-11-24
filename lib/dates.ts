const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const HEADER_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  month: "long",
  day: "numeric",
};

/**
 * Calendar day in the device's local time zone. Never derived from
 * `toISOString()`, which would shift the day for anyone not on UTC.
 */
export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

/**
 * Shifts a calendar day by `days`. Built from local parts at noon so a DST
 * transition can never move the result to the neighbouring day.
 */
export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return toISODate(new Date(year, month - 1, day + days, 12));
}

/** "Nov 24" for labels and accessible names. */
export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/** True for a real calendar day in `YYYY-MM-DD` form (rejects Feb 30). */
export function isISODate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function formatHeaderDate(date: Date): string {
  return date.toLocaleDateString(undefined, HEADER_FORMAT);
}
