"use client";

import { useState } from "react";
import { COLOR_CLASSES } from "@/lib/colors";
import { useHabits } from "@/lib/useHabits";
import { sanitizeHtml } from "@/lib/storage";
import type { Habit, HabitInput } from "@/lib/types";
import { cn } from "cn";
import { AnimatePresence, m } from "motion/react";
import {
  transition as motionTransition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";

/**
 * A table listing every habit with an editable notes cell. The user writes
 * notes directly in tabular form; each cell saves on blur. Notes travel with
 * the habit and are removed when the habit is deleted.
 */
export default function NotesTable({ habits }: { habits: readonly Habit[] }) {
  const { editHabit } = useHabits();
  // Habit ids whose notes were saved in the last moment, shown as a check.
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const fadeTransition = useTempoTransition(motionTransition.fade);

  function saveNotes(habitId: string, value: string): void {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return;

    const input: HabitInput = {
      name: habit.name,
      description: habit.description,
      category: habit.category,
      color: habit.color,
      schedule: habit.schedule,
      notes: value.trim() || null,
    };

    editHabit(habitId, input);
    setSaved((prev) => new Set(prev).add(habitId));
    setTimeout(() => {
      setSaved((current) => {
        const next = new Set(current);
        next.delete(habitId);
        return next;
      });
    }, 1500);
  }

  return (
    <section className="mb-6 rounded-lg border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            Notes
          </h2>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            Write notes about each habit below. Changes save automatically when
            you leave a cell.
          </p>
        </div>
      </div>

      {habits.length === 0 ? (
        <p className="mt-6 font-mono text-[11px] text-muted-foreground">
          No habits yet. Add a habit, then come back to write its notes.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm text-foreground">
            <thead>
              <tr className="border-b border-border bg-muted/10">
                <th
                  className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-[0.08em] w-[35%]"
                >
                  Habit
                </th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-[0.08em]">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit) => (
                <tr
                  key={habit.id}
                  className="border-b border-border/60 last:border-0 transition-colors duration-200 motion-reduce:transition-none group"
                >
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: COLOR_CLASSES[habit.color].color }}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-foreground">{habit.name}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
                      {habit.category}
                    </p>
                  </td>
                  <td className="py-4">
                    <div className="flex items-end gap-2">
                      <textarea
                        id={`habit-notes-${habit.id}`}
                        defaultValue={sanitizeHtml(habit.notes ?? "")}
                        onBlur={(event) => saveNotes(habit.id, event.target.value)}
                        className={cn(
                          "w-full min-w-0 rounded-[3px] border border-border bg-transparent px-2.5 py-1.5 text-base font-mono text-[11px] transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring motion-reduce:transition-none",
                          saved.has(habit.id) ? "border-emerald-500 ring-1 ring-emerald-500" : "",
                        )}
                        rows={3}
                        aria-label={`Notes for ${habit.name}`}
                        placeholder="Add notes…"
                      />
                      <AnimatePresence>
                        {saved.has(habit.id) && (
                          <m.span
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={fadeTransition}
                            className="mt-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400"
                          >
                            Saved
                          </m.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
