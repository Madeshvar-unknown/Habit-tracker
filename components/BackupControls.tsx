"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  downloadBackup,
  parseBackup,
  readBackupFile,
} from "@/lib/backup";
import { useHabits } from "@/lib/useHabits";
import type { Habit } from "@/lib/types";
import { Download, Upload } from "lucide-react";

type BackupControlsProps = {
  habits: readonly Habit[];
  hydrated: boolean;
  today: string | null;
};

/**
 * Export and import controls for the habit store. Rendered in the header
 * action group alongside "New habit". Disabled until hydrated.
 */
export function BackupControls({
  habits,
  hydrated,
  today,
}: BackupControlsProps) {
  const { replaceHabits } = useHabits();
  const fileInput = useRef<HTMLInputElement>(null);
  const importButton = useRef<HTMLButtonElement>(null);
  const refocusAfterImport = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleExport = useCallback(() => {
    if (!today) return;
    setError(null);
    setStatus(null);
    // `downloadBackup` never throws; it reports whether the browser accepted
    // the download so a refusal is visible instead of silently doing nothing.
    if (!downloadBackup([...habits], today)) {
      setError("Could not export the backup file.");
    }
  }, [habits, today]);

  const handleImportClick = useCallback(() => {
    setError(null);
    setStatus(null);
    fileInput.current?.click();
  }, []);

  const focusImport = useCallback(() => {
    // The button is disabled while an import runs, so focus can only be
    // moved back once that finishes; the effect below does it then.
    refocusAfterImport.current = true;
    importButton.current?.focus();
  }, []);

  useEffect(() => {
    if (importing || !refocusAfterImport.current) return;
    refocusAfterImport.current = false;
    importButton.current?.focus();
  }, [importing]);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        focusImport();
        return;
      }

      setImporting(true);
      try {
        const { raw, error: readError } = await readBackupFile(file);
        if (readError || raw === null) {
          setError(readError ?? "Could not read the backup file.");
          focusImport();
          return;
        }

        const { habits: parsed, skipped, error: parseError } =
          parseBackup(raw);
        if (parseError) {
          setError(parseError);
          focusImport();
          return;
        }

        const currentCount = habits.length;
        const incomingCount = parsed.length;
        const confirmed = window.confirm(
          `Replace your current ${currentCount} habits with ${incomingCount} from this backup? This can't be undone.`,
        );

        if (!confirmed) {
          focusImport();
          return;
        }

        replaceHabits(parsed);
        const message = skipped > 0
          ? `Imported ${incomingCount} habits; skipped ${skipped} invalid records`
          : `Imported ${incomingCount} habits`;
        setStatus(message);
        focusImport();
      } finally {
        setImporting(false);
        // Reset so the same file can be chosen again
        event.target.value = "";
      }
    },
    [habits, focusImport, replaceHabits],
  );

  const disabled = !hydrated;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={handleExport}
          disabled={disabled}
          variant="outline"
          className="text-sm"
        >
          <Download data-icon="inline-start" />
          Export JSON
        </Button>
        <Button
          ref={importButton}
          onClick={handleImportClick}
          disabled={disabled || importing}
          variant="outline"
          className="text-sm"
        >
          <Upload data-icon="inline-start" />
          Import JSON
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="sr-only"
          disabled={disabled}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">
          {status}
        </p>
      )}
    </div>
  );
}
