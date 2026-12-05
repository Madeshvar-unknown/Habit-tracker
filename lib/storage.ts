import { isISODate } from "@/lib/dates";
import {
  DEFAULT_CATEGORY,
  categoryError,
  isHabitColor,
  nameError,
  normalizeCategory,
  normalizeDescription,
  normalizeNotes,
} from "@/lib/habits";
import { formatClockTime, normalizedDays, parseClockTime } from "@/lib/schedule";
import type { Habit, HabitSchedule, StoredEnvelope } from "@/lib/types";

/**
 * Turns stored rich text into the plain text a card, table cell, or label can
 * show. Line-break tags become real newlines (so "one<br>two" never becomes
 * "onetwo"), block ends become newlines, every other tag is stripped, and the
 * handful of entities the editor can emit are decoded. The result is text, not
 * markup: decoding runs after stripping, so an escaped `<` can never turn into
 * a tag.
 */
export function sanitizeHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:div|p|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<(?:div|p|li|h[1-6]|tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:39|x27);/gi, "'")
    .trim();
}

export const STORAGE_KEY = "habit-tracker.v1";
export const CORRUPT_STORAGE_KEY = "habit-tracker.v1.corrupt";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Reads a schedule out of an untrusted value. A malformed schedule is
 * dropped rather than rejected: the habit itself is still worth keeping.
 */
function parseSchedule(value: unknown): HabitSchedule | null {
  if (!isRecord(value)) return null;

  const { time, days } = value;
  if (typeof time !== "string") return null;

  const cleanTime = sanitizeHtml(time);
  const minutes = parseClockTime(cleanTime);
  if (minutes === null) return null;

  const repeated = Array.isArray(days)
    ? days.filter(
        (day): day is number =>
          typeof day === "number" && Number.isInteger(day) && day >= 0 && day <= 6,
      )
    : [];

  return { time: formatClockTime(minutes), days: normalizedDays(repeated) };
}

/**
 * Turns one untrusted stored value into a `Habit`, or `null` when the record is
 * too damaged to use. Version 1 records default to `General`; version 2 records
 * must carry a valid category. A malformed schedule is dropped, leaving the
 * habit unscheduled. Fields the app can rebuild (completions) are salvaged
 * instead of rejecting the whole habit.
 */
function parseHabit(value: unknown, version: 1 | 2 | 3): Habit | null {
  if (!isRecord(value)) return null;

  const { id, name, color, createdAt } = value;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof name !== "string" || nameError(name) !== null) return null;
  if (!isHabitColor(color)) return null;
  if (typeof createdAt !== "string" || !isISODate(createdAt)) return null;

  const category =
    version === 1
      ? DEFAULT_CATEGORY
      : typeof value.category === "string"
        ? normalizeCategory(value.category)
        : null;
  if (category === null || categoryError(category) !== null) return null;

  const description =
    typeof value.description === "string"
      ? normalizeDescription(value.description)
      : null;

  const notes =
    typeof value.notes === "string"
      ? normalizeNotes(sanitizeHtml(value.notes))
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

  return {
    id,
    name: name.trim(),
    description,
    category,
    color,
    createdAt,
    completions,
    schedule: parseSchedule(value.schedule),
    notes,
  };
}

export type ParsedEnvelope = {
  habits: Habit[];
  skipped: number;
  unreadable: boolean;
};

/**
 * Parses a stored or imported envelope without touching the DOM. Version 1
 * habits are migrated by defaulting their category to `General`; versions
 * other than 1, 2 or 3 are unreadable.
 */
export function parseEnvelope(raw: string): ParsedEnvelope {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { habits: [], skipped: 0, unreadable: true };
  }

  if (!isRecord(parsed)) {
    return { habits: [], skipped: 0, unreadable: true };
  }

  const version = parsed.version;
  if (version !== 1 && version !== 2 && version !== 3) {
    return { habits: [], skipped: 0, unreadable: true };
  }

  const { habits } = parsed;
  if (!Array.isArray(habits)) {
    return { habits: [], skipped: 0, unreadable: true };
  }

  const seenIds = new Set<string>();
  const result: Habit[] = [];
  let skipped = 0;

  for (const value of habits) {
    const habit = parseHabit(value, version);
    if (habit === null || seenIds.has(habit.id)) {
      skipped += 1;
      continue;
    }
    seenIds.add(habit.id);
    result.push(habit);
  }

  return { habits: result, skipped, unreadable: false };
}

/** Serializes habits into the current versioned envelope. */
export function serializeEnvelope(habits: Habit[]): StoredEnvelope {
  return { version: 3, habits };
}

/**
 * Loads every usable habit. Anything unreadable yields an empty list rather
 * than an exception — the app must still boot with a broken store.
 * Additionally, if the store is corrupted, the raw value is backed up and
 * an `isCorrupted` flag is returned so the caller can set `corruptionDetected`.
 */
export function loadHabits(): { habits: Habit[]; isCorrupted: boolean } {
  if (typeof window === "undefined") return { habits: [], isCorrupted: false };

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { habits: [], isCorrupted: true };
  }

  if (raw === null) return { habits: [], isCorrupted: false };

  const { habits, unreadable } = parseEnvelope(raw);
  if (unreadable) {
    backupCorruptRaw(raw);
    return { habits: [], isCorrupted: true };
  }

  return { habits, isCorrupted: false };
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
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(serializeEnvelope(habits)),
    );
    return true;
  } catch {
    return false;
  }
}