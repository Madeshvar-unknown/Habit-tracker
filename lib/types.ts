import type { HabitColor } from "@/lib/colors";

export type Habit = {
  id: string;
  name: string;
  description: string | null;
  color: HabitColor;
  /** Local calendar day the habit was created, `YYYY-MM-DD`. */
  createdAt: string;
  /** Checked-in days, `YYYY-MM-DD`, unique and ascending. */
  completions: string[];
};

/** What the habit form produces; the store adds `id`, `createdAt`, `completions`. */
export type HabitInput = {
  name: string;
  description: string | null;
  color: HabitColor;
};

export type StoredEnvelope = {
  version: 1;
  habits: Habit[];
};
