import type { Habit, HabitSchedule, TimeFormat } from "@/lib/types";

/** Minutes in a day. */
export const MINUTES_PER_DAY = 24 * 60;

/** Weekday names, Sunday first, matching `Date.getDay()`. */
export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Three-letter weekday names, Sunday first. */
export const WEEKDAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const TIME_PATTERN = /^(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)?$/i;
const CLOCK_PATTERN = /^(\d{2}):(\d{2})$/;

/**
 * Minutes since midnight for a canonical `HH:mm` string, or `null` when the
 * value is not a valid clock time. This is the form a schedule is stored in.
 */
export function parseClockTime(value: string): number | null {
  const match = CLOCK_PATTERN.exec(value.trim());
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
}

/**
 * Parses a time the user typed, whichever format they typed it in.
 *
 * A meridiem always means a 12-hour time. Without one, the hour is read as a
 * 24-hour time when it cannot be a 12-hour one (0, or 12 and above); the
 * remaining hours mean the same thing in both readings. A bare "12:00" is
 * therefore noon, and midnight is written "12:00 AM".
 *
 * Returns minutes since midnight, or `null` when the text is not a time.
 */
export function parseTimeInput(value: string): number | null {
  const text = value.trim().replace(/\s+/g, " ");
  const match = TIME_PATTERN.exec(text);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = match[2] === undefined ? 0 : Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (minutes > 59) return null;

  if (meridiem !== undefined) {
    if (hours < 1 || hours > 12) return null;
    const base = hours % 12;
    return (meridiem === "pm" ? base + 12 : base) * 60 + minutes;
  }

  if (hours > 23) return null;
  return hours * 60 + minutes;
}

/** Minutes since midnight as the canonical `HH:mm` string a schedule stores. */
export function formatClockTime(minutes: number): string {
  const wrapped = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(wrapped / 60);
  return `${String(hours).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`;
}

/**
 * Minutes since midnight as the user sees them: "7:30 AM" / "9:00 PM" in the
 * 12-hour format, "07:30" / "21:00" in the 24-hour one.
 */
export function formatTime(minutes: number, format: TimeFormat): string {
  const wrapped = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;

  if (format === "24h") {
    return `${String(hours24).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  }

  const meridiem = hours24 < 12 ? "AM" : "PM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${meridiem}`;
}

/** An example of the time format, used for placeholders and error messages. */
export function timeExample(format: TimeFormat): string {
  return formatTime(7 * 60 + 30, format);
}

/** Weekdays a schedule repeats on, sorted and without duplicates. */
export function normalizedDays(days: readonly number[]): number[] {
  return [...new Set(days)]
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
    .sort((a, b) => a - b);
}

/** True when the schedule repeats on the given weekday (0 = Sunday). */
export function occursOn(schedule: HabitSchedule, weekday: number): boolean {
  const days = normalizedDays(schedule.days);
  return days.length === 0 || days.includes(weekday);
}

/** "Every day", or the weekdays it repeats on: "Mon, Wed, Fri". */
export function formatScheduleDays(schedule: HabitSchedule): string {
  const days = normalizedDays(schedule.days);
  if (days.length === 0 || days.length === 7) return "Every day";
  return days.map((day) => WEEKDAY_ABBR[day]).join(", ");
}

/**
 * The next local moment the schedule fires, strictly after `from`.
 *
 * The time is a wall-clock time, so the result is built from local date parts:
 * on a day the clock springs forward, a time inside the missing hour lands on
 * the hour the clock jumped to, and on a day it falls back, the first of the
 * two repeated times wins.
 */
export function nextOccurrence(
  schedule: HabitSchedule,
  from: Date,
): Date | null {
  const minutes = parseClockTime(schedule.time);
  if (minutes === null) return null;

  const days = normalizedDays(schedule.days);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  for (let offset = 0; offset <= 7; offset += 1) {
    const day = new Date(
      from.getFullYear(),
      from.getMonth(),
      from.getDate() + offset,
    );
    if (days.length > 0 && !days.includes(day.getDay())) continue;

    const occurrence = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hours,
      mins,
      0,
      0,
    );
    if (occurrence > from) return occurrence;
  }

  return null;
}

/** The moment the reminder for `occurrence` should fire. */
export function reminderTime(occurrence: Date, leadMinutes: number): Date {
  return new Date(occurrence.getTime() - leadMinutes * 60_000);
}

/**
 * True while the reminder window for `occurrence` is open: from `leadMinutes`
 * before it until the moment itself. A reminder whose window has already
 * closed is never delivered, so reopening the app does not replay old alarms.
 */
export function isReminderDue(
  occurrence: Date,
  now: Date,
  leadMinutes: number,
): boolean {
  return (
    reminderTime(occurrence, leadMinutes).getTime() <= now.getTime() &&
    now.getTime() < occurrence.getTime()
  );
}

/** Minutes between two times of day, the short way round the clock. */
export function minutesApart(a: number, b: number): number {
  const raw = Math.abs(a - b) % MINUTES_PER_DAY;
  return Math.min(raw, MINUTES_PER_DAY - raw);
}

/** True when two schedules repeat on at least one of the same weekdays. */
export function sharesADay(a: HabitSchedule, b: HabitSchedule): boolean {
  const daysA = normalizedDays(a.days);
  const daysB = normalizedDays(b.days);
  if (daysA.length === 0 || daysB.length === 0) return true;
  return daysA.some((day) => daysB.includes(day));
}

/**
 * Habits whose reminders would land on top of this one: they repeat on a
 * shared day and their times are within the notification lead time of each
 * other. A clash is worth a warning, never a block.
 */
export function findScheduleConflicts(
  habits: readonly Habit[],
  schedule: HabitSchedule,
  leadMinutes: number,
  excludeHabitId?: string,
): Habit[] {
  const minutes = parseClockTime(schedule.time);
  if (minutes === null) return [];

  return habits.filter((habit) => {
    if (habit.id === excludeHabitId) return false;
    if (habit.schedule === null) return false;
    if (!sharesADay(schedule, habit.schedule)) return false;

    const other = parseClockTime(habit.schedule.time);
    if (other === null) return false;

    return minutesApart(minutes, other) <= leadMinutes;
  });
}
