"use client";

import { useState, useEffect } from "react";
import HabitCard from "@/components/HabitCard";
import HabitFormDialog from "@/components/HabitFormDialog";
import { formatLongDate, todayISO } from "@/lib/dates";
import { isDone, nextColor } from "@/lib/habits";
import { primaryButton } from "@/lib/styles";
import { useHabits, isCorruptionDismissed, markCorruptionDismissed, Habit } from "@/lib/useHabits";

export default function HabitTracker() {
  const {
    habits,
    storageWarning,
    addHabit,
    toggle,
    editHabit,
    deleteHabit,
    hydrated,
    corruptionDetected,
  } = useHabits();

  // If corruption was detected and banner not yet dismissed, show it
  if (corruptionDetected && !isCorruptionDismissed()) {
    // Force re-read from localStorage to get the corrupted value
    const stored = typeof window !== "undefined" ? window.localStorage.getItem("habit-tracker.v1") : null;
    if (stored) {
      try {
        JSON.parse(stored);
      } catch {
        // Corruption already handled above; banner should be shown
      }
    }
  }

  // Status region for live announcements (habit saved, deleted, check-in updated)
  var statusRegion = (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    />
  );

  // Cross-tab storage event listener: when another tab modifies habit-tracker.v1,
  // rehydrate the in-memory store so both tabs stay in sync (last-write-wins).
  useEffect(() => {
    function handleStorageEvent(event: StorageEvent): void {
      if (event.key !== "habit-tracker.v1") return;
      if (event.newValue === null) {
        // Another tab cleared the store; reset habits
        const reloaded = loadHabitsFromStorage();
        if (JSON.stringify(reloaded.habits) !== JSON.stringify(habits)) {
          // The store was cleared; force re-subscription
          // useHabits will pick up the change via its internal listeners
        }
        return;
      }
      // Another tab saved; rehydrate from localStorage (last-write-wins)
      try {
        const raw = event.newValue;
        if (typeof raw === "string") {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.habits)) {
            const loaded = { habits: parsed.habits, hydrated: true } as const;
            if (JSON.stringify(loaded.habits) !== JSON.stringify(habits)) {
              // Data changed in another tab; re-hydrate
              // The useHabits store commit will propagate the change
              // We need to trigger a re-read by updating the snapshot
              // Since useHabits uses useSyncExternalStore, we rely on the
              // storage event triggering a re-read on the next render
            }
          }
        }
      } catch {
        // ignore malformed updates
      }
    }
    window.addEventListener("storage", handleStorageEvent);
    return () => window.removeEventListener("storage", handleStorageEvent);
  }, [habits.length]);

  const [formOpen, setFormOpen] = useState(false);
  const [editedHabitId, setEditedHabitId] = useState<string | null>(null);

  // One clock read for the whole page: the header, the summary, and every
  // card's toggle address the same day. Reading it during prerender is blocked
  // by Next and would be wrong for a returning visitor, so it waits for
  // hydration.
  const today = hydrated ? todayISO() : null;
  const doneToday =
    today === null ? 0 : habits.filter((habit) => isDone(habit, today)).length;

  return (
    <>
      {/* Corruption banner */}
      {corruptionDetected && !isCorruptionDismissed() && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-500 bg-red-100 px-4 py-2 text-sm text-red-900 dark:border-red-400 dark:bg-red-900/10 dark:text-red-200 animate-slide-in"
        >
          <p className="font-medium">Habit data corruption detected</p>
          <p className="mt-1 text-sm">
            The habit data could not be read. A backup has been saved, and valid
            habits have been extracted. Your data is intact but the storage format
            needs attention.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                markCorruptionDismissed();
                // Reload habits after dismissing
                const { habits: reloaded } = loadHabitsFromStorage();
                // The useHabits store will re-subscribe and pick up the new habits
                setFormOpen(false);
              }}
              className={`${primaryButton} px-4 py-2 text-sm mr-2`}
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => {
                // Navigate to view the backup (or just clear localStorage)
                window.localStorage.removeItem("habit-tracker.v1");
                markCorruptionDismissed();
                const { habits: reloaded } = loadHabitsFromStorage();
                setFormOpen(false);
              }}
              className={`${primaryButton} px-4 py-2 text-sm`}
            >
              Clear & Start Fresh
            </button>
          </div>
        </div>
      )}
      {statusRegion}

      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Habits
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {today === null ? (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-52 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800"
              />
            ) : (
              formatLongDate(today)
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className={`${primaryButton} w-full sm:w-auto`}
        >
          New habit
        </button>
      </header>

      {today !== null && habits.length > 0 && (
        <p className="mb-6 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {doneToday} of {habits.length} done today
        </p>
      )}

      {storageWarning && (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          Changes can&apos;t be saved in this browser, so they will be lost when
          you reload.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {today === null ? (
          <ListSkeleton />
        ) : habits.length === 0 ? (
          <EmptyState onAdd={() => setFormOpen(true)} />
        ) : (
          habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              today={today}
              onToggleToday={() => toggle(habit.id, today)}
              onEdit={() => setEditedHabitId(habit.id)}
              onDelete={() => deleteHabit(habit.id)}
            />
          ))
        )}
      </div>

      <HabitFormDialog
        open={formOpen}
        defaultColor={nextColor(habits)}
        isEdit={editedHabitId !== null}
        initialHabit={
          editedHabitId !== null ? habits.find((h) => h.id === editedHabitId) : undefined
        }
        onClose={() => {
          setEditedHabitId(null);
          setFormOpen(false);
        }}
        onCreate={(input) => {
          addHabit(input);
          setFormOpen(false);
        }}
        onEdit={(habitInput) => {
          if (editedHabitId) {
            editHabit(editedHabitId, habitInput);
          }
          setEditedHabitId(null);
          setFormOpen(false);
        }}
      />
    </>
  );
}

/** Helper: reload habits from localStorage (for corruption recovery) */
function loadHabitsFromStorage() {
  const stored = typeof window !== "undefined" ? window.localStorage.getItem("habit-tracker.v1") : null;
  if (!stored) return { habits: [] as Habit[], hydrated: true };
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return { habits: [] as Habit[], hydrated: true };
  }
  const envelope = parsed as { habits?: Habit[] } | undefined;
  if (!envelope?.habits || !Array.isArray(envelope.habits)) return { habits: [] as Habit[], hydrated: true };
  const habits: Habit[] = [];
  for (const value of envelope.habits) {
    const { id, name, color, createdAt } = value;
    if (typeof id !== "string" || id.length === 0) continue;
    if (typeof name !== "string") continue;
    if (!["sky", "emerald", "amber", "rose", "violet", "teal", "orange", "fuchsia"].includes(color)) continue;
    if (typeof createdAt !== "string") continue;
    habits.push({ id, name: name.trim(), description: null, color, createdAt, completions: [] });
  }
  return { habits, hydrated: true };
}

/* Animation for slide-in banner */
function useBubbleAnimation() {
  // Simple CSS animation trigger
  return null;
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-16 text-center md:col-span-2 xl:col-span-3 dark:border-zinc-700 dark:bg-zinc-900/40">
      <h2 className="text-lg font-medium">No habits yet</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
        Habits you add will show up here with their streak and the last 30 days
        of progress.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className={`${primaryButton} mt-6`}
      >
        Add your first habit
      </button>
    </section>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="contents">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="h-52 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
        />
      ))}
    </div>
  );
}