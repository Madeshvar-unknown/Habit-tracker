"use client";

import { COLOR_CLASSES } from "@/lib/colors";
import { formatShortDate } from "@/lib/dates";
import { currentStreak, longestStreak, completionRate } from "@/lib/habits";
import { sanitizeHtml } from "@/lib/storage";
import { formatScheduleDays, formatTime, parseClockTime } from "@/lib/schedule";
import { useSettings } from "@/lib/settings";
import Link from "next/link";
import Heatmap from "@/components/Heatmap";
import { Button } from "@/components/ui/button";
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
  Flame,
  NotebookPen,
  Pencil,
  Trophy,
} from "lucide-react";
import { cn } from "cn";
import { m } from "motion/react";
import {
  ease,
  spring,
  transition as motionTransition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { punchFrom } from "@/lib/punch";
import type { Habit } from "@/lib/types";

type Props = {
  habit: Habit;
  today: string;
  onToggleToday: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Stagger delay in seconds, so cards enter one after another. */
  staggerDelay?: number;
};

export default function HabitCard({
  habit,
  today,
  onToggleToday,
  onEdit,
  onDelete,
  staggerDelay = 0,
}: Props) {
  const { border, tint, fill, color, hoverTint } = COLOR_CLASSES[habit.color];
  const doneToday = habit.completions.includes(today);
  const current = currentStreak(habit.completions, habit.createdAt, today);
  const longest = longestStreak(habit.completions, habit.createdAt);
  const rate = completionRate(habit.completions, habit.createdAt, today);
  const { settings } = useSettings();

  const scheduledMinutes =
    habit.schedule === null
      ? null
      : parseClockTime(sanitizeHtml(habit.schedule.time));
  const scheduledTime =
    habit.schedule === null || scheduledMinutes === null
      ? null
      : formatTime(scheduledMinutes, settings.timeFormat);

  // Never render a timing row whose schedule time is empty or only markup:
  // a habit without a real time shows no schedule line at all.
  const showSchedule = scheduledTime !== null && habit.schedule !== null;

  // Aria label for the toggle button. It contains the visible "Done" label so
  // the accessible name still contains the text shown on screen (WCAG 2.5.3).
  const toggleAriaLabel =
    "Done: check in " + habit.name + " for " + formatShortDate(today);
  // Aria label for the Edit button
  const editAriaLabel = "Edit habit " + habit.name;
  // Aria label for the Delete button
  const deleteAriaLabel = "Delete habit " + habit.name + " permanently. This can't be undone.";
  // Constructed ID strings for ARIA
  const nameId = "habit-name-" + habit.id;
  const descId = "habit-desc-" + habit.id;
  const streakId = "habit-streak-" + habit.id;

  // Only point at ids that exist: a dangling `aria-describedby` reference is
  // an accessibility error of its own.
  const describedBy =
    [habit.description !== null ? descId : null, streakId]
      .filter(Boolean)
      .join(" ");

  // The stamp plate: a round punch that carries the habit's ink once it has
  // been struck, and a hollow ring while it is still waiting.
  const toggleButtonClass = cn(
    "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium",
    doneToday
      ? cn(border, tint, "text-foreground")
      : cn(
          "border-foreground/25 bg-transparent text-foreground",
          hoverTint,
          "hover:border-foreground hover:bg-foreground hover:text-background",
        ),
  );

  // Cards arrive with a short rise, leave with a quick fade, and glide to
  // their new place when the list around them changes.
  const enterTransition = useTempoTransition({
    ...spring.entrance,
    delay: staggerDelay,
  });
  const exitTransition = useTempoTransition({
    ...motionTransition.fade,
    ease: ease.out,
  });

  return (
    <m.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: exitTransition }}
      transition={enterTransition}
      whileHover={{ y: -2 }}
      className={cn("group relative")}
      aria-labelledby={nameId}
      aria-describedby={describedBy}
    >
      {/* Left color accent stripe matching the habit's color */}
      <span
        className={cn(
          "absolute top-0 bottom-0 left-0 w-[3px]",
          fill,
          doneToday ? "opacity-100" : "opacity-45",
          "group-hover:opacity-100 transition-opacity duration-200 motion-reduce:transition-none",
        )}
        aria-hidden="true"
      />
      <Card
        className={cn(
          "gap-0 rounded-lg border border-border bg-card p-0 transition-colors duration-200 group-hover:border-foreground/35 motion-reduce:transition-none",
        )}
      >
        <CardHeader className="flex items-start justify-between gap-4 px-5 pt-4 pb-0">
          <div className="min-w-0 flex-1 pl-3">
            <CardTitle
              id={nameId}
              render="h3"
              className="break-words text-xl leading-tight font-semibold tracking-tight text-foreground"
            >
              {habit.name}
            </CardTitle>

            {habit.description !== null && (
              <CardDescription
                id={descId}
                className="mt-1.5 line-clamp-1 text-sm text-muted-foreground"
              >
                {habit.description}
              </CardDescription>
            )}

            {/* One line of facts: what it is, how often it lands, the streak.
                Each fact carries its own separator, so a separator never ends
                a line on its own. */}
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
              {(
                [
                  <span key="category" className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-[1px]"
                      style={{ backgroundColor: color }}
                    />
                    {habit.category}
                  </span>,
                  rate !== null ? <span key="rate">{rate}</span> : null,
                  <span
                    key="streak"
                    id={streakId}
                    className="inline-flex items-center gap-1"
                  >
                    {current > 0 && (
                      <Flame
                        className="h-3 w-3 text-amber-600 dark:text-amber-500"
                        aria-hidden="true"
                      />
                    )}
                    {current === 0
                      ? "No streak yet"
                      : current + " day" + (current === 1 ? "" : "s") + " streak"}
                  </span>,
                  longest > 0 ? (
                    <span
                      key="longest"
                      className="inline-flex items-center gap-1"
                    >
                      <Trophy
                        className="h-3 w-3 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="sr-only">Longest streak</span>
                      best {longest}
                    </span>
                  ) : null,
                ] as const
              )
                .filter((item) => item !== null)
                .map((item, index) => (
                  <span key={item.key} className="inline-flex shrink-0 items-center gap-2">
                    {index > 0 && (
                      <span
                        aria-hidden="true"
                        className="inline-block size-[3px] rounded-full bg-current"
                      />
                    )}
                    {item}
                  </span>
                ))}
            </p>

            {habit.notes !== null && (
              <p
                className="mt-2 line-clamp-2 border-l pl-2.5 text-sm text-muted-foreground"
                style={{
                  borderColor: color + "66",
                }}
              >
                {sanitizeHtml(habit.notes)}
              </p>
            )}

            {showSchedule && habit.schedule && (
              <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
                <Clock aria-hidden="true" className="h-3 w-3 shrink-0" />
                {scheduledTime}
                {habit.schedule.days.length > 0 && (
                  <> · {formatScheduleDays(habit.schedule)}</>
                )}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={doneToday}
            aria-label={toggleAriaLabel}
            onClick={(event) => {
              punchFrom(event.currentTarget, habit.id, today, color);
              onToggleToday();
            }}
            className={toggleButtonClass}
            aria-roledescription="check-button"
            size="lg"
          >
            {doneToday ? (
              <CheckCircle2
                aria-hidden="true"
                className="h-5 w-5"
                style={{ color }}
              />
            ) : (
              <Check aria-hidden="true" className="h-4 w-4" />
            )}
            Done
          </Button>
        </CardHeader>

        <CardContent className="px-5 pt-4">
          <Heatmap habit={habit} today={today} />
        </CardContent>

        <CardFooter className="mt-4 gap-1 border-t border-border bg-transparent px-5 py-2.5">
          {onEdit && (
            <Button
              type="button"
              aria-label={editAriaLabel}
              onClick={onEdit}
              variant="ghost"
              size="sm"
              className="link-draw rounded-none px-1.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase hover:bg-transparent hover:text-foreground"
              aria-roledescription="edit-button"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          )}
          {onDelete && (
            <Button
              type="button"
              aria-label={deleteAriaLabel}
              onClick={onDelete}
              variant="ghost"
              size="sm"
              className="link-draw rounded-none px-1.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase hover:bg-transparent hover:text-destructive"
              aria-roledescription="delete-button"
            >
              Delete
            </Button>
          )}
          {/* Notes is a real link: it can be opened in a new tab, copied,
              and the route transition between the two pages plays. */}
          <Button
            render={<Link href={`/habits/${habit.id}`} />}
            nativeButton={false}
            aria-label={`View notes for ${habit.name}`}
            variant="ghost"
            size="sm"
            className="link-draw ml-auto rounded-none px-1.5 font-mono text-[11px] tracking-[0.08em] text-foreground uppercase hover:bg-transparent hover:text-foreground"
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            Notes
          </Button>
        </CardFooter>
      </Card>
    </m.article>
  );
}
