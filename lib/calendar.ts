import { addDays, daysBetween, formatMonthShort, startOfWeek, weekdayIndex } from "@/lib/dates";
import type { Habit } from "@/lib/types";

/**
 * Days the calendar spans, counting back from today. The grid is padded to
 * whole Sunday-to-Saturday weeks, so it can show up to six extra days at the
 * front — the days the window starts in the middle of.
 */
export const CALENDAR_DAYS = 365;

/** Intensity bucket for one day, 0 (nothing done) to 4 (everything done). */
export type CalendarLevel = 0 | 1 | 2 | 3 | 4;

export type CalendarCell = {
  /** `YYYY-MM-DD`. */
  date: string;
  /** How many habits were checked in on this day. */
  completed: number;
  /** How many habits existed on this day. */
  eligible: number;
  /** Share of the day's habits that were completed, bucketed for the colour scale. */
  level: CalendarLevel;
  /** The day is later than today. */
  future: boolean;
  /** No habit existed yet on this day. */
  before: boolean;
};

export type CalendarWeek = {
  /** The seven days of the week, Sunday first. */
  days: CalendarCell[];
};

/** A month label pinned to the column of the week it starts in. */
export type CalendarMonthMark = {
  /** Index of the week column the label belongs to. */
  week: number;
  /** Short month name, e.g. "Jan". */
  label: string;
  /** `YYYY-MM`, used to tell two labels of the same month apart. */
  key: string;
};

export type YearCalendar = {
  /** Weeks, oldest first, each a Sunday-to-Saturday week. */
  weeks: CalendarWeek[];
  /** Every day in the grid, oldest first. */
  days: CalendarCell[];
  /** Total habit check-ins across the year. */
  checkIns: number;
  /** Days with at least one check-in. */
  activeDays: number;
  /** Most habits completed on a single day. */
  bestDay: number;
};

/**
 * Buckets the share of a day's habits that were completed into the five steps
 * of the colour scale: nothing done, then each quarter of the day's habits.
 */
export function calendarLevel(completed: number, eligible: number): CalendarLevel {
  if (eligible <= 0 || completed <= 0) return 0;
  const ratio = completed / eligible;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

/**
 * Builds the year grid for `habits`, ending on `today`.
 *
 * A habit counts towards a day only from the day it was created, and only a
 * completion on or after that day counts — the same rule the per-habit heatmap
 * uses, so the two never disagree about what a day means.
 */
export function buildYearCalendar(
  habits: readonly Habit[],
  today: string,
): YearCalendar {
  const windowStart = addDays(today, -(CALENDAR_DAYS - 1));
  const gridStart = startOfWeek(windowStart);
  const gridEnd = addDays(today, 6 - weekdayIndex(today));

  // Completions per day, counting each habit once even if the stored list
  // somehow repeats a day.
  const completedByDate = new Map<string, Set<number>>();
  habits.forEach((habit, index) => {
    for (const day of habit.completions) {
      if (day < habit.createdAt) continue;
      let entries = completedByDate.get(day);
      if (!entries) {
        entries = new Set<number>();
        completedByDate.set(day, entries);
      }
      entries.add(index);
    }
  });

  // Habits sorted by creation date, so the eligible count can be swept forward
  // as the grid walks from the oldest day to the newest.
  const byCreation = habits
    .map((habit, index) => ({ createdAt: habit.createdAt, index }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const days: CalendarCell[] = [];
  let eligible = 0;
  let cursor = 0;
  const totalDays = daysBetween(gridStart, gridEnd) + 1;

  for (let offset = 0; offset < totalDays; offset += 1) {
    const date = addDays(gridStart, offset);
    while (cursor < byCreation.length && byCreation[cursor].createdAt <= date) {
      eligible += 1;
      cursor += 1;
    }

    const completed = completedByDate.get(date)?.size ?? 0;
    days.push({
      date,
      completed,
      eligible,
      level: calendarLevel(completed, eligible),
      future: date > today,
      before: eligible === 0,
    });
  }

  const weeks: CalendarWeek[] = [];
  for (let offset = 0; offset < days.length; offset += 7) {
    weeks.push({ days: days.slice(offset, offset + 7) });
  }

  const elapsed = days.filter((day) => !day.future);
  const checkIns = elapsed.reduce((total, day) => total + day.completed, 0);
  const activeDays = elapsed.filter((day) => day.completed > 0).length;
  const bestDay = elapsed.reduce(
    (best, day) => Math.max(best, day.completed),
    0,
  );

  return { weeks, days, checkIns, activeDays, bestDay };
}

/** Plain-language summary of one day, used by the tooltip and the cell label. */
export function calendarCellSummary(cell: CalendarCell): string {
  if (cell.future) return "upcoming";
  if (cell.before) return "before any habit existed";
  if (cell.eligible === 0) return "no habits yet";

  const habits = cell.eligible === 1 ? "habit" : "habits";
  if (cell.completed === 0) return `0 of ${cell.eligible} ${habits} completed`;
  if (cell.completed === cell.eligible) {
    return `all ${cell.eligible} ${habits} completed`;
  }
  return `${cell.completed} of ${cell.eligible} ${habits} completed`;
}

/**
 * One label per month, pinned to the column of the week that holds the
 * month's first day. A month whose first day falls before the grid starts is
 * left unlabelled, because the grid begins in the middle of it.
 */
export function calendarMonthMarks(weeks: readonly CalendarWeek[]): CalendarMonthMark[] {
  const marks: CalendarMonthMark[] = [];
  const first = weeks[0]?.days[0];
  const last = weeks[weeks.length - 1]?.days[6];
  if (!first || !last) return marks;

  let year = Number(first.date.slice(0, 4));
  let month = Number(first.date.slice(5, 7));

  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const firstOfMonth = `${key}-01`;
    if (firstOfMonth > last.date) break;

    if (firstOfMonth >= first.date) {
      const week = weeks.findIndex(
        (entry) =>
          entry.days[0].date <= firstOfMonth && firstOfMonth <= entry.days[6].date,
      );
      if (week >= 0) {
        marks.push({ week, label: formatMonthShort(firstOfMonth), key });
      }
    }

    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return marks;
}
