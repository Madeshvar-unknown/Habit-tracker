import type { HabitColor } from "@/lib/colors";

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
};

/** What the habit form produces; the store adds `id`, `createdAt`, `completions`. */
export type HabitInput = {
  name: string;
  description: string | null;
  category: string;
  color: HabitColor;
};

export type StoredEnvelope = {
  version: 2;
  habits: Habit[];
};
