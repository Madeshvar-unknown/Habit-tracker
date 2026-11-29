"use client";

import { cn } from "cn";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { todayProgress } from "@/lib/habits";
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
    <div className="mb-6 flex items-center gap-3">
      <Progress
        value={percent}
        className="flex-1 h-2 w-full overflow-hidden rounded-full bg-muted"
        aria-label="Today's progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${done} of ${total} habits done today`}
      >
        <ProgressTrack className="relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted">
          <ProgressIndicator
            className={cn(
              "h-full transition-all duration-300 ease-out motion-reduce:transition-none",
              isAllDone ? "bg-emerald-500" : "bg-primary",
            )}
            style={{ width: `${percent}%` }}
          />
        </ProgressTrack>
      </Progress>
      <span className="text-sm font-medium text-foreground">
        {done} of {total} done today · {percent}%
      </span>
      {isAllDone && (
        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-medium dark:bg-emerald-900 dark:text-emerald-100">
          All done
        </span>
      )}
    </div>
  );
}
