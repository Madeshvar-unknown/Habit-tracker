"use client";

import { useEffect, useRef, useState } from "react";
import {
  showHabitNotification,
  startReminderScheduler,
  type HabitReminder,
} from "@/lib/notifications";
import { formatScheduleDays, formatTime, parseClockTime } from "@/lib/schedule";
import { sanitizeHtml } from "@/lib/storage";
import { useSettings } from "@/lib/settings";
import type { Habit } from "@/lib/types";
import { BellRing, X } from "lucide-react";

type Props = {
  habits: readonly Habit[];
};

/**
 * Fires the reminders for the scheduled habits.
 *
 * A reminder is shown as a system notification when the browser allows one.
 * When it does not — no permission, no service worker, or a blocked call —
 * the reminder appears in the app instead, so it is never silently lost.
 */
export function ScheduledReminders({ habits }: Props) {
  const { settings } = useSettings();
  const [banner, setBanner] = useState<HabitReminder | null>(null);

  // Reminders already shown on this page. The scheduler keeps its own set, but
  // the scheduler is rebuilt when the settings change, and a reminder must
  // still not arrive twice.
  const delivered = useRef(new Set<string>());

  useEffect(() => {
    if (habits.length === 0) return;

    return startReminderScheduler({
      habits,
      leadMinutes: settings.notificationLeadMinutes,
      deliver: (reminder) => {
        if (delivered.current.has(reminder.id)) return;
        delivered.current.add(reminder.id);

        void showHabitNotification(reminder, settings.timeFormat).then(
          (shown) => {
            if (!shown) setBanner(reminder);
          },
        );
      },
    });
  }, [habits, settings.notificationLeadMinutes, settings.timeFormat]);

  if (banner === null) return null;

  const cleanTime = sanitizeHtml(banner.schedule.time);
  const minutes = parseClockTime(cleanTime);
  const time =
    minutes === null ? cleanTime : formatTime(minutes, settings.timeFormat);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm"
    >
      <BellRing aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="flex-1">
        <span className="font-medium">{banner.habitName}</span> is due at{" "}
        {time}
        {banner.schedule.days.length > 0 && (
          <> · {formatScheduleDays(banner.schedule)}</>
        )}
        .
      </p>
      <button
        type="button"
        onClick={() => setBanner(null)}
        aria-label={`Dismiss the reminder for ${banner.habitName}`}
        className="shrink-0 rounded-[3px] p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"
      >
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
