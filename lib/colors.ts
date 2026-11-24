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
  /** Solid fill: swatch chip, card accent, filled heatmap cell. */
  fill: string;
  /** Border in the habit colour. */
  border: string;
  /** Translucent wash used behind checked controls. */
  tint: string;
};

/**
 * Tailwind resolves classes by scanning source text, so every class has to
 * appear as a literal string. The colours themselves live in globals.css as
 * `--habit-*` variables.
 */
export const COLOR_CLASSES: Record<HabitColor, HabitSwatch> = {
  sky: {
    label: "Sky",
    fill: "bg-habit-sky",
    border: "border-habit-sky",
    tint: "bg-habit-sky/15",
  },
  emerald: {
    label: "Emerald",
    fill: "bg-habit-emerald",
    border: "border-habit-emerald",
    tint: "bg-habit-emerald/15",
  },
  amber: {
    label: "Amber",
    fill: "bg-habit-amber",
    border: "border-habit-amber",
    tint: "bg-habit-amber/15",
  },
  rose: {
    label: "Rose",
    fill: "bg-habit-rose",
    border: "border-habit-rose",
    tint: "bg-habit-rose/15",
  },
  violet: {
    label: "Violet",
    fill: "bg-habit-violet",
    border: "border-habit-violet",
    tint: "bg-habit-violet/15",
  },
  teal: {
    label: "Teal",
    fill: "bg-habit-teal",
    border: "border-habit-teal",
    tint: "bg-habit-teal/15",
  },
  orange: {
    label: "Orange",
    fill: "bg-habit-orange",
    border: "border-habit-orange",
    tint: "bg-habit-orange/15",
  },
  fuchsia: {
    label: "Fuchsia",
    fill: "bg-habit-fuchsia",
    border: "border-habit-fuchsia",
    tint: "bg-habit-fuchsia/15",
  },
};
