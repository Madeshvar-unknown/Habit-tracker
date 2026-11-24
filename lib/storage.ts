import { isISODate } from "@/lib/dates";
import { isHabitColor, nameError, normalizeDescription } from "@/lib/habits";
import type { Habit, StoredEnvelope } from "@/lib/types";

export const STORAGE_KEY = "habit-tracker.v1";
export const CORRUPT_STORAGE_KEY = "habit-tracker.v1.corrupt";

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

/**
 * Parses the storage envelope. Returns an empty array when the envelope is
 * unreadable (JSON parse failure) or the version is not 1.
 * Valid habits are salvaged even when some records are damaged.
 */
function parseEnvelope(raw: string): Habit[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // JSON parse failed → fully corrupted
    return [];
  }

  if (!isRecord(parsed) || (parsed as any).version !== 1) {
    // version > 1 or missing/invalid → treat as unreadable
    return [];
  }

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
 * Loads every usable habit. Anything unreadable yields an empty list rather
 * than an exception — the app must still boot with a broken store.
 * Additionally, if the store is corrupted, the raw value is backed up and
 * an `isCorrupted` flag is returned so the caller can set `corruptionDetected`.
 */
export function loadHabits(
): { habits: Habit[]; isCorrupted: boolean } {
  if (typeof window === "undefined") return { habits: [], isCorrupted: false };

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { habits: [], isCorrupted: true };
  }

  if (raw === null) return { habits: [], isCorrupted: false };

  // Try to parse; if it fails or version mismatch, treat as corrupted
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // JSON parse failed → corrupted store
    backupCorruptRaw(raw);
    return { habits: [], isCorrupted: true };
  }

  // Version check
  if (!isRecord(parsed) || (parsed as any).version !== 1) {
    backupCorruptRaw(raw);
    return { habits: [], isCorrupted: true };
  }

  // Valid envelope, parse habits
  const { habits: envelopeHabits } = parsed as StoredEnvelope;
  if (!Array.isArray(envelopeHabits)) {
    backupCorruptRaw(raw);
    return { habits: [], isCorrupted: true };
  }

  const seenIds = new Set<string>();
  const result: Habit[] = [];
  for (const value of envelopeHabits) {
    const habit = parseHabit(value);
    if (habit === null || seenIds.has(habit.id)) continue;
    seenIds.add(habit.id);
    result.push(habit);
  }
  return { habits: result, isCorrupted: false };
}

/** Back up the raw store value with a timestamp, for later inspection. */
function backupCorruptRaw(raw: string): void {
  try {
    const ts = new Date().toISOString();
    window.localStorage.setItem(
      CORRUPT_STORAGE_KEY + "." + ts,
      raw,
    );
  } catch {
    // ignore backup failures
  }
}

/** Checks whether the corruption banner has been dismissed in this session. */
export function isCorruptionDismissed(): boolean {
  try {
    return window.localStorage.getItem("corruption-dismissed") === "1";
  } catch {
    return false;
  }
}

/** Mark the corruption banner as dismissed for this session. */
export function markCorruptionDismissed(): void {
  try {
    window.localStorage.setItem("corruption-dismissed", "1");
  } catch {
    // ignore
  }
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