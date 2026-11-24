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
