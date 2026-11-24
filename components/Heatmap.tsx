"use client";

import { useId } from "react";
import { addDays, todayISO, formatShortDate } from "@/lib/dates";
import { isDone } from "@/lib/habits";
import type { Habit } from "@/lib/types";
import { HABIT_COLORS } from "@/lib/colors";

type HeatmapCellProps = {
  date: string;
  done: boolean;
  createdAt: string;
  color?: string;
};

const CELL_SIZE = 24;

function getHabitClassName(color?: string): string {
  if (!color || !HABIT_COLORS.includes(color as any)) return "bg-white";
  const swatch = HABIT_COLORS.find((c) => c === color);
  const mapping: Record<string, string> = {
    sky: "bg-habit-sky",
    emerald: "bg-habit-emerald",
    amber: "bg-habit-amber",
    rose: "bg-habit-rose",
    violet: "bg-habit-violet",
    teal: "bg-habit-teal",
    orange: "bg-habit-orange",
    fuchsia: "bg-habit-fuchsia",
  };
  return (mapping as Record<string, string>)[swatch ?? "white"] || "bg-white";
}

function HeatmapCell({
  date,
  done,
  createdAt,
  color,
}: HeatmapCellProps) {
  var isBeforeCreated = createdAt !== "" && date < createdAt;
  var isToday = date === todayISO();
  var dayLabel = formatShortDate(date);

  var ariaLabel = "";
  if (isBeforeCreated) {
    ariaLabel = dayLabel + " — before habit existed";
  } else if (isToday) {
    ariaLabel = dayLabel + " — today";
  } else if (done) {
    ariaLabel = dayLabel + " — done";
  } else {
    ariaLabel = dayLabel + " — missed";
  }

  if (isBeforeCreated) {
    return (
      <div
        key={date}
        title={ariaLabel}
        aria-label={ariaLabel}
        className="h-full w-full rounded-full bg-zinc-200/30 dark:bg-zinc-800/30 border rounded-full border-zinc-300/50 cursor-not-allowed opacity-50"
      />
    );
  }

  if (isToday) {
    return (
      <div
        key={date}
        title={ariaLabel}
        aria-label={ariaLabel}
        className="h-full w-full rounded-full border-2 border-zinc-300 bg-transparent"
      />
    );
  }

  if (done) {
    return (
      <div
        key={date}
        title={ariaLabel}
        aria-label={ariaLabel}
        className={`h-full w-full rounded-full ${getHabitClassName(color)}`}
      />
    );
  }

  return (
    <div
      key={date}
      title={ariaLabel}
      aria-label={ariaLabel}
      className="h-full w-full rounded-full bg-white dark:bg-zinc-900"
    />
  );
}

export default function Heatmap({
  habit,
  today,
}: {
  habit: Habit;
  today: string;
}) {
  var id = useId();

  var windowStart = addDays(today, -29);
  var days = [];
  for (var i = 0; i <= 29; i++) {
    days.push(addDays(windowStart, i));
  }

  return (
    <div aria-labelledby={id + "-title"} className="space-y-2">
      <h3 id={id + "-title"} className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
        30-day heatmap
      </h3>
      <div className="grid grid-cols-7 gap-1">
        {[0, 1, 2, 3, 4, 5, 6].map(function (d) {
          var headerDate = addDays(today, d - 6);
          return (
            <div key={d} className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-col items-center gap-1">
              {headerDate.slice(8, 10)}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map(function (date) {
          return (
            <HeatmapCell
              key={date}
              date={date}
              done={isDone(habit, date)}
              createdAt={habit.createdAt}
              color={habit.color}
            />
          );
        })}
      </div>
    </div>
  );
}