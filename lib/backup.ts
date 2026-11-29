import { parseEnvelope, serializeEnvelope } from "@/lib/storage";
import type { Habit } from "@/lib/types";

const MAX_BACKUP_CHARS = 1_000_000;

/**
 * Pretty-printed (2 spaces) JSON of the current envelope — the same shape as
 * storage, so an exported backup can be dropped straight back into localStorage
 * under `habit-tracker.v1`.
 */
export function serializeBackup(habits: Habit[]): string {
  return JSON.stringify(serializeEnvelope(habits), null, 2);
}

/** Filename for a backup downloaded on `today`. */
export function backupFileName(today: string): string {
  return `habits-backup-${today}.json`;
}

/**
 * Rejects payloads over 1 MB before they reach the parser. Delegates to
 * `parseEnvelope`; surfaces its `skipped` count.
 */
export function parseBackup(raw: string): {
  habits: Habit[];
  skipped: number;
  error: string | null;
} {
  if (raw.length > MAX_BACKUP_CHARS) {
    return { habits: [], skipped: 0, error: "Backup is too large." };
  }

  const { habits, skipped, unreadable } = parseEnvelope(raw);
  return {
    habits,
    skipped,
    error: unreadable ? "Unreadable backup file." : null,
  };
}

/**
 * Downloads `habits` as a JSON backup file named for `today`. Creates a
 * blob, revokes its object URL in a `finally`, and never throws.
 *
 * Returns `false` when the browser refuses to produce the download (a
 * blocked object URL, a detached document), so the caller can tell the user
 * instead of leaving an unhandled error in the click handler.
 */
export function downloadBackup(habits: Habit[], today: string): boolean {
  let url: string | undefined;
  let anchor: HTMLAnchorElement | undefined;
  try {
    const blob = new Blob([serializeBackup(habits)], {
      type: "application/json",
    });
    url = URL.createObjectURL(blob);
    anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = backupFileName(today);
    document.body.appendChild(anchor);
    anchor.click();
    return true;
  } catch {
    return false;
  } finally {
    // The anchor may never have been appended, so remove it defensively.
    anchor?.remove();
    if (url !== undefined) {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * Reads a `File` into text, rejecting files over 1 MB before calling
 * `file.text()`. Browser I/O is isolated here so the rest of the backup
 * module stays testable without React or the DOM.
 */
export async function readBackupFile(file: File): Promise<{
  raw: string | null;
  error: string | null;
}> {
  if (file.size > MAX_BACKUP_CHARS) {
    return { raw: null, error: "Backup is too large." };
  }
  try {
    const raw = await file.text();
    return { raw, error: null };
  } catch {
    return { raw: null, error: "Could not read the backup file." };
  }
}
