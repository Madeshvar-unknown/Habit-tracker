"use client";

import { useState } from "react";
import { COLOR_CLASSES } from "@/lib/colors";
import { useHabits } from "@/lib/useHabits";
import type { Habit, HabitInput } from "@/lib/types";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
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
    <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold mb-4">Notes</h2>
      <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
        Write notes about each habit below. Changes save automatically when you
        leave a cell.
      </p>

      {habits.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No habits yet. Add a habit, then come back to write its notes.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-zinc-900 dark:text-zinc-100">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th
                  className="text-left pb-3 font-medium text-zinc-600 dark:text-zinc-400 w-[35%]"
                >
                  Habit
                </th>
                <th
                  className="text-left pb-3 font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Notes
                </th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit) => (
                <tr
                  key={habit.id}
                  className="border-b border-zinc-100 dark:border-zinc-800/50 last:border-0"
                >
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: COLOR_CLASSES[habit.color].color }}
                        aria-hidden="true"
                      />
                      <span className="font-medium">{habit.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {habit.category}
                    </p>
                  </td>
                  <td className="py-4">
                    <div className="flex items-end gap-2">
                      <textarea
                        id={`habit-notes-${habit.id}`}
                        defaultValue={habit.notes ?? ""}
                        onBlur={(event) => saveNotes(habit.id, event.target.value)}
                        className={cn(
                          "w-full min-w-0 rounded-lg border border-zinc-300 bg-transparent px-2.5 py-1.5 text-base transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-100 dark:focus-visible:border-ring dark:focus-visible:ring-ring/50",
                          saved.has(habit.id) ? "ring-1 ring-emerald-500" : "",
                        )}
                        rows={3}
                        aria-label={`Notes for ${habit.name}`}
                        placeholder="Add notes…"
                      />
                      <AnimatePresence>
                        {saved.has(habit.id) && (
                          <motion.span
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={fadeTransition}
                            className="text-xs text-emerald-600 dark:text-emerald-400"
                          >
                            Saved
                          </motion.span>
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
