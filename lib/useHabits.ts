"use client";

import { useSyncExternalStore } from "react";
import { isISODate, todayISO } from "@/lib/dates";
import { isDone, normalizeCategory, normalizeDescription } from "@/lib/habits";
import { STORAGE_KEY, loadHabits, saveHabits } from "@/lib/storage";
import type { Habit, HabitInput } from "@/lib/types";

type Snapshot = {
  habits: Habit[];
  /** True once the clock and localStorage are readable, i.e. after hydration. */
  hydrated: boolean;
  /** True when the browser refused the last write. */
  storageWarning: boolean;
  /** True when corruption was detected and the banner was shown. */
  corruptionDetected: boolean;
};

/** Server-side snapshot: no localStorage, no clock. */
const SERVER_SNAPSHOT: Snapshot = {
  habits: [],
  hydrated: false,
  storageWarning: false,
  corruptionDetected: false,
};

let snapshot: Snapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

/** Test-only: reset the store singleton so the next loadOnce() re-reads localStorage. */
export function __resetForTests(): void {
  snapshot = SERVER_SNAPSHOT;
  loaded = false;
  listeners.clear();
}

function loadOnce(): void {
  if (loaded) return;
  loaded = true;
  const { habits, isCorrupted } = loadHabits();
  snapshot = {
    habits,
    hydrated: true,
    storageWarning: false,
    corruptionDetected: isCorrupted,
  };
}

function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  loadOnce();
  if (listeners.size === 0) {
    window.addEventListener("storage", handleStorageEvent);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

function getSnapshot(): Snapshot {
  return snapshot;
}

function getServerSnapshot(): Snapshot {
  return SERVER_SNAPSHOT;
}

/**
 * Replaces the visible habits and persists them. Only user mutations and import
 * may use this: a cross-tab rehydrate must not write back, or it would echo the
 * storage event straight into localStorage.
 */
function commit(habits: Habit[]): void {
  const saved = saveHabits(habits);
  snapshot = { habits, hydrated: true, storageWarning: !saved, corruptionDetected: false };
  for (const listener of listeners) listener();
}

// Cross-tab storage event listener for rehydration
function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY) return;
  if (event.newValue === null) {
    // Another tab cleared the store; reset to empty
    snapshot = { habits: [], hydrated: true, storageWarning: false, corruptionDetected: false };
    for (const listener of listeners) listener();
    return;
  }
  // Another tab updated the store; rehydrate
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const { habits: loaded, isCorrupted } = loadHabits();
    if (JSON.stringify(snapshot.habits) !== JSON.stringify(loaded)) {
      snapshot = {
        habits: loaded,
        hydrated: true,
        storageWarning: false,
        corruptionDetected: isCorrupted || false,
      };
      for (const listener of listeners) listener();
    }
  }
}

export { isCorruptionDismissed, markCorruptionDismissed } from "@/lib/storage";

export type { Habit } from "@/lib/types";

export function useHabits() {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function addHabit(input: HabitInput): void {
    loadOnce();
    const habit: Habit = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      description: input.description,
      category: normalizeCategory(input.category),
      color: input.color,
      createdAt: todayISO(),
      completions: [],
    };
    commit([...snapshot.habits, habit]);
  }

  /**
   * Flips one day for one habit. A day the habit did not exist for, or one in
   * the future of the device clock, is ignored rather than clamped: the caller
   * may be a tab that has been open across midnight.
   */
  function toggle(habitId: string, date: string): void {
    loadOnce();
    const habit = snapshot.habits.find((entry) => entry.id === habitId);
    if (!habit || !isISODate(date)) return;
    if (date < habit.createdAt || date > todayISO()) return;

    const completions = isDone(habit, date)
      ? habit.completions.filter((day) => day !== date)
      : [...habit.completions, date].sort();
    commit(
      snapshot.habits.map((entry) =>
        entry.id === habitId ? { ...entry, completions } : entry,
      ),
    );
  }

  /**
   * Edits an existing habit. Pre-fills the form with the habit's current values,
   * persists the updated habit to localStorage, and re-renders the card.
   */
  function editHabit(habitId: string, input: HabitInput): void {
    loadOnce();
    const habit = snapshot.habits.find((entry) => entry.id === habitId);
    if (!habit) return;

    const updated: Habit = {
      ...habit,
      name: input.name.trim(),
      description: input.description ? normalizeDescription(input.description) : null,
      category: normalizeCategory(input.category),
      color: input.color,
    };
    commit(
      snapshot.habits.map((entry) =>
        entry.id === habitId ? updated : entry,
      ),
    );
  }

  /**
   * Deletes a habit permanently from the store and localStorage.
   * Emits a storage event for cross-tab sync; the last-write-wins semantics
   * in the commit function ensure concurrent edits are resolved correctly.
   */
  function deleteHabit(habitId: string): void {
    loadOnce();
    const habit = snapshot.habits.find((entry) => entry.id === habitId);
    if (!habit) return;

    const updated: Habit[] = snapshot.habits.filter(
      (entry) => entry.id !== habitId,
    );
    commit(updated);
  }

  /**
   * Replaces the whole store with an already-validated list, e.g. an import.
   * One commit means one write and one re-render, and the same
   * `storageWarning`/`corruptionDetected` semantics as any other mutation.
   */
  function replaceHabits(habits: Habit[]): void {
    loadOnce();
    commit(habits);
  }

  return {
    ...state,
    addHabit,
    toggle,
    editHabit,
    deleteHabit,
    replaceHabits,
    /** True once the clock and localStorage are readable, i.e. after hydration. */
    hydrated: snapshot.hydrated,
    /** True when the browser refused the last write. */
    storageWarning: snapshot.storageWarning,
    /** True when corruption was detected and the banner was shown. */
    corruptionDetected: snapshot.corruptionDetected,
  };
}