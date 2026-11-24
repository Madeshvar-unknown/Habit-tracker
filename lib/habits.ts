import { HABIT_COLORS, type HabitColor } from "@/lib/colors";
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
