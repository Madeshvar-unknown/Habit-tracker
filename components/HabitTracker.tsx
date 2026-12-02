"use client";

import { useState } from "react";
import { useSafeRouter } from "@/lib/useSafeRouter";
import HabitCard from "@/components/HabitCard";
import HabitFormDialog from "@/components/HabitFormDialog";
import { formatLongDate, todayISO } from "@/lib/dates";
import { nextColor, categoriesOf, filterHabits, type HabitFilter } from "@/lib/habits";
import { useHabits, isCorruptionDismissed, markCorruptionDismissed } from "@/lib/useHabits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { TodayProgress } from "@/components/TodayProgress";
import YearCalendar from "@/components/YearCalendar";
import { HabitFilterBar } from "@/components/HabitFilterBar";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { SettingsDialog } from "@/components/SettingsDialog";
import { ScheduledReminders } from "@/components/ScheduledReminders";
import type { HabitColor } from "@/lib/colors";
import { Plus, Settings, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  transition as motionTransition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";

type Starter = { name: string; category: string; color: HabitColor };

/** One-tap habits offered on the empty state, so a first check-in is a tap away. */
const STARTERS: readonly Starter[] = [
  { name: "Drink Water", category: "Health", color: "sky" },
  { name: "Read 15m", category: "Mind", color: "violet" },
  { name: "Workout", category: "Fitness", color: "emerald" },
];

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

  const fadeTransition = useTempoTransition(motionTransition.fade);

  const visible = today === null ? [] : filterHabits(habits, filter, today);
  const hasHabits = habits.length > 0;

  function addStarter(starter: Starter) {
    addHabit({
      name: starter.name,
      description: null,
      category: starter.category,
      color: starter.color,
      schedule: null,
      notes: null,
    });
  }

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

      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
            Habits
          </h1>
          <p className="truncate text-xs text-muted-foreground sm:text-sm">
            {today === null ? (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800"
              />
            ) : (
              formatLongDate(today)
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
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
          {hasHabits && (
            <Button
              type="button"
              onClick={() => setFormOpen(true)}
              aria-label="New habit"
              size="sm"
              className="rounded-full px-3"
            >
              <Plus data-icon="inline-start" />
              New
            </Button>
          )}
        </div>
      </header>

      {today !== null && (
        <>
          <TodayProgress habits={habits} today={today} />

          {hasHabits && (
            <>
              <div className="mb-6">
                <YearCalendar habits={habits} today={today} />
              </div>

              <HabitFilterBar
                habits={habits}
                today={today}
                filter={filter}
                onFilterChange={setFilter}
              />
            </>
          )}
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
        <AnimatePresence initial={false}>
          {today === null ? (
            <ListSkeleton key="skeleton" />
          ) : visible.length === 0 ? (
            habits.length === 0 ? (
              <EmptyState
                key="empty"
                onAdd={() => setFormOpen(true)}
                onQuickAdd={addStarter}
              />
            ) : (
              <motion.section
                key="no-match"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={fadeTransition}
                className="col-span-full rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center"
              >
                <h2 className="text-lg font-medium">No habits match these filters</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                  Adjust the category or status filter to see your habits.
                </p>
                <Button
                  onClick={() => setFilter({ category: "all", status: "all" })}
                  className="mt-6"
                >
                  Clear filters
                </Button>
              </motion.section>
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
        </AnimatePresence>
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
        habits={habits}
        hydrated={hydrated}
        today={today}
      />
    </>
  );
}

function EmptyState({
  onAdd,
  onQuickAdd,
}: {
  onAdd: () => void;
  onQuickAdd: (starter: Starter) => void;
}) {
  const fadeTransition = useTempoTransition(motionTransition.fade);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={fadeTransition}
      className="col-span-full"
    >
      <Empty className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Sparkles aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle className="text-lg">No habits yet</EmptyTitle>
          <EmptyDescription>
            Habits you add show up here with their streak and the last 30 days
            of progress.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onAdd} className="w-full sm:w-auto">
            <Plus data-icon="inline-start" />
            Add your first habit
          </Button>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {STARTERS.map((starter) => (
              <Button
                key={starter.name}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onQuickAdd(starter)}
              >
                <Plus data-icon="inline-start" />
                {starter.name}
              </Button>
            ))}
          </div>
        </EmptyContent>
      </Empty>
    </motion.div>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="contents">
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-52 rounded-2xl" />
      ))}
    </div>
  );
}
