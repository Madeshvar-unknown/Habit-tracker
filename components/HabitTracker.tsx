"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import HabitCard from "@/components/HabitCard";
import { formatLongDate, todayISO } from "@/lib/dates";
import { nextColor, categoriesOf, filterHabits, currentStreak, type HabitFilter } from "@/lib/habits";
import { useHabits, isCorruptionDismissed, markCorruptionDismissed } from "@/lib/useHabits";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { ScheduledReminders } from "@/components/ScheduledReminders";
import { LiveClock } from "@/components/LiveClock";
import { PunchMark } from "@/components/PunchMark";
import type { HabitColor } from "@/lib/colors";
import type { Habit } from "@/lib/types";
import { Plus, Settings } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import {
  transition as motionTransition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { HomeHero } from "@/components/HomeHero";

/**
 * The two dialogs are only needed once the user asks for them, and they pull
 * in the whole overlay toolkit � dialog, select, tabs, switches. They load on
 * demand so the first paint of the app does not wait for them.
 */
const HabitFormDialog = dynamic(
  () => import("@/components/HabitFormDialog"),
  { ssr: false },
);
const SettingsDialog = dynamic(
  () => import("@/components/SettingsDialog").then((mod) => mod.SettingsDialog),
  { ssr: false },
);

type Starter = { name: string; category: string; color: HabitColor };

/** One-tap habits offered on the empty state, so a first check-in is a tap away. */
const STARTERS: readonly Starter[] = [
  { name: "Drink Water", category: "Health", color: "sky" },
  { name: "Read 15m", category: "Mind", color: "violet" },
  { name: "Workout", category: "Fitness", color: "emerald" },
];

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

  const [formOpen, setFormOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // The dialogs stay mounted once they have been opened, so their exit
  // animation can play and their code is only fetched once it is needed.
  const [formMounted, setFormMounted] = useState(false);
  const [settingsMounted, setSettingsMounted] = useState(false);
  const [editedHabitId, setEditedHabitId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [filter, setFilter] = useState<HabitFilter>({
    category: "all",
    status: "all",
  });

  // One clock read for the whole page
  const today = hydrated ? todayISO() : null;

  const fadeTransition = useTempoTransition(motionTransition.fade);

  const visible = today === null ? [] : filterHabits(habits, filter, today);
  const hasHabits = habits.length > 0;
  const deleteTarget =
    deleteTargetId === null
      ? null
      : (habits.find((habit) => habit.id === deleteTargetId) ?? null);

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
      <PunchMark />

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

      <header className="mb-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <h1 className="text-[clamp(2.75rem,1.6rem+4.4vw,4.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-foreground">
            Habits
          </h1>
          <div className="flex shrink-0 items-center gap-1 rounded-[3px] border border-border bg-card p-1">
            <ThemeSwitcher />
            <Button
              type="button"
              onClick={() => {
                setSettingsMounted(true);
                setSettingsOpen(true);
              }}
              variant="ghost"
              size="icon"
              aria-label="Settings"
            >
              <Settings aria-hidden="true" />
            </Button>
            <Button
              type="button"
              onClick={() => {
                setFormMounted(true);
                setFormOpen(true);
              }}
              aria-label="New habit"
              size="sm"
              className="rounded-[3px] px-3.5 font-mono text-[11px] tracking-[0.08em] uppercase"
            >
              <Plus data-icon="inline-start" />
              New
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-border pt-3">
          <p className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">
            {today === null ? (
              <span
                aria-hidden="true"
                className="inline-block h-3 w-48 animate-pulse rounded-[2px] bg-muted"
              />
            ) : (
              formatLongDate(today)
            )}
            {habits.length > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="mx-2 inline-block size-[3px] -translate-y-[2px] rounded-full bg-current align-middle"
                />
                {habits.length} tracked
              </>
            )}
          </p>
          <LiveClock />
        </div>
      </header>

      {today === null ? (
        <HomeSkeleton />
      ) : (
        <>
          {/* Opening band: today's card stated plainly, with the streak. */}
          <HomeHero
            streakDays={maxStreak(habits, today)}
            habitCount={habits.length}
          />

          <TodayProgress
            habits={habits}
            today={today}
            onToggle={(habitId) => toggle(habitId, today)}
          />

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
            <AnimatePresence>
              {visible.length === 0 ? (
                habits.length === 0 ? (
                  <EmptyState
                    key="empty"
                    onAdd={() => {
                      setFormMounted(true);
                      setFormOpen(true);
                    }}
                    onQuickAdd={addStarter}
                  />
                ) : (
                  <m.section
                    key="no-match"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={fadeTransition}
                    className="col-span-full rounded-lg border border-dashed border-border bg-card/40 px-6 py-16 text-center"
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
                  </m.section>
                )
              ) : (
                visible.map((habit, index) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    today={today}
                    onToggleToday={() => toggle(habit.id, today)}
                    onEdit={() => {
                      setFormMounted(true);
                      setEditedHabitId(habit.id);
                      setFormOpen(true);
                    }}
                    onDelete={() => setDeleteTargetId(habit.id)}
                    staggerDelay={index * 0.06}
                  />
                ))
              )}
            </AnimatePresence>
          </div>

          <footer className="mt-12 flex flex-col gap-1 border-t border-border pt-5 font-mono text-[11px] tracking-[0.06em] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>A year of check-ins, one square at a time.</p>
            <p>
              {habits.length} habit{habits.length === 1 ? "" : "s"} tracked
              <span
                aria-hidden="true"
                className="mx-2 inline-block size-[3px] -translate-y-[2px] rounded-full bg-current align-middle"
              />
              stored in this browser
            </p>
          </footer>
        </>
      )}

      {formMounted && (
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
      )}

      {settingsMounted && (
        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          habits={habits}
          hydrated={hydrated}
          today={today}
        />
      )}

      {/* Delete is permanent, so it asks first and starts on Cancel. */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
      >
        {deleteTarget !== null && (
          <AlertDialogContent className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-border bg-card text-foreground">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-lg font-semibold">
                Delete habit
              </AlertDialogTitle>
              <AlertDialogDescription>
                Delete &quot;{deleteTarget.name}&quot;? Its check-in history will
                be permanently removed. This can&apos;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  deleteHabit(deleteTarget.id);
                  setDeleteTargetId(null);
                }}
              >
                Delete habit
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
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
    <m.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={fadeTransition}
      className="col-span-full"
    >
      <Empty className="flex-none rounded-[3px] border border-dashed border-border bg-card/40 px-6 py-10 sm:py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            {/* The product's own mark: a small punch grid, not a generic icon. */}
            <span
              aria-hidden="true"
              className="grid grid-cols-3 gap-[2px]"
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((slot) => (
                <span
                  key={slot}
                  className={
                    slot === 4
                      ? "size-1 rounded-[1px] bg-foreground"
                      : "size-1 rounded-[1px] bg-muted-foreground/35"
                  }
                />
              ))}
            </span>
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
    </m.div>
  );
}

/**
 * The pre-hydration placeholder. It mirrors the shape of the loaded page —
 * today panel, year card, filter row, habit cards — so the swap to real
 * content reads as one composition instead of a jump. It is torn down as a
 * whole: no element survives into the loaded state, so nothing that is on
 * screen can shift when the real page arrives.
 */
function HomeSkeleton() {
  return (
    <div className="gap-6" aria-busy="true">
      <p role="status" className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">
        Loading your habits
      </p>

      <div className="border border-border bg-band px-4 py-4 sm:px-5">
        <div className="flex items-baseline justify-between">
          <Skeleton className="h-3 w-16 rounded-[2px] bg-band-muted/40" />
          <Skeleton className="h-3 w-24 rounded-[2px] bg-band-muted/40" />
        </div>
        <div className="mt-4 flex gap-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="size-10 rounded-[3px] bg-band-muted/25" />
          ))}
        </div>
      </div>

      <Skeleton className="h-56 w-full rounded-lg" />

      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-7 w-20 rounded-[3px]" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-52 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/** The longest current streak across all habits, for the home hero streak line. */
function maxStreak(habits: readonly Habit[], today: string): number {
  let best = 0;
  for (const habit of habits) {
    const streak = currentStreak(habit.completions, habit.createdAt, today);
    if (streak > best) best = streak;
  }
  return best;
}
