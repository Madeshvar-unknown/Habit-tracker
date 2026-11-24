import { COLOR_CLASSES } from "@/lib/colors";
import { formatShortDate, formatLongDate } from "@/lib/dates";
import { currentStreak, longestStreak, completionRate } from "@/lib/habits";
import Heatmap from "@/components/Heatmap";
import type { Habit } from "@/lib/types";

type Props = {
  habit: Habit;
  today: string;
  onToggleToday: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function HabitCard({ habit, today, onToggleToday, onEdit, onDelete }: Props) {
  var _a = COLOR_CLASSES[habit.color], fill = _a.fill, border = _a.border, tint = _a.tint;
  var doneToday = habit.completions.includes(today);
  var current = currentStreak(habit.completions, habit.createdAt, today);
  var longest = longestStreak(habit.completions, habit.createdAt);
  var rate = completionRate(habit.completions, habit.createdAt, today);

  var classNameCard =
    "relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
  var classNameButton =
    "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors " +
    (doneToday ? border + " " + tint + " text-zinc-900 dark:text-zinc-50" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700");

  // Aria label for the toggle button
  var toggleAriaLabel = "Check in " + habit.name + " for " + formatShortDate(today);
  // Aria label for the Edit button
  var editAriaLabel = "Edit habit " + habit.name;
  // Aria label for the Delete button
  var deleteAriaLabel = "Delete habit " + habit.name + " permanently. This can't be undone.";
  // Constructed ID strings for ARIA
  var nameId = "habit-name-" + habit.id;
  var descId = "habit-desc-" + habit.id;
  var streakId = "habit-streak-" + habit.id;

  return (
    <article
      className={classNameCard}
      aria-labelledby={nameId}
      aria-describedby={descId + " " + streakId}
    >
      <Heatmap habit={habit} today={today} />

      <div className="flex items-start justify-between gap-4 pl-2">
        <div className="min-w-0">
          <h2 id={nameId} className="text-lg font-medium break-words">{habit.name}</h2>
          {habit.description !== null && (
            <p id={descId} className="mt-1 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
              {habit.description}
            </p>
          )}
          <p id={streakId} className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            {current === 0 ? "No streak yet" : current + " day" + (current === 1 ? "" : "s") + " streak"} — Best: {longest}
          </p>
          {rate !== null && (
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {rate}
            </p>
          )}
        </div>

        <div>
          <button
            type="button"
            aria-pressed={doneToday}
            aria-label={toggleAriaLabel}
            onClick={onToggleToday}
            className={classNameButton}
            aria-roledescription="check-button"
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
            Done
          </button>
          {onEdit && (
            <button
              type="button"
              aria-label={editAriaLabel}
              className="mt-1 mr-2 text-sm text-zinc-500 dark:text-zinc-400 hover:underline"
              aria-roledescription="edit-button"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              aria-label={deleteAriaLabel}
              className="mt-1 text-sm text-rose-600 dark:text-rose-400 hover:underline"
              aria-roledescription="delete-button"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}