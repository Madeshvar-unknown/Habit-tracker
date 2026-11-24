import { COLOR_CLASSES } from "@/lib/colors";
import { formatShortDate } from "@/lib/dates";
import { currentStreak, longestStreak } from "@/lib/habits";
import type { Habit } from "@/lib/types";

type Props = {
  habit: Habit;
  today: string;
  onToggleToday: () => void;
};

export default function HabitCard({ habit, today, onToggleToday }: Props) {
  const { fill, border, tint } = COLOR_CLASSES[habit.color];
  const doneToday = habit.completions.includes(today);
  const current = currentStreak(habit.completions, habit.createdAt, today);
  const longest = longestStreak(habit.completions, habit.createdAt);

  return (
    <article className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${fill}`}
      />
      <div className="flex items-start justify-between gap-4 pl-2">
        <div className="min-w-0">
          <h2 className="text-lg font-medium break-words">{habit.name}</h2>
          {habit.description !== null && (
            <p className="mt-1 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
              {habit.description}
            </p>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {current === 0
                ? "No streak yet"
                : `${current} day${current === 1 ? "" : "s"} streak`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Best <span className="font-medium">{longest}</span>
            </span>
          </p>
        </div>

        <button
          type="button"
          aria-pressed={doneToday}
          aria-label={`${doneToday ? "Undo check-in" : "Check in"} ${
            habit.name
          } for ${formatShortDate(today)}`}
          onClick={onToggleToday}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
            doneToday
              ? `${border} ${tint} text-zinc-900 dark:text-zinc-50`
              : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          }`}
        >
          {doneToday && (
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
            >
              <path
                d="M4 10.5 8 14.5 16 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {doneToday ? "Done" : "Check in"}
        </button>
      </div>
    </article>
  );
}
