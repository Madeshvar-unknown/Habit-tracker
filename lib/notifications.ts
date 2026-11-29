"use client";

import {
  MINUTES_PER_DAY,
  formatScheduleDays,
  formatTime,
  isReminderDue,
  nextOccurrence,
  reminderTime,
} from "@/lib/schedule";
import type { Habit, HabitSchedule } from "@/lib/types";

/** How often the scheduler re-checks, so a missed timer is caught up. */
const CATCH_UP_MS = 60_000;

/** Name of the lock that keeps two open tabs from reminding twice. */
const REMINDER_LOCK = "habit-tracker.reminders";

export type HabitReminder = {
  /** Stable id: the habit and the moment it is due. */
  id: string;
  habitId: string;
  habitName: string;
  habitColor: Habit["color"];
  /** The moment the habit is due. */
  occurrence: Date;
  /** The schedule it came from, for the reminder text. */
  schedule: HabitSchedule;
};

export type NotificationState =
  | "unsupported"
  | "default"
  | "granted"
  | "denied";

/** What the browser will currently allow. */
export function notificationState(): NotificationState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

/**
 * Asks for permission to show notifications. Browsers only answer this from a
 * user gesture, so it has to be called from a click.
 */
export async function requestNotificationPermission(): Promise<NotificationState> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return notificationState();
  }
}

/**
 * Registers the worker that can show notifications and handle a click on
 * one. Browsers without service workers, or on an insecure origin, return
 * null and the page shows notifications itself instead.
 */
export async function registerNotificationWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

/**
 * Shows the reminder as a system notification.
 *
 * Returns false when the browser cannot show one — no support, no
 * permission, or a blocked call — which is the signal to fall back to an
 * in-app reminder.
 */
export async function showHabitNotification(
  reminder: HabitReminder,
  format: "12h" | "24h",
): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;

  const minutes =
    reminder.occurrence.getHours() * 60 + reminder.occurrence.getMinutes();
  const body = `Due at ${formatTime(minutes, format)} · ${formatScheduleDays(reminder.schedule)}`;

  try {
    const registration = await navigator.serviceWorker?.getRegistration?.();
    if (registration) {
      await registration.showNotification(reminder.habitName, {
        body,
        icon: "/favicon.ico",
        tag: reminder.id,
      });
      return true;
    }

    new Notification(reminder.habitName, {
      body,
      icon: "/favicon.ico",
      tag: reminder.id,
    });
    return true;
  } catch {
    return false;
  }
}

function reminderId(habitId: string, occurrence: Date): string {
  return `${habitId}@${occurrence.getTime()}`;
}

export type ReminderScheduler = {
  /** Starts checking for due reminders. Returns a function that stops it. */
  start: () => () => void;
};

/**
 * Watches the habits and hands each reminder to `deliver` once, when its
 * window opens.
 *
 * The clock is read on every check, so a daylight-saving change, a laptop
 * waking from sleep, or a tab that was hidden all land on the right moment:
 * a reminder is due from `leadMinutes` before the habit until the habit's
 * time itself, and a window that has already closed is never replayed.
 */
export function createReminderScheduler(options: {
  habits: readonly Habit[];
  leadMinutes: number;
  deliver: (reminder: HabitReminder) => void;
  /** Clock, injectable so the timing can be tested. */
  now?: () => Date;
}): ReminderScheduler {
  const clock = options.now ?? (() => new Date());
  const fired = new Map<string, number>();
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let interval: ReturnType<typeof setInterval> | null = null;
  let stopped = false;

  function tick(): void {
    const now = clock();

    for (const habit of options.habits) {
      const schedule = habit.schedule;
      if (schedule === null) continue;

      const occurrence = nextOccurrence(schedule, now);
      if (occurrence === null) continue;

      const id = reminderId(habit.id, occurrence);
      if (fired.has(id)) continue;
      if (!isReminderDue(occurrence, now, options.leadMinutes)) continue;

      fired.set(id, occurrence.getTime());
      options.deliver({
        id,
        habitId: habit.id,
        habitName: habit.name,
        habitColor: habit.color,
        occurrence,
        schedule,
      });
    }

    // A day old reminder can never fire again; forget it.
    const cutoff = now.getTime() - MINUTES_PER_DAY * 60_000;
    for (const [id, at] of fired) {
      if (at < cutoff) fired.delete(id);
    }
  }

  function arm(): void {
    if (stopped) return;
    if (timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }

    const now = clock();
    let soonest = Infinity;

    for (const habit of options.habits) {
      const schedule = habit.schedule;
      if (schedule === null) continue;

      const occurrence = nextOccurrence(schedule, now);
      if (occurrence === null) continue;

      let at = reminderTime(occurrence, options.leadMinutes).getTime();
      if (at <= now.getTime()) {
        // This one is open or already past; the next one is what to wait for.
        const following = nextOccurrence(schedule, occurrence);
        if (following === null) continue;
        at = reminderTime(following, options.leadMinutes).getTime();
      }

      if (at > now.getTime() && at < soonest) soonest = at;
    }

    if (soonest === Infinity) return;
    timeout = setTimeout(
      () => {
        tick();
        arm();
      },
      Math.max(0, soonest - now.getTime()),
    );
  }

  return {
    start() {
      stopped = false;
      tick();
      arm();

      interval = setInterval(tick, CATCH_UP_MS);

      return () => {
        stopped = true;
        if (timeout !== null) clearTimeout(timeout);
        if (interval !== null) clearInterval(interval);
        timeout = null;
        interval = null;
        fired.clear();
      };
    },
  };
}

/**
 * Starts the scheduler while holding a lock, so two open tabs do not fire the
 * same reminder twice. Browsers without the Web Locks API run it anyway.
 */
export function startReminderScheduler(options: {
  habits: readonly Habit[];
  leadMinutes: number;
  deliver: (reminder: HabitReminder) => void;
  now?: () => Date;
}): () => void {
  const scheduler = createReminderScheduler(options);
  let stopScheduler: (() => void) | null = null;
  let release: (() => void) | null = null;

  const run = () => {
    stopScheduler = scheduler.start();
    return new Promise<void>((resolve) => {
      release = resolve;
    });
  };

  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (!locks) {
    void run();
  } else {
    void locks
      .request(REMINDER_LOCK, { ifAvailable: true }, async (lock) => {
        if (!lock) return;
        await run();
      })
      .catch(() => undefined);
  }

  return () => {
    release?.();
    stopScheduler?.();
    stopScheduler = null;
    release = null;
  };
}
