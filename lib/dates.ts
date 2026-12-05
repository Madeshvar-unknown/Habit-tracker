const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const HEADER_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  month: "long",
  day: "numeric",
};

const SHORT_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
};

const WEEKDAY_INITIAL_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "narrow",
};

const MONTH_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
};

const MONTH_YEAR_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
  year: "numeric",
};

const FULL_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
};

/** Midday local time for a calendar day: noon cannot be moved by a DST shift. */
function atNoon(iso: string, dayOffset = 0): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day + dayOffset, 12);
}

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
 * Shifts a calendar day by `days`. Local-parts arithmetic at noon, never epoch
 * milliseconds, so a DST transition cannot move the result to another day.
 */
export function addDays(iso: string, days: number): string {
  return toISODate(atNoon(iso, days));
}

/** "Tuesday, November 24" for the page header. */
export function formatLongDate(iso: string): string {
  return atNoon(iso).toLocaleDateString(undefined, HEADER_FORMAT);
}

/** "Nov 24" for labels and accessible names. */
export function formatShortDate(iso: string): string {
  return atNoon(iso).toLocaleDateString(undefined, SHORT_FORMAT);
}

/** Narrow weekday ("M") for a heatmap column header. */
export function formatWeekdayInitial(iso: string): string {
  return atNoon(iso).toLocaleDateString(undefined, WEEKDAY_INITIAL_FORMAT);
}

/** Short month name ("Jan") for calendar headers. */
export function formatMonthShort(iso: string): string {
  return atNoon(iso).toLocaleDateString(undefined, MONTH_FORMAT);
}

/** Month and year ("Dec 2025") for the calendar's range caption. */
export function formatMonthYear(iso: string): string {
  return atNoon(iso).toLocaleDateString(undefined, MONTH_YEAR_FORMAT);
}

/**
 * "Sunday, November 29, 2026". The year matters for a calendar that spans
 * more than one of them.
 */
export function formatFullDate(iso: string): string {
  return atNoon(iso).toLocaleDateString(undefined, FULL_FORMAT);
}

/**
 * Day of the week, 0 for Sunday through 6 for Saturday. The calendar grid uses
 * Sunday as its first row, like GitHub's contribution graph.
 */
export function weekdayIndex(iso: string): number {
  return atNoon(iso).getDay();
}

/** The Sunday of the week containing `iso`. */
export function startOfWeek(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}

/** The Saturday of the week containing `iso`. */
export function endOfWeek(iso: string): string {
  return addDays(iso, 6 - weekdayIndex(iso));
}

/** First day of the month containing `iso`. */
export function startOfMonth(iso: string): string {
  const [year, month] = iso.split("-").map(Number);
  return toISODate(new Date(year, month - 1, 1, 12));
}

/** Last day of the month containing `iso`. */
export function endOfMonth(iso: string): string {
  const [year, month] = iso.split("-").map(Number);
  return toISODate(new Date(year, month, 0, 12));
}

/**
 * Whole days from `from` to `to`; negative when `to` is earlier. Both ends are
 * read at local noon, so a DST transition changes the raw millisecond gap by an
 * hour but never by a day.
 */
export function daysBetween(from: string, to: string): number {
  return Math.round((atNoon(to).getTime() - atNoon(from).getTime()) / 86_400_000);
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