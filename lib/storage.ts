import { isISODate } from "@/lib/dates";
import { isHabitColor, nameError, normalizeDescription } from "@/lib/habits";
import type { Habit, StoredEnvelope } from "@/lib/types";

export const STORAGE_KEY = "habit-tracker.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Turns one untrusted stored value into a `Habit`, or `null` when the record is
 * too damaged to use. Fields the app can rebuild (completions) are salvaged
 * instead of rejecting the whole habit.
 */
function parseHabit(value: unknown): Habit | null {
  if (!isRecord(value)) return null;

  const { id, name, color, createdAt } = value;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof name !== "string" || nameError(name) !== null) return null;
  if (!isHabitColor(color)) return null;
  if (typeof createdAt !== "string" || !isISODate(createdAt)) return null;

  const description =
    typeof value.description === "string"
      ? normalizeDescription(value.description)
      : null;

  const rawCompletions = Array.isArray(value.completions)
    ? value.completions
    : [];
  const completions = Array.from(
    new Set(
      rawCompletions.filter(
        (day): day is string => typeof day === "string" && isISODate(day),
      ),
    ),
  ).sort();

  return { id, name: name.trim(), description, color, createdAt, completions };
}

function parseEnvelope(raw: string): Habit[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!isRecord(parsed) || parsed.version !== 1) return [];
  const { habits } = parsed;
  if (!Array.isArray(habits)) return [];

  const seenIds = new Set<string>();
  const result: Habit[] = [];
  for (const value of habits) {
    const habit = parseHabit(value);
    if (habit === null || seenIds.has(habit.id)) continue;
    seenIds.add(habit.id);
    result.push(habit);
  }
  return result;
}

/**
 * Reads every usable habit. Anything unreadable yields an empty list rather
 * than an exception — the app must still boot with a broken store.
 */
export function loadHabits(): Habit[] {
  if (typeof window === "undefined") return [];

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  return raw === null ? [] : parseEnvelope(raw);
}

/** Returns `false` when the browser refused the write (quota, private mode). */
export function saveHabits(habits: Habit[]): boolean {
  const envelope: StoredEnvelope = { version: 1, habits };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}
