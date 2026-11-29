import { COLOR_CLASSES } from "@/lib/colors";
import { formatShortDate } from "@/lib/dates";
import { currentStreak, longestStreak, completionRate } from "@/lib/habits";
import Heatmap from "@/components/Heatmap";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Habit } from "@/lib/types";

type Props = {
  habit: Habit;
  today: string;
  onToggleToday: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function HabitCard({ habit, today, onToggleToday, onEdit, onDelete }: Props) {
  const { border, tint } = COLOR_CLASSES[habit.color];
  const doneToday = habit.completions.includes(today);
  const current = currentStreak(habit.completions, habit.createdAt, today);
  const longest = longestStreak(habit.completions, habit.createdAt);
  const rate = completionRate(habit.completions, habit.createdAt, today);

  // Aria label for the toggle button
  const toggleAriaLabel = "Check in " + habit.name + " for " + formatShortDate(today);
  // Aria label for the Edit button
  const editAriaLabel = "Edit habit " + habit.name;
  // Aria label for the Delete button
  const deleteAriaLabel = "Delete habit " + habit.name + " permanently. This can't be undone.";
  // Constructed ID strings for ARIA
  const nameId = "habit-name-" + habit.id;
  const descId = "habit-desc-" + habit.id;
  const streakId = "habit-streak-" + habit.id;

  const toggleButtonClass =
    "w-[44px] h-[44px] shrink-0 rounded-full border px-0 text-sm font-medium transition-colors " +
    (doneToday
      ? border + " " + tint + " text-zinc-900 dark:text-zinc-50"
      : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700");

  return (
    <article
      className="relative overflow-hidden group"
      aria-labelledby={nameId}
      aria-describedby={descId + " " + streakId}
    >
      <Card className="rounded-2xl border border-zinc-200 bg-white p-0 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 hover:shadow-md transition-shadow duration-200">
        <CardHeader className="flex items-start justify-between gap-3 px-5 pt-4 pb-1">
          <div className="min-w-0 flex-1">
            <CardTitle id={nameId} className="text-lg font-medium break-words">
              {habit.name}
            </CardTitle>
            <Badge variant="outline" className="mt-1.5 text-[0.75rem] border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {habit.category}
            </Badge>
            {habit.description !== null && (
              <CardDescription id={descId} className="mt-1.5 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
                {habit.description}
              </CardDescription>
            )}
            <p id={streakId} className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {current === 0 ? "No streak yet" : current + " day" + (current === 1 ? "" : "s") + " streak"} — Best: {longest}
            </p>
            {rate !== null && (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {rate}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={doneToday}
            aria-label={toggleAriaLabel}
            onClick={onToggleToday}
            className={toggleButtonClass}
            aria-roledescription="check-button"
            size="icon-sm"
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
          </Button>
        </CardHeader>

        <CardContent className="px-5 pt-1">
          <Heatmap habit={habit} today={today} />
        </CardContent>

        <CardFooter className="px-5 pb-3">
          <div className="flex items-center gap-2">
            {onEdit && (
              <Button
                type="button"
                aria-label={editAriaLabel}
                onClick={onEdit}
                variant="outline"
                size="sm"
                className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                aria-roledescription="edit-button"
              >
                Edit
              </Button>
            )}
            {onDelete && (
              <Button
                type="button"
                aria-label={deleteAriaLabel}
                onClick={onDelete}
                variant="destructive"
                size="sm"
                className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                aria-roledescription="delete-button"
              >
                Delete
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    </article>
  );
}
