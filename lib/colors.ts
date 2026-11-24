export const HABIT_COLORS = [
  "sky",
  "emerald",
  "amber",
  "rose",
  "violet",
  "teal",
  "orange",
  "fuchsia",
] as const;

export type HabitColor = (typeof HABIT_COLORS)[number];

type HabitSwatch = {
  /** Human label for the colour picker. */
  label: string;
  /** Fill for the swatch chip, the card accent, and a filled heatmap cell. */
  fill: string;
};

/**
 * Tailwind resolves classes by scanning source text, so every class has to
 * appear as a literal string. The colours themselves live in globals.css as
 * `--habit-*` variables.
 */
export const COLOR_CLASSES: Record<HabitColor, HabitSwatch> = {
  sky: { label: "Sky", fill: "bg-habit-sky" },
  emerald: { label: "Emerald", fill: "bg-habit-emerald" },
  amber: { label: "Amber", fill: "bg-habit-amber" },
  rose: { label: "Rose", fill: "bg-habit-rose" },
  violet: { label: "Violet", fill: "bg-habit-violet" },
  teal: { label: "Teal", fill: "bg-habit-teal" },
  orange: { label: "Orange", fill: "bg-habit-orange" },
  fuchsia: { label: "Fuchsia", fill: "bg-habit-fuchsia" },
};
