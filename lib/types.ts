import type { HabitColor } from "@/lib/colors";

/** How times are shown and typed across the app. */
export type TimeFormat = "12h" | "24h";

/**
 * A habit's recurring schedule.
 *
 * `time` is a local wall-clock time, `HH:mm` in 24-hour form, so "07:30" means
 * seven-thirty in the morning wherever the user is, on both sides of a
 * daylight-saving change. `days` lists the weekdays it repeats on, 0 for
 * Sunday through 6 for Saturday; an empty list means every day.
 */
export type HabitSchedule = {
  time: string;
  days: number[];
};

export type Habit = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  color: HabitColor;
  /** Local calendar day the habit was created, `YYYY-MM-DD`. */
  createdAt: string;
  /** Checked-in days, `YYYY-MM-DD`, unique and ascending. */
  completions: string[];
  /** When the habit is due; null when it has no fixed time. */
  schedule: HabitSchedule | null;
  /** Free-form notes the user keeps about this habit. */
  notes: string | null;
};

/** What the habit form produces; the store adds `id`, `createdAt`, `completions`. */
export type HabitInput = {
  name: string;
  description: string | null;
  category: string;
  color: HabitColor;
  schedule: HabitSchedule | null;
  notes: string | null;
};

export type StoredEnvelope = {
  version: 3;
  habits: Habit[];
};
