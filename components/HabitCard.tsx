"use client";

import { COLOR_CLASSES } from "@/lib/colors";
import { formatShortDate } from "@/lib/dates";
import { currentStreak, longestStreak, completionRate } from "@/lib/habits";
import { formatScheduleDays, formatTime, parseClockTime } from "@/lib/schedule";
import { useSettings } from "@/lib/settings";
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
import {
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  Trophy,
  Target,
} from "lucide-react";
import { cn } from "cn";
import { motion } from "motion/react";
import {
  ease,
  spring,
  transition as motionTransition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import type { Habit } from "@/lib/types";

type Props = {
  habit: Habit;
  today: string;
  onToggleToday: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onNotesClick?: () => void;
};

export default function HabitCard({ habit, today, onToggleToday, onEdit, onDelete, onNotesClick }: Props) {
  const { border, tint, fill } = COLOR_CLASSES[habit.color];
  const doneToday = habit.completions.includes(today);
  const current = currentStreak(habit.completions, habit.createdAt, today);
  const longest = longestStreak(habit.completions, habit.createdAt);
  const rate = completionRate(habit.completions, habit.createdAt, today);
  const { settings } = useSettings();

  const scheduledMinutes =
    habit.schedule === null ? null : parseClockTime(habit.schedule.time);
  const scheduledTime =
    habit.schedule === null || scheduledMinutes === null
      ? null
      : formatTime(scheduledMinutes, settings.timeFormat);

  // Aria label for the toggle button. It contains the visible "Done" label so
  // the accessible name still contains the text shown on screen (WCAG 2.5.3).
  const toggleAriaLabel =
    "Done — check in " + habit.name + " for " + formatShortDate(today);
  // Aria label for the Edit button
  const editAriaLabel = "Edit habit " + habit.name;
  // Aria label for the Delete button
  const deleteAriaLabel = "Delete habit " + habit.name + " permanently. This can't be undone.";
  // Constructed ID strings for ARIA
  const nameId = "habit-name-" + habit.id;
  const descId = "habit-desc-" + habit.id;
  const streakId = "habit-streak-" + habit.id;

  const toggleButtonClass = cn(
    "shrink-0 rounded-full border px-3.5 text-sm font-medium transition-all duration-300",
    doneToday
      ? cn(border, tint, "text-zinc-900 dark:text-zinc-50")
      : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700",
  );

  // Cards arrive with a short rise, leave with a quick fade, and glide to
  // their new place when the list around them changes.
  const enterTransition = useTempoTransition(spring.entrance);
  const exitTransition = useTempoTransition({
    ...motionTransition.fade,
    ease: ease.out,
  });

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: exitTransition }}
      transition={enterTransition}
      whileHover={{ y: -2 }}
      className={cn(
        "relative overflow-hidden group",
        doneToday ? tint : "",
      )}
      aria-labelledby={nameId}
      aria-describedby={descId + " " + streakId}
    >
      {/* Left color accent stripe matching the habit's color */}
      <span
        className={cn(
          "absolute left-0 top-0 bottom-0 w-1",
          fill,
          doneToday ? "opacity-100" : "opacity-60",
        )}
        aria-hidden="true"
      />
      <Card
        className={cn(
          "rounded-2xl border border-zinc-200 bg-white/85 p-0 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/85 hover:shadow-md transition-all duration-300 glass",
          doneToday ? "ring-1 ring-inset ring-primary/20" : "",
        )}
        style={
          doneToday
            ? {
                boxShadow: `0 0 24px ${COLOR_CLASSES[habit.color].color}40`,
              }
            : undefined
        }
      >
        <CardHeader className="flex items-start justify-between gap-3 px-5 pt-4 pb-1">
          <div className="min-w-0 flex-1 pl-4">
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
            {habit.notes !== null && (
              <p className="mt-1.5 line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">
                {habit.notes}
              </p>
            )}
            {scheduledTime !== null && habit.schedule !== null && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                <Clock aria-hidden="true" className="h-3 w-3 shrink-0" />
                {scheduledTime}
                {habit.schedule.days.length > 0 && (
                  <> · {formatScheduleDays(habit.schedule)}</>
                )}
              </p>
            )}
            <p id={streakId} className="mt-2 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
              {current > 0 && (
                <Flame className="h-3 w-3 text-amber-500 dark:text-amber-400" aria-hidden="true" />
              )}
              {current === 0 ? "No streak yet" : current + " day" + (current === 1 ? "" : "s") + " streak"}
              {current > 0 ? " — Best: " : ""}
              <Trophy className="h-3 w-3 text-zinc-400 dark:text-zinc-500 ml-0.5" aria-hidden="true" />
              {longest}
            </p>
            {rate !== null && (
              <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                <Target className="h-3 w-3 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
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
            size="lg"
          >
            {doneToday ? (
              <CheckCircle2
                aria-hidden="true"
                className="h-5 w-5 scale-110"
                style={{ color: COLOR_CLASSES[habit.color].color }}
              />
            ) : (
              <Check aria-hidden="true" className="h-4 w-4" />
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
              <Button
                onClick={onNotesClick}
                aria-label={`View notes for ${habit.name}`}
                variant="outline"
                size="sm"
                className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                aria-roledescription="notes-button"
              >
                <Edit3 className="h-3 w-3 mr-1" />
                Notes
              </Button>
          </div>
        </CardFooter>
      </Card>
    </motion.article>
  );
}
