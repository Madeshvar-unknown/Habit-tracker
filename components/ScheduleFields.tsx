"use client";

import { Button } from "@/components/ui/button";
import { TimeInput } from "@/components/TimeInput";
import { useSettings } from "@/lib/settings";
import {
  WEEKDAY_ABBR,
  WEEKDAY_NAMES,
  findScheduleConflicts,
  normalizedDays,
} from "@/lib/schedule";
import type { Habit, HabitSchedule } from "@/lib/types";
import { TriangleAlert } from "lucide-react";
import { cn } from "cn";

type Props = {
  idPrefix: string;
  /** Every habit, so the overlap warning can find the other one. */
  habits: readonly Habit[];
  /** The habit being edited, which never warns about itself. */
  habitId?: string;
  /** The schedule being edited; null when the habit has no time. */
  schedule: HabitSchedule | null;
  onScheduleChange: (schedule: HabitSchedule | null) => void;
  /** Reports whether the typed time can be read, so saving can be held back. */
  onTimeValidityChange?: (valid: boolean) => void;
};

/**
 * The schedule section of the habit form: a start time, the days it repeats
 * on, and a warning when another habit is due at nearly the same time.
 *
 * Two habits sharing a time is allowed. It only earns a warning, because the
 * reminders would then arrive together.
 */
export function ScheduleFields({
  idPrefix,
  habits,
  habitId,
  schedule,
  onScheduleChange,
  onTimeValidityChange,
}: Props) {
  const { settings } = useSettings();

  const enabled = schedule !== null;
  const time = schedule?.time ?? "";
  const days = normalizedDays(schedule?.days ?? []);

  const conflicts =
    schedule === null
      ? []
      : findScheduleConflicts(
          habits,
          schedule,
          settings.notificationLeadMinutes,
          habitId,
        );

  function setEnabled(next: boolean) {
    if (!next) {
      onScheduleChange(null);
      onTimeValidityChange?.(true);
      return;
    }
    onScheduleChange({ time: "", days: [] });
  }

  function toggleDay(day: number) {
    const selected = new Set(days);
    if (selected.has(day)) {
      selected.delete(day);
    } else {
      selected.add(day);
    }
    onScheduleChange({ time, days: [...selected].sort((a, b) => a - b) });
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium">
        Schedule{" "}
        <span className="font-normal text-zinc-500">(optional)</span>
      </legend>

      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          className="size-4 accent-primary"
        />
        Set a start time
      </label>

      {enabled && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-time`} className="text-sm font-medium">
              Start time
            </label>
            <TimeInput
              id={`${idPrefix}-time`}
              value={time}
              format={settings.timeFormat}
              onChange={(next) => onScheduleChange({ time: next, days })}
              onValidityChange={onTimeValidityChange}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span id={`${idPrefix}-repeat`} className="text-sm font-medium">
              Repeat
            </span>
            <div
              role="group"
              aria-labelledby={`${idPrefix}-repeat`}
              className="flex flex-wrap gap-1.5"
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={days.length === 0}
                onClick={() => onScheduleChange({ time, days: [] })}
                className={cn(
                  "rounded-md",
                  days.length === 0 &&
                    "bg-primary text-primary-foreground hover:bg-primary/80",
                )}
              >
                Every day
              </Button>
              {WEEKDAY_ABBR.map((abbr, day) => {
                const selected = days.includes(day);
                return (
                  <Button
                    key={day}
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-pressed={selected}
                    aria-label={WEEKDAY_NAMES[day]}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "rounded-md",
                      selected
                        ? "bg-primary text-primary-foreground hover:bg-primary/80"
                        : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
                    )}
                  >
                    {abbr}
                  </Button>
                );
              })}
            </div>
          </div>

          {conflicts.length > 0 && (
            <p
              role="status"
              className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>{conflictMessage(conflicts)}</span>
            </p>
          )}
        </>
      )}
    </fieldset>
  );
}

function conflictMessage(conflicts: readonly Habit[]): string {
  const names = conflicts.map((habit) => `"${habit.name}"`);
  const subject =
    names.length === 1
      ? `${names[0]} is`
      : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are`;

  return `${subject} due at nearly the same time. Both reminders may arrive together.`;
}
