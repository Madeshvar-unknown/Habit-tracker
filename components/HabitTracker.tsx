"use client";

import { useState } from "react";
import { useSafeRouter } from "@/lib/useSafeRouter";
import HabitCard from "@/components/HabitCard";
import HabitFormDialog from "@/components/HabitFormDialog";
import { formatLongDate, todayISO } from "@/lib/dates";
import { nextColor, categoriesOf, filterHabits, type HabitFilter } from "@/lib/habits";
import { useHabits, isCorruptionDismissed, markCorruptionDismissed } from "@/lib/useHabits";
import { Button } from "@/components/ui/button";
import { TodayProgress } from "@/components/TodayProgress";
import YearCalendar from "@/components/YearCalendar";
import { BackupControls } from "@/components/BackupControls";
import { HabitFilterBar } from "@/components/HabitFilterBar";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { SettingsDialog } from "@/components/SettingsDialog";
import { ScheduledReminders } from "@/components/ScheduledReminders";
import { Plus, Settings } from "lucide-react";

export default function HabitTracker() {
  const router = useSafeRouter();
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

  const [formOpen, setFormOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editedHabitId, setEditedHabitId] = useState<string | null>(null);
  const [filter, setFilter] = useState<HabitFilter>({
    category: "all",
    status: "all",
  });

  // One clock read for the whole page
  const today = hydrated ? todayISO() : null;

  const visible = today === null ? [] : filterHabits(habits, filter, today);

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
            <Button
              onClick={() => {
                markCorruptionDismissed();
                setFormOpen(false);
              }}
              variant="outline"
              size="sm"
            >
              Dismiss
            </Button>
            <Button
              onClick={() => {
                // Navigate to view the backup (or just clear localStorage)
                window.localStorage.removeItem("habit-tracker.v1");
                markCorruptionDismissed();
                setFormOpen(false);
              }}
              variant="destructive"
              size="sm"
            >
              Clear & Start Fresh
            </Button>
          </div>
        </div>
      )}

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
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <ThemeSwitcher />
          <Button
            type="button"
            onClick={() => setSettingsOpen(true)}
            variant="outline"
            size="icon"
            aria-label="Settings"
          >
            <Settings aria-hidden="true" />
          </Button>
          <Button
            type="button"
            onClick={() => setFormOpen(true)}
            variant="outline"
            className="w-full sm:w-auto"
          >
            <Plus data-icon="inline-start" />
            New habit
          </Button>
          <BackupControls
            habits={habits}
            hydrated={hydrated}
            today={today}
          />
        </div>
      </header>

      {today !== null && (
        <>
          <TodayProgress habits={habits} today={today} />

          {habits.length > 0 && (
            <div className="mb-6">
              <YearCalendar habits={habits} today={today} />
            </div>
          )}

          <HabitFilterBar
            habits={habits}
            today={today}
            filter={filter}
            onFilterChange={setFilter}
          />
        </>
      )}

      <ScheduledReminders habits={habits} />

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
        ) : visible.length === 0 ? (
          habits.length === 0 ? (
            <EmptyState onAdd={() => setFormOpen(true)} />
          ) : (
            <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-16 text-center md:col-span-2 xl:col-span-3 dark:border-zinc-700 dark:bg-zinc-900/40">
              <h2 className="text-lg font-medium">No habits match these filters</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                Adjust the category or status filter to see your habits.
              </p>
              <Button
                onClick={() => setFilter({ category: "all", status: "all" })}
                className="mt-6"
              >
                Clear filters
              </Button>
            </section>
          )
        ) : (
          visible.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              today={today}
              onToggleToday={() => toggle(habit.id, today)}
              onEdit={() => {
                setEditedHabitId(habit.id);
                setFormOpen(true);
              }}
              onDelete={() => {
                if (
                  window.confirm(
                    `Delete "${habit.name}"? Its check-in history will be permanently removed. This can't be undone.`,
                  )
                ) {
                  deleteHabit(habit.id);
                }
              }}
              onNotesClick={() => router?.push(`/habits/${habit.id}`)}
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
        categories={categoriesOf(habits)}
        habits={habits}
      />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-16 text-center md:col-span-2 xl:col-span-3 dark:border-zinc-700 dark:bg-zinc-900/40">
      <h2 className="text-lg font-medium">No habits yet</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
        Habits you add will show up here with their streak and the last 30 days
        of progress.
      </p>
      <Button
        onClick={onAdd}
        className="mt-6"
      >
        Add your first habit
      </Button>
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
