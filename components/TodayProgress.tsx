"use client";

import { useEffect, useRef } from "react";
import { cn } from "cn";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { todayProgress } from "@/lib/habits";
import { COLOR_CLASSES } from "@/lib/colors";
import { onPunch, punchFrom } from "@/lib/punch";
import { punchCell } from "@/components/PunchMark";
import type { Habit } from "@/lib/types";
import { m } from "motion/react";
import { spring, useTempoTransition } from "@animate-ui/react/utils/motion";

type TodayProgressProps = {
  habits: readonly Habit[];
  today: string;
  /** Punch a habit in or out. Omitted when the strip is read only. */
  onToggle?: (habitId: string) => void;
};

/**
 * Today's card: one square slot per habit, punched when the habit is kept.
 *
 * The ring of old days gave a proportion but no picture of which habit was
 * waiting. A slot per habit is the punch card's own layout, and it doubles as
 * the fastest way to check in: the slot is the button.
 *
 * Every slot carries the habit's name under it, so the strip reads as today's
 * list rather than a row of anonymous letters. The slots share the width of
 * the card: one row of seven on a desktop, four across and folded on a phone.
 */
export function TodayProgress({ habits, today, onToggle }: TodayProgressProps) {
  const { done, total, percent } = todayProgress(habits, today);
  const stripRef = useRef<HTMLDivElement>(null);

  // The same set the progress counts: habits that exist as of today.
  const slots = habits.filter((habit) => habit.createdAt <= today);

  // Staggered entrance for the day strip slots — each slot rises in turn.
  const slotEnter = useTempoTransition({
    ...spring.entrance,
    delay: 0,
  });

  // The slot that took the punch answers on the same beat as the mark.
  useEffect(
    () =>
      onPunch((event) => {
        if (event.date !== today) return;
        const slot = stripRef.current?.querySelector<HTMLElement>(
          `[data-punch-slot="${event.habitId}"]`,
        );
        punchCell(slot);
      }),
    [today],
  );

  if (total === 0) return null;

  const isAllDone = percent === 100;

  // The first habit still waiting keeps a faint breath on its square: it is
  // the next thing to punch.
  const waitingId = slots.find((habit) => !habit.completions.includes(today))?.id;

  return (
    <section
      aria-label="Today"
      className="mb-8 border border-border bg-band px-4 py-4 text-band-foreground sm:px-5 sm:py-5"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-mono text-[11px] tracking-[0.18em] text-band-muted uppercase">
          today
        </h2>
        <p className="font-mono text-[11px] tracking-[0.08em] uppercase">
          <span className="text-base leading-none tabular-nums text-band-foreground">
            {done}
          </span>
          <span className="text-band-muted"> / {total}</span>
          <span aria-hidden="true" className="px-1.5 text-band-muted/50">
            ·
          </span>
          <span className="tabular-nums text-band-muted">{percent}%</span>
        </p>
      </div>

      {/* The rule sits directly under the count, so the number and the bar
          read as one statement instead of two. */}
      <Progress
        value={percent}
        className="mt-3 h-[2px] w-full gap-0"
        aria-label="Today's progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${done} of ${total} habits done today`}
      >
        <ProgressTrack className="relative h-full w-full items-center overflow-x-hidden rounded-[1px] bg-band-muted/25">
          <ProgressIndicator
            className={cn(
              "h-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
              isAllDone ? "bg-primary" : "bg-band-foreground",
            )}
            style={{ width: `${percent}%` }}
          />
        </ProgressTrack>
      </Progress>

      <div
        ref={stripRef}
        className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(64px,1fr))] gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fit,minmax(88px,1fr))] lg:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]"
      >
        {slots.map((habit, index) => {
          const isDone = habit.completions.includes(today);
          const swatch = COLOR_CLASSES[habit.color];
          const label = isDone
            ? `${habit.name}, done today. Undo check-in.`
            : `${habit.name}, not done today. Check in.`;
          const initial = habit.name.trim().charAt(0).toUpperCase() || "·";

          return (
            <m.div
              key={habit.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                ...slotEnter,
                delay: index * 0.05,
              }}
              className="flex min-w-0 flex-col items-center gap-2"
            >
              <m.button
                type="button"
                data-punch-slot={habit.id}
                data-waiting={habit.id === waitingId ? "true" : undefined}
                aria-label={label}
                disabled={!onToggle}
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.03 }}
                onClick={(event) => {
                  if (!onToggle) return;
                  punchFrom(event.currentTarget, habit.id, today, swatch.color);
                  onToggle(habit.id);
                }}
                className={cn(
                  "punch-slot flex size-11 shrink-0 items-center justify-center rounded-[3px] border font-mono text-sm font-medium",
                  isDone
                    ? "border-transparent"
                    : "border-band-muted/40 bg-band-foreground/[0.04] text-band-muted hover:border-band-foreground hover:text-band-foreground",
                )}
                style={isDone ? { backgroundColor: swatch.color } : undefined}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "leading-none",
                    isDone ? "text-[#0b0c08]" : "text-band-muted",
                  )}
                >
                  {initial}
                </span>
              </m.button>
              <span className="line-clamp-2 min-h-[26px] w-full break-words text-center font-mono text-[10px] leading-[1.3] tracking-[0.02em] text-band-muted uppercase lg:min-h-[13px]">
                {habit.name}
              </span>
            </m.div>
          );
        })}
      </div>
    </section>
  );
}
