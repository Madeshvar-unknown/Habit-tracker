"use client";

import { useReducer } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { BackupControls } from "@/components/BackupControls";
import {
  NOTIFICATION_LEAD_OPTIONS,
  useSettings,
} from "@/lib/settings";
import {
  notificationState,
  registerNotificationWorker,
  requestNotificationPermission,
} from "@/lib/notifications";
import { formatTime } from "@/lib/schedule";
import type { Habit, TimeFormat } from "@/lib/types";
import { Bell, BellOff } from "lucide-react";
import { cn } from "cn";

type Props = {
  open: boolean;
  onClose: () => void;
  habits: readonly Habit[];
  hydrated: boolean;
  today: string | null;
};

const TIME_FORMATS: { id: TimeFormat; label: string }[] = [
  { id: "12h", label: "12-hour" },
  { id: "24h", label: "24-hour" },
];

/**
 * App settings: how times are shown, how early a reminder fires, and whether
 * the browser is allowed to show notifications at all.
 */
export function SettingsDialog({
  open,
  onClose,
  habits,
  hydrated,
  today,
}: Props) {
  const {
    settings,
    storageWarning,
    setTimeFormat,
    setNotificationLeadMinutes,
    setRemoveEmptyGridLabels,
  } = useSettings();
  // The browser's answer can change at any time — the user may grant or
  // revoke it in their settings — so it is read as it stands rather than
  // remembered. `forceRender` re-reads it after a permission request.
  const [, forceRender] = useReducer((count: number) => count + 1, 0);
  const permission = notificationState();

  async function enableNotifications() {
    const result = await requestNotificationPermission();
    if (result === "granted") {
      await registerNotificationWorker();
    }
    forceRender();
  }

  return (
    <Dialog open={open} onOpenChange={onClose} modal>
      {open && (
        <DialogContent className="m-auto max-h-[85vh] w-[min(30rem,calc(100vw-2rem))] gap-5 overflow-y-auto overscroll-contain rounded-lg border border-border bg-card p-6 text-foreground supports-[height:100dvh]:max-h-[85dvh] dark:border-border dark:bg-card dark:text-foreground">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Settings</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              How times are shown, when a reminder reaches you, and how to back up
              your habits.
            </DialogDescription>
          </DialogHeader>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Time format</legend>
            <div role="group" aria-label="Time format" className="flex gap-2">
              {TIME_FORMATS.map((option) => {
                const selected = settings.timeFormat === option.id;
                return (
                  <Button
                    key={option.id}
                    type="button"
                    variant="ghost"
                    aria-pressed={selected}
                    onClick={() => setTimeFormat(option.id)}
                    className={cn(
                      "rounded-lg border",
                      selected
                        ? "border-primary bg-primary text-primary-foreground hover:bg-primary/80"
                        : "border-border hover:bg-muted text-muted-foreground dark:border-border dark:hover:bg-muted dark:text-muted-foreground",
                    )}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Times are written as {formatTime(7 * 60 + 30, settings.timeFormat)}{" "}
              and {formatTime(21 * 60, settings.timeFormat)} everywhere in the
              app.
            </p>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Reminder lead time</legend>
            <div
              role="group"
              aria-label="Reminder lead time"
              className="flex flex-wrap gap-2"
            >
              {NOTIFICATION_LEAD_OPTIONS.map((minutes) => {
                const selected = settings.notificationLeadMinutes === minutes;
                return (
                  <Button
                    key={minutes}
                    type="button"
                    variant="ghost"
                    aria-pressed={selected}
                    onClick={() => setNotificationLeadMinutes(minutes)}
                    className={cn(
                      "rounded-lg border",
                      selected
                        ? "border-primary bg-primary text-primary-foreground hover:bg-primary/80"
                        : "border-border hover:bg-muted text-muted-foreground dark:border-border dark:hover:bg-muted dark:text-muted-foreground",
                    )}
                  >
                    {minutes} minutes
                  </Button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              A habit due at {formatTime(7 * 60 + 30, settings.timeFormat)}{" "}
              reminds you {settings.notificationLeadMinutes} minutes before.
            </p>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Table view</legend>
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <Label
                  htmlFor="remove-empty-grid-labels"
                  className="text-sm font-medium"
                >
                  Remove empty rows and columns
                </Label>
                <p className="text-xs text-muted-foreground">
                  Clearing a row or column name in the table removes it.
                </p>
              </div>
              <Switch
                id="remove-empty-grid-labels"
                checked={settings.removeEmptyGridLabels}
                onCheckedChange={setRemoveEmptyGridLabels}
                aria-label="Remove empty rows and columns"
              />
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Notifications</legend>
            <div className="flex flex-wrap items-center gap-3">
              {permission === "granted" ? (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Bell aria-hidden="true" className="h-4 w-4" />
                  Notifications are on.
                </p>
              ) : permission === "denied" ? (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <BellOff aria-hidden="true" className="h-4 w-4" />
                  Notifications are blocked in this browser, so reminders appear
                  in the app instead.
                </p>
              ) : permission === "unsupported" ? (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <BellOff aria-hidden="true" className="h-4 w-4" />
                  This browser cannot show notifications, so reminders appear in
                  the app instead.
                </p>
              ) : (
                <Button type="button" variant="outline" onClick={enableNotifications}>
                  <Bell data-icon="inline-start" />
                  Enable notifications
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Reminders need this page to be open. A browser that is closed
              cannot wake the app up.
            </p>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Data</legend>
            <BackupControls habits={habits} hydrated={hydrated} today={today} />
            <p className="text-xs text-muted-foreground">
              Export a JSON backup, or restore habits from one. Import replaces
              all current habits.
            </p>
          </fieldset>

          {storageWarning && (
            <p role="alert" className="text-sm text-amber-700 dark:text-amber-400">
              These settings could not be saved, so they last only for this
              visit.
            </p>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
