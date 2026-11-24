import { HABIT_COLORS, type HabitColor } from "@/lib/colors";
import { addDays } from "@/lib/dates";
import type { Habit } from "@/lib/types";

export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 200;

/** Inline validation message for a habit name, or `null` when it is valid. */
export function nameError(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Give the habit a name.";
  if (trimmed.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters.`;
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
export function normalizeDescription(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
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
