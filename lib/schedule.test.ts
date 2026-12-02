import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  MINUTES_PER_DAY,
  WEEKDAY_ABBR,
  WEEKDAY_NAMES,
  findScheduleConflicts,
  formatClockTime,
  formatScheduleDays,
  formatTime,
  isReminderDue,
  minutesApart,
  nextOccurrence,
  normalizedDays,
  parseClockTime,
  parseTimeInput,
  reminderTime,
} from "@/lib/schedule";
import type { Habit, HabitSchedule } from "@/lib/types";

function schedule(time: string, days: number[] = []): HabitSchedule {
  return { time, days };
}

function habit(id: string, time: string | null, days: number[] = []): Habit {
  return {
    id,
    name: id,
    description: null,
    category: "General",
    color: "sky",
    createdAt: "2026-01-01",
    completions: [],
    schedule: time === null ? null : schedule(time, days),
    notes: null,
  };
}

describe("parseClockTime", () => {
  it("reads the canonical HH:mm form", () => {
    expect(parseClockTime("00:00")).toBe(0);
    expect(parseClockTime("07:30")).toBe(450);
    expect(parseClockTime("12:00")).toBe(720);
    expect(parseClockTime("23:59")).toBe(1439);
  });

  it("rejects anything that is not a canonical time", () => {
    expect(parseClockTime("")).toBeNull();
    expect(parseClockTime("7:30")).toBeNull();
    expect(parseClockTime("24:00")).toBeNull();
    expect(parseClockTime("12:60")).toBeNull();
    expect(parseClockTime("07:30 AM")).toBeNull();
    expect(parseClockTime("noon")).toBeNull();
  });
});

describe("formatClockTime", () => {
  it("writes the canonical HH:mm form", () => {
    expect(formatClockTime(0)).toBe("00:00");
    expect(formatClockTime(450)).toBe("07:30");
    expect(formatClockTime(720)).toBe("12:00");
    expect(formatClockTime(1439)).toBe("23:59");
  });

  it("wraps around the day", () => {
    expect(formatClockTime(MINUTES_PER_DAY)).toBe("00:00");
    expect(formatClockTime(-1)).toBe("23:59");
    expect(formatClockTime(MINUTES_PER_DAY + 450)).toBe("07:30");
  });
});

describe("parseTimeInput", () => {
  it("reads a 12-hour time with a meridiem", () => {
    expect(parseTimeInput("7:30 AM")).toBe(450);
    expect(parseTimeInput("7:30am")).toBe(450);
    expect(parseTimeInput("9:00 PM")).toBe(1260);
    expect(parseTimeInput("12:00 AM")).toBe(0);
    expect(parseTimeInput("12:00 PM")).toBe(720);
  });

  it("reads a bare hour and minute as a 24-hour time", () => {
    expect(parseTimeInput("0:30")).toBe(30);
    expect(parseTimeInput("07:30")).toBe(450);
    expect(parseTimeInput("12:00")).toBe(720);
    expect(parseTimeInput("23:59")).toBe(1439);
  });

  it("reads a lone hour", () => {
    expect(parseTimeInput("7")).toBe(420);
    expect(parseTimeInput("7 PM")).toBe(1140);
  });

  it("rejects times that do not exist", () => {
    expect(parseTimeInput("")).toBeNull();
    expect(parseTimeInput("abc")).toBeNull();
    expect(parseTimeInput("24:00")).toBeNull();
    expect(parseTimeInput("7:60")).toBeNull();
    expect(parseTimeInput("13:00 PM")).toBeNull();
    expect(parseTimeInput("0:00 AM")).toBeNull();
    expect(parseTimeInput("12:60 AM")).toBeNull();
  });
});

describe("formatTime", () => {
  it("shows midnight as 12:00 AM and noon as 12:00 PM", () => {
    expect(formatTime(0, "12h")).toBe("12:00 AM");
    expect(formatTime(0, "24h")).toBe("00:00");
    expect(formatTime(720, "12h")).toBe("12:00 PM");
    expect(formatTime(720, "24h")).toBe("12:00");
  });

  it("shows morning and evening times", () => {
    expect(formatTime(450, "12h")).toBe("7:30 AM");
    expect(formatTime(450, "24h")).toBe("07:30");
    expect(formatTime(1260, "12h")).toBe("9:00 PM");
    expect(formatTime(1260, "24h")).toBe("21:00");
    expect(formatTime(60, "12h")).toBe("1:00 AM");
  });

  it("round-trips every minute of the day through both formats", () => {
    for (let minutes = 0; minutes < MINUTES_PER_DAY; minutes += 1) {
      expect(parseTimeInput(formatTime(minutes, "12h"))).toBe(minutes);
      expect(parseTimeInput(formatTime(minutes, "24h"))).toBe(minutes);
    }
  });
});

