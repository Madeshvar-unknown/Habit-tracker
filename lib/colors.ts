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
  /** Actual CSS colour value (from --habit-* CSS variables in globals.css). */
  color: string;
  /** Solid fill: swatch chip, card accent, filled heatmap cell. */
  fill: string;
  /** Border in the habit colour. */
  border: string;
  /** Translucent wash used behind checked controls. */
  tint: string;
  /** Lighter wash for hovered states. */
  hoverTint: string;
  /** Darker variant for pressed states and small accents on light grounds. */
  dark: string;
};

/**
 * Tailwind resolves classes by scanning source text, so every class has to
 * appear as a literal string. The colours themselves live in globals.css as
 * `--habit-*` variables.
 */
export const COLOR_CLASSES: Record<HabitColor, HabitSwatch> = {
  sky: {
    label: "Sky",
    color: "#0ea5e9",
    fill: "bg-habit-sky",
    border: "border-habit-sky",
    tint: "bg-habit-sky/15",
    hoverTint: "bg-habit-sky-tint",
    dark: "text-habit-sky-dark",
  },
  emerald: {
    label: "Emerald",
    color: "#10b981",
    fill: "bg-habit-emerald",
    border: "border-habit-emerald",
    tint: "bg-habit-emerald/15",
    hoverTint: "bg-habit-emerald-tint",
    dark: "text-habit-emerald-dark",
  },
  amber: {
    label: "Amber",
    color: "#f59e0b",
    fill: "bg-habit-amber",
    border: "border-habit-amber",
    tint: "bg-habit-amber/15",
    hoverTint: "bg-habit-amber-tint",
    dark: "text-habit-amber-dark",
  },
  rose: {
    label: "Rose",
    color: "#f43f5e",
    fill: "bg-habit-rose",
    border: "border-habit-rose",
    tint: "bg-habit-rose/15",
    hoverTint: "bg-habit-rose-tint",
    dark: "text-habit-rose-dark",
  },
  violet: {
    label: "Violet",
    color: "#8b5cf6",
    fill: "bg-habit-violet",
    border: "border-habit-violet",
    tint: "bg-habit-violet/15",
    hoverTint: "bg-habit-violet-tint",
    dark: "text-habit-violet-dark",
  },
  teal: {
    label: "Teal",
    color: "#14b8a6",
    fill: "bg-habit-teal",
    border: "border-habit-teal",
    tint: "bg-habit-teal/15",
    hoverTint: "bg-habit-teal-tint",
    dark: "text-habit-teal-dark",
  },
  orange: {
    label: "Orange",
    color: "#f97316",
    fill: "bg-habit-orange",
    border: "border-habit-orange",
    tint: "bg-habit-orange/15",
    hoverTint: "bg-habit-orange-tint",
    dark: "text-habit-orange-dark",
  },
  fuchsia: {
    label: "Fuchsia",
    color: "#d946ef",
    fill: "bg-habit-fuchsia",
    border: "border-habit-fuchsia",
    tint: "bg-habit-fuchsia/15",
    hoverTint: "bg-habit-fuchsia-tint",
    dark: "text-habit-fuchsia-dark",
  },
};
