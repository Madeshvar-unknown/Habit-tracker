import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createReminderScheduler,
  notificationState,
  registerNotificationWorker,
  showHabitNotification,
  type HabitReminder,
} from "@/lib/notifications";
import type { Habit } from "@/lib/types";

function habit(id: string, time: string | null, days: number[] = []): Habit {
  return {
    id,
    name: id,
    description: null,
    category: "General",
    color: "sky",
    createdAt: "2026-01-01",
    completions: [],
    schedule: time === null ? null : { time, days },
    notes: null,
  };
}

describe("createReminderScheduler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("delivers a reminder once its window opens", () => {
    let now = new Date(2026, 10, 29, 9, 19, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    expect(deliver).not.toHaveBeenCalled();

    now = new Date(2026, 10, 29, 9, 20, 0);
    vi.advanceTimersByTime(60_000);

    expect(deliver).toHaveBeenCalledTimes(1);
    const reminder = deliver.mock.calls[0][0] as HabitReminder;
    expect(reminder.habitId).toBe("a");
    expect(reminder.occurrence).toEqual(new Date(2026, 10, 29, 9, 30, 0, 0));

    stop();
  });

  it("does not deliver a reminder before its window", () => {
    const now = new Date(2026, 10, 29, 9, 15, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    vi.advanceTimersByTime(60_000);

    expect(deliver).not.toHaveBeenCalled();
    stop();
  });

  it("does not replay a reminder whose window has already closed", () => {
    const now = new Date(2026, 10, 29, 9, 31, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    vi.advanceTimersByTime(60_000);

    expect(deliver).not.toHaveBeenCalled();
    stop();
  });

  it("delivers a reminder only once, however often it checks", () => {
    let now = new Date(2026, 10, 29, 9, 20, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    vi.advanceTimersByTime(60_000);
    now = new Date(2026, 10, 29, 9, 21, 0);
    vi.advanceTimersByTime(60_000);
    now = new Date(2026, 10, 29, 9, 22, 0);
    vi.advanceTimersByTime(60_000);

    expect(deliver).toHaveBeenCalledTimes(1);
    stop();
  });

  it("catches up a reminder missed while the tab was busy", () => {
    let now = new Date(2026, 10, 29, 9, 0, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    // The tab was asleep and woke up inside the reminder window.
    now = new Date(2026, 10, 29, 9, 25, 0);
    vi.advanceTimersByTime(60_000);

    expect(deliver).toHaveBeenCalledTimes(1);
    stop();
  });

  it("ignores habits without a schedule", () => {
    const now = new Date(2026, 10, 29, 9, 20, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", null)],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    vi.advanceTimersByTime(60_000);

    expect(deliver).not.toHaveBeenCalled();
    stop();
  });

  it("uses the configured lead time", () => {
    let now = new Date(2026, 10, 29, 9, 0, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 15,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();

    now = new Date(2026, 10, 29, 9, 14, 0);
    vi.advanceTimersByTime(60_000);
    expect(deliver).not.toHaveBeenCalled();

    now = new Date(2026, 10, 29, 9, 15, 0);
    vi.advanceTimersByTime(60_000);
    expect(deliver).toHaveBeenCalledTimes(1);

    stop();
  });

  it("stops checking once it is stopped", () => {
    let now = new Date(2026, 10, 29, 9, 0, 0);
    const deliver = vi.fn();

    const scheduler = createReminderScheduler({
      habits: [habit("a", "09:30")],
      leadMinutes: 10,
      deliver,
      now: () => now,
    });
    const stop = scheduler.start();
    stop();

    now = new Date(2026, 10, 29, 9, 25, 0);
    vi.advanceTimersByTime(600_000);

    expect(deliver).not.toHaveBeenCalled();
  });
});

describe("notification permissions", () => {
  const original = Object.getOwnPropertyDescriptor(window, "Notification");

  afterEach(() => {
    if (original) {
      Object.defineProperty(window, "Notification", original);
    } else {
      delete (window as unknown as Record<string, unknown>).Notification;
    }
  });

  function stubNotification(permission: NotificationPermission) {
    const instances: { title: string; options?: NotificationOptions }[] = [];
    class StubNotification {
      static permission = permission;
      static instances = instances;
      constructor(
        public title: string,
        public options?: NotificationOptions,
      ) {
        instances.push({ title, options });
      }
    }
    Object.defineProperty(window, "Notification", {
      configurable: true,
      writable: true,
      value: StubNotification,
    });
    return StubNotification;
  }

  it("reports an unsupported browser", () => {
    delete (window as unknown as Record<string, unknown>).Notification;
    expect(notificationState()).toBe("unsupported");
  });

  it("reports the browser's permission", () => {
    stubNotification("default");
    expect(notificationState()).toBe("default");
    stubNotification("denied");
    expect(notificationState()).toBe("denied");
    stubNotification("granted");
    expect(notificationState()).toBe("granted");
  });

  it("does not show a notification without permission", async () => {
    stubNotification("default");
    const reminder: HabitReminder = {
      id: "a@1",
      habitId: "a",
      habitName: "Read",
      habitColor: "sky",
      occurrence: new Date(2026, 10, 29, 9, 30, 0, 0),
      schedule: { time: "09:30", days: [] },
    };

    await expect(showHabitNotification(reminder, "12h")).resolves.toBe(false);
  });

  it("shows a notification in the chosen time format", async () => {
    const Stub = stubNotification("granted");
    const reminder: HabitReminder = {
      id: "a@1",
      habitId: "a",
      habitName: "Read",
      habitColor: "sky",
      occurrence: new Date(2026, 10, 29, 9, 30, 0, 0),
      schedule: { time: "09:30", days: [] },
    };

    await expect(showHabitNotification(reminder, "12h")).resolves.toBe(true);

    const instances = (Stub as unknown as {
      instances: { title: string; options?: NotificationOptions }[];
    }).instances;
    expect(instances).toHaveLength(1);
    expect(instances[0].title).toBe("Read");
    expect(instances[0].options?.body).toContain("9:30 AM");

    await expect(showHabitNotification(reminder, "24h")).resolves.toBe(true);
    expect(instances).toHaveLength(2);
    expect(instances[1].options?.body).toContain("09:30");
  });

  it("cannot register a worker in a browser without service workers", async () => {
    await expect(registerNotificationWorker()).resolves.toBeNull();
  });
});