describe("weekdays", () => {
  it("names the days from Sunday", () => {
    expect(WEEKDAY_NAMES[0]).toBe("Sunday");
    expect(WEEKDAY_NAMES[6]).toBe("Saturday");
    expect(WEEKDAY_ABBR[1]).toBe("Mon");
  });

  it("sorts, deduplicates and drops invalid days", () => {
    expect(normalizedDays([3, 1, 1, 9, -2, 0])).toEqual([0, 1, 3]);
  });

  it("describes an empty or full day set as every day", () => {
    expect(formatScheduleDays(schedule("07:30", []))).toBe("Every day");
    expect(formatScheduleDays(schedule("07:30", [0, 1, 2, 3, 4, 5, 6]))).toBe(
      "Every day",
    );
    expect(formatScheduleDays(schedule("07:30", [1, 3, 5]))).toBe(
      "Mon, Wed, Fri",
    );
  });
});

describe("nextOccurrence", () => {
  it("finds today's time when it is still ahead", () => {
    const from = new Date(2026, 10, 29, 6, 0, 0);
    expect(nextOccurrence(schedule("07:30"), from)).toEqual(
      new Date(2026, 10, 29, 7, 30, 0, 0),
    );
  });

  it("moves to tomorrow once today's time has passed", () => {
    const from = new Date(2026, 10, 29, 8, 0, 0);
    expect(nextOccurrence(schedule("07:30"), from)).toEqual(
      new Date(2026, 10, 30, 7, 30, 0, 0),
    );
  });

  it("is strictly after the moment it is given", () => {
    const from = new Date(2026, 10, 29, 7, 30, 0, 0);
    expect(nextOccurrence(schedule("07:30"), from)).toEqual(
      new Date(2026, 10, 30, 7, 30, 0, 0),
    );
  });

  it("skips days the habit does not repeat on", () => {
    // 2026-11-29 is a Sunday, so the next Monday is the 30th.
    const from = new Date(2026, 10, 29, 12, 0, 0);
    expect(nextOccurrence(schedule("07:30", [1]), from)).toEqual(
      new Date(2026, 10, 30, 7, 30, 0, 0),
    );
  });

  it("waits a whole week for a weekday that has just passed", () => {
    // Monday the 30th at 08:00; the next Monday is the 7th of December.
    const from = new Date(2026, 10, 30, 8, 0, 0);
    expect(nextOccurrence(schedule("07:30", [1]), from)).toEqual(
      new Date(2026, 11, 7, 7, 30, 0, 0),
    );
  });

  it("has no occurrence for a broken time", () => {
    expect(nextOccurrence(schedule("nope"), new Date())).toBeNull();
  });
});

describe("reminder timing", () => {
  const occurrence = new Date(2026, 10, 29, 9, 30, 0, 0);

  it("fires the lead time before the habit is due", () => {
    expect(reminderTime(occurrence, 10)).toEqual(
      new Date(2026, 10, 29, 9, 20, 0, 0),
    );
    expect(reminderTime(occurrence, 5)).toEqual(
      new Date(2026, 10, 29, 9, 25, 0, 0),
    );
  });

  it("is due from the start of the window until the habit is due", () => {
    expect(isReminderDue(occurrence, new Date(2026, 10, 29, 9, 19, 59), 10)).toBe(
      false,
    );
    expect(isReminderDue(occurrence, new Date(2026, 10, 29, 9, 20, 0), 10)).toBe(
      true,
    );
    expect(isReminderDue(occurrence, new Date(2026, 10, 29, 9, 29, 59), 10)).toBe(
      true,
    );
    expect(isReminderDue(occurrence, new Date(2026, 10, 29, 9, 30, 0), 10)).toBe(
      false,
    );
    expect(isReminderDue(occurrence, new Date(2026, 10, 29, 9, 31, 0), 10)).toBe(
      false,
    );
  });
});

describe("minutesApart", () => {
  it("measures the short way round the clock", () => {
    expect(minutesApart(0, 0)).toBe(0);
    expect(minutesApart(0, 10)).toBe(10);
    expect(minutesApart(0, 1430)).toBe(10);
    expect(minutesApart(0, 720)).toBe(720);
    // 7:30 AM and 9:00 PM are 10½ hours apart forwards and 13½ backwards.
    expect(minutesApart(450, 1260)).toBe(630);
  });
});

