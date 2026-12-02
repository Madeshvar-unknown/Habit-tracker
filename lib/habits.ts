import { HABIT_COLORS, type HabitColor } from "@/lib/colors";
import { addDays, formatShortDate } from "@/lib/dates";
import { formatClockTime, normalizedDays, parseClockTime } from "@/lib/schedule";
import type { Habit, HabitInput, HabitSchedule } from "@/lib/types";

export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 200;
export const CATEGORY_MAX = 30;
export const NOTES_MAX = 1000;
export const DEFAULT_CATEGORY = "General";

/** Inline validation message for a habit name, or `null` when it is valid. */
export function nameError(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Give the habit a name.";
  if (trimmed.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters.`;
  return null;
}

/** Trims a category, defaulting a blank one to `General`. */
export function normalizeCategory(raw: string): string {
  const trimmed = raw.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
}

/** Inline validation message for a category, or `null` when it is valid. */
export function categoryError(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length > CATEGORY_MAX) {
    return `Keep it under ${CATEGORY_MAX} characters.`;
  }
  return null;
}

export function isHabitColor(value: unknown): value is HabitColor {
  return HABIT_COLORS.includes(value as HabitColor);
}

/** First swatch no habit is using yet. */
export function nextColor(habits: readonly Pick<Habit, "color">[]): HabitColor {
  const used = habits.map((habit) => habit.color);
  return HABIT_COLORS.find((color) => !used.includes(color)) ?? "sky";
}

/** Trims, and collapses an empty description to `null`. The form caps the length. */
export function normalizeDescription(raw: string | null): string | null {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

/** Inline validation message for habit notes, or `null` when they are valid. */
export function notesError(notes: string | null): string | null {
  if (notes === null) return null;
  if (notes.length > NOTES_MAX) return `Keep it under ${NOTES_MAX} characters.`;
  return null;
}

/** Trims, and collapses empty notes to `null`. */
export function normalizeNotes(raw: string | null): string | null {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

/**
 * Normalizes a schedule: the time becomes the canonical `HH:mm` form and the
 * weekdays are sorted and deduplicated. A schedule without a valid time is
 * dropped, which leaves the habit unscheduled.
 */
export function normalizeSchedule(
  schedule: HabitSchedule | null | undefined,
): HabitSchedule | null {
  if (!schedule) return null;

  const minutes = parseClockTime(schedule.time);
  if (minutes === null) return null;

  return {
    time: formatClockTime(minutes),
    days: normalizedDays(schedule.days),
  };
}

/** Normalizes a `HabitInput` into the shape a stored habit record keeps:
 *  trimmed name, description collapsed to `null` when blank, category
 *  defaulted to `General`, color passed through, and a normalized schedule.
 *  Used by create and edit so both write the same normalized shape. */
export function normalizeHabitInput(input: HabitInput): HabitInput {
  return {
    name: input.name.trim(),
    description: normalizeDescription(input.description),
    category: normalizeCategory(input.category),
    color: input.color,
    schedule: normalizeSchedule(input.schedule),
    notes: normalizeNotes(input.notes),
  };
}

/** Distinct, trimmed categories across habits, sorted with `localeCompare`. */
export function categoriesOf(habits: readonly Habit[]): string[] {
  const categories = new Set(habits.map((h) => h.category.trim()));
  return [...categories].sort((a, b) => a.localeCompare(b));
}

/** True when the habit is checked in on `day`. */
export function isDone(
  habit: Pick<Habit, "completions">,
  day: string,
): boolean {
  return habit.completions.includes(day);
}

/**
 * Consecutive checked days ending today, with grace for a day that is still in
 * progress: an unchecked today counts as pending, so the streak only breaks
 * once yesterday is missed too.
 */
export function currentStreak(
  completions: readonly string[],
  createdAt: string,
  today: string,
): number {
  const done = new Set(completions);
  const anchor = done.has(today) ? today : addDays(today, -1);

  let streak = 0;
  let cursor = anchor;
  while (done.has(cursor) && cursor >= createdAt) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Completion rate for the 30-day window ending today.
 *  - Eligible past days: d where createdAt <= d < today
 *  - Today always counts in the denominator (whether checked or pending)
 *  - Denominator caps at 30 (inherent from 30-day window)
 *  - Returns `"N of M days · XX%"` or `null` when undefined
 */
export function completionRate(
  completions: readonly string[],
  createdAt: string,
  today: string,
): string | null {
  // If the habit was created after today, nothing to show
  if (createdAt > today) return null;

  const windowStart = addDays(today, -29);

  let eligiblePast = 0;
  let checkedPast = 0;

  // Count over the 29 past days in the 30-day window
  for (let offset = 0; offset < 29; offset += 1) {
    const day = addDays(windowStart, offset);
    if (day >= createdAt) {
      eligiblePast += 1;
      if (completions.includes(day)) {
        checkedPast += 1;
      }
    }
  }

  // Today always counts in the denominator
  const denominator = eligiblePast + 1; // max 30
  const cappedDenom = denominator > 30 ? 30 : denominator;

  // Numerator: checked past days + today if checked today
  const todayChecked = completions.includes(today);
  const numerator = checkedPast + (todayChecked ? 1 : 0);

  if (cappedDenom === 0) return null;

  const rate = Math.round((numerator / cappedDenom) * 100);
  return `${numerator} of ${cappedDenom} days · ${rate}%`;
}

/** Longest run of consecutive checked days anywhere in the habit's history. */
export function longestStreak(
  completions: readonly string[],
  createdAt: string,
): number {
  const days = [...new Set(completions)]
    .filter((day) => day >= createdAt)
    .sort();

  let best = 0;
  let run = 0;
  let previous: string | null = null;

  for (const day of days) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

/** Today's completion summary: habits eligible today, how many are done, percent. */
export function todayProgress(
  habits: readonly Habit[],
  today: string,
): { done: number; total: number; percent: number } {
  const total = habits.filter((h) => h.createdAt <= today).length;
  const done = total
    ? habits.filter((h) => h.createdAt <= today && isDone(h, today)).length
    : 0;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}

export type HabitFilter = {
  category: string;
  status: "all" | "done" | "not-done";
};

/** Filter habits by category and today-status, combined with AND. */
export function filterHabits(
  habits: readonly Habit[],
  filter: HabitFilter,
  today: string,
): Habit[] {
  return habits.filter((habit) => {
    if (filter.category !== "all" && habit.category !== filter.category) {
      return false;
    }
    const done = isDone(habit, today);
    if (filter.status === "done" && !done) return false;
    if (filter.status === "not-done" && done) return false;
    return true;
  });
}

/** Cell status for a single heatmap day. */
export type HeatmapCellStatus =
  | "before"
  | "today-done"
  | "today-pending"
  | "done"
  | "missed";

export function heatmapCellStatus(
  date: string,
  done: boolean,
  createdAt: string,
  today: string,
): HeatmapCellStatus {
  if (createdAt !== "" && date < createdAt) return "before";
  if (date === today) return done ? "today-done" : "today-pending";
  return done ? "done" : "missed";
}

/** Human-readable status text used by both the cell aria-label and the tooltip. */
export function heatmapCellStatusText(
  status: HeatmapCellStatus,
  date: string,
): string {
  switch (status) {
    case "before":
      return formatShortDate(date) + " — before habit existed";
    case "today-done":
      return formatShortDate(date) + " — done today";
    case "today-pending":
      return formatShortDate(date) + " — not done yet today";
    case "done":
      return formatShortDate(date) + " — done";
    case "missed":
      return formatShortDate(date) + " — missed";
  }
}
