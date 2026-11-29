"use client";

import { cn } from "cn";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { todayProgress } from "@/lib/habits";
import { Flame } from "lucide-react";
import type { Habit } from "@/lib/types";

type TodayProgressProps = {
  habits: readonly Habit[];
  today: string;
};

/**
 * Always-visible, accessible summary of today's completion, independent of
 * filters. Returns null when there are no habits eligible today.
 */
export function TodayProgress({ habits, today }: TodayProgressProps) {
  const { done, total, percent } = todayProgress(habits, today);

  if (total === 0) return null;

  const isAllDone = percent === 100;

  return (
    <div className="mb-6 flex items-center gap-4">
      <div className="relative flex-1 h-3 w-full overflow-hidden rounded-full bg-muted">
        <Progress
          value={percent}
          className="h-3 w-full overflow-hidden rounded-full"
          aria-label="Today's progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${done} of ${total} habits done today`}
        >
          <ProgressTrack className="relative h-full w-full items-center overflow-x-hidden rounded-full">
            <ProgressIndicator
              className={cn(
                "h-full transition-all duration-300 ease-out motion-reduce:transition-none",
                isAllDone ? "bg-emerald-500" : "",
              )}
              style={{
                width: `${percent}%`,
                background: isAllDone
                  ? ""
                  : `linear-gradient(to right, var(--primary), var(--ring))`,
              }}
            />
          </ProgressTrack>
        </Progress>
      </div>

      {/* Circular progress ring badge showing today's percentage */}
      <div className="relative size-10 shrink-0">
        <svg
          className="size-10 transform -rotate-90"
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="20"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
            className="text-muted-foreground"
          />
          <circle
            cx="24"
            cy="24"
            r="20"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
            className="text-primary transition-all duration-300 ease-out motion-reduce:transition-none"
            strokeDasharray="125.6"
            strokeDashoffset={`${125.6 - (125.6 * percent) / 100}`}
            strokeLinecap="round"
          />
        </svg>
        <span
          className="absolute -inset-0.5 flex size-full items-center justify-center text-[0.65rem] font-bold text-foreground leading-none"
          aria-hidden="true"
        >
          {percent}%
        </span>
      </div>

      <div className="flex flex-col leading-none">
        <span className="text-sm font-medium text-foreground">
          {done} of {total} done today · {percent}%
        </span>
        {isAllDone && (
          <span className="mt-0.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-medium dark:bg-emerald-900 dark:text-emerald-100">
            <Flame className="mr-1 h-3 w-3" /> All done
          </span>
        )}
      </div>
    </div>
  );
}