describe("findScheduleConflicts", () => {
  it("warns when two habits are due within the lead time of each other", () => {
    const habits = [habit("a", "09:30"), habit("b", "09:35")];
    expect(
      findScheduleConflicts(habits, schedule("09:32"), 10).map((h) => h.id),
    ).toEqual(["a", "b"]);
  });

  it("does not warn when the habits are further apart than the lead time", () => {
    const habits = [habit("a", "09:30"), habit("b", "10:00")];
    expect(findScheduleConflicts(habits, schedule("09:45"), 10)).toEqual([]);
  });

  it("does not warn when the habits never share a day", () => {
    const habits = [habit("a", "09:30", [1])];
    expect(
      findScheduleConflicts(habits, schedule("09:30", [2]), 10),
    ).toEqual([]);
  });

  it("treats an empty day set as every day", () => {
    const habits = [habit("a", "09:30", [3])];
    expect(
      findScheduleConflicts(habits, schedule("09:30"), 10).map((h) => h.id),
    ).toEqual(["a"]);
  });

  it("ignores unscheduled habits and the habit being edited", () => {
    const habits = [habit("a", null), habit("b", "09:30")];
    expect(findScheduleConflicts(habits, schedule("09:30"), 10)).toHaveLength(1);
    expect(
      findScheduleConflicts(habits, schedule("09:30"), 10, "b"),
    ).toHaveLength(0);
  });

  it("warns across midnight", () => {
    const habits = [habit("a", "23:55")];
    expect(
      findScheduleConflicts(habits, schedule("00:03"), 10).map((h) => h.id),
    ).toEqual(["a"]);
  });
});

describe("daylight saving time", () => {
  const originalTZ = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = "America/New_York";
  });

  afterAll(() => {
    process.env.TZ = originalTZ;
  });

  it("lands on the hour the clock jumped to when a time does not exist", () => {
    // On 8 March 2026 the clock jumps from 02:00 to 03:00, so 02:30 never
    // happens. The habit still goes off, at the first moment that does exist.
    const from = new Date(2026, 2, 7, 12, 0, 0);
    const occurrence = nextOccurrence(schedule("02:30"), from);

    expect(occurrence).not.toBeNull();
    expect(occurrence?.getFullYear()).toBe(2026);
    expect(occurrence?.getMonth()).toBe(2);
    expect(occurrence?.getDate()).toBe(8);
    expect(occurrence?.getHours()).toBe(3);
    expect(occurrence?.getMinutes()).toBe(30);
  });

  it("keeps the wall-clock time on the days around a spring change", () => {
    const from = new Date(2026, 2, 9, 12, 0, 0);
    const occurrence = nextOccurrence(schedule("02:30"), from);

    expect(occurrence?.getHours()).toBe(2);
    expect(occurrence?.getMinutes()).toBe(30);
  });

  it("takes the first of the two repeated times when the clock falls back", () => {
    // On 1 November 2026 the clock goes back from 02:00 to 01:00, so 01:30
    // happens twice. The earlier one is used.
    const from = new Date(2026, 9, 31, 12, 0, 0);
    const occurrence = nextOccurrence(schedule("01:30"), from);

    expect(occurrence?.getDate()).toBe(1);
    expect(occurrence?.getHours()).toBe(1);
    expect(occurrence?.getMinutes()).toBe(30);
    // The first 01:30 is still on daylight saving time: UTC-4.
    expect(occurrence?.getTimezoneOffset()).toBe(240);

    // An hour later the wall clock reads 01:30 again, on standard time.
    const repeated = new Date((occurrence as Date).getTime() + 3_600_000);
    expect(repeated.getHours()).toBe(1);
    expect(repeated.getMinutes()).toBe(30);
    expect(repeated.getTimezoneOffset()).toBe(300);
  });

  it("keeps the lead time exact across a daylight-saving change", () => {
    // The day the clock falls back is 25 hours long, so a ten-minute lead
    // must still be ten minutes of real time, not ten wall-clock minutes.
    const occurrence = new Date(2026, 10, 1, 1, 30, 0, 0);
    const reminder = reminderTime(occurrence, 10);

    expect(occurrence.getTime() - reminder.getTime()).toBe(10 * 60_000);
    expect(reminder.getHours()).toBe(1);
    expect(reminder.getMinutes()).toBe(20);
  });

  it("does not repeat a reminder across the fall-back hour", () => {
    const occurrence = new Date(2026, 10, 1, 1, 30, 0, 0);
    const reminder = reminderTime(occurrence, 10);

    // The reminder for the first 01:30 and the one for the repeated 01:30 are
    // an hour apart, so the second is a different reminder entirely.
    const repeated = new Date(occurrence.getTime() + 3_600_000);
    expect(reminderTime(repeated, 10).getTime() - reminder.getTime()).toBe(
      3_600_000,
    );
  });
});
