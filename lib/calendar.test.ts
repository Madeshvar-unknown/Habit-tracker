import { describe, expect, it } from "vitest";
import {
  buildYearCalendar,
  calendarCellSummary,
  calendarLevel,
  calendarMonthMarks,
  CALENDAR_DAYS,
} from "@/lib/calendar";
import { addDays, startOfWeek, weekdayIndex } from "@/lib/dates";
import type { Habit } from "@/lib/types";

const TODAY = "2026-11-29";

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "h1",
    name: "Read",
    description: null,
    category: "Health",
    color: "sky",
    createdAt: "2026-01-01",
    completions: [],
    schedule: null,
    notes: null,
    ...overrides,
  };
}

describe("calendarLevel", () => {
  it("buckets the share of a day's habits into quarters", () => {
    expect(calendarLevel(0, 4)).toBe(0);
    expect(calendarLevel(1, 4)).toBe(1);
    expect(calendarLevel(2, 4)).toBe(2);
    expect(calendarLevel(3, 4)).toBe(3);
    expect(calendarLevel(4, 4)).toBe(4);
  });

  it("treats a day with no habits as empty", () => {
    expect(calendarLevel(0, 0)).toBe(0);
    expect(calendarLevel(1, 0)).toBe(0);
  });

  it("puts a fully completed day at the top of the scale", () => {
    expect(calendarLevel(1, 1)).toBe(4);
    expect(calendarLevel(8, 8)).toBe(4);
  });
});

describe("buildYearCalendar", () => {
  it("spans at least a year and ends on today's week", () => {
    const calendar = buildYearCalendar([habit()], TODAY);

    expect(calendar.days.length).toBeGreaterThanOrEqual(CALENDAR_DAYS);
    expect(calendar.days[0].date <= addDays(TODAY, -(CALENDAR_DAYS - 1))).toBe(
      true,
    );

    // Today is in the grid, and the grid ends with the Saturday of today's
    // week so the last column is a whole week like every other one.
    expect(calendar.days.some((day) => day.date === TODAY)).toBe(true);
    expect(calendar.days[calendar.days.length - 1].date).toBe(
      addDays(TODAY, 6 - weekdayIndex(TODAY)),
    );
  });

  it("lays the days out in whole Sunday-to-Saturday weeks", () => {
    const calendar = buildYearCalendar([habit()], TODAY);

    expect(calendar.days.length % 7).toBe(0);
    expect(calendar.weeks.length).toBe(calendar.days.length / 7);
    for (const week of calendar.weeks) {
      expect(week.days).toHaveLength(7);
      expect(weekdayIndex(week.days[0].date)).toBe(0);
    }
    expect(calendar.weeks[0].days[0].date).toBe(
      startOfWeek(calendar.weeks[0].days[0].date),
    );
  });

  it("counts a habit towards a day only from the day it was created", () => {
    const calendar = buildYearCalendar(
      [habit({ createdAt: "2026-11-20" })],
      TODAY,
    );

    const before = calendar.days.find((day) => day.date === "2026-11-19");
    const after = calendar.days.find((day) => day.date === "2026-11-20");

    expect(before?.eligible).toBe(0);
    expect(before?.before).toBe(true);
    expect(after?.eligible).toBe(1);
    expect(after?.before).toBe(false);
  });

  it("ignores a completion recorded before the habit existed", () => {
    const calendar = buildYearCalendar(
      [habit({ createdAt: "2026-11-20", completions: ["2026-11-19"] })],
      TODAY,
    );

    const day = calendar.days.find((entry) => entry.date === "2026-11-19");
    expect(day?.completed).toBe(0);
  });

  it("adds up the check-ins across every habit", () => {
    const calendar = buildYearCalendar(
      [
        habit({ id: "a", completions: ["2026-11-27", "2026-11-28"] }),
        habit({ id: "b", completions: ["2026-11-28"] }),
      ],
      TODAY,
    );

    expect(calendar.checkIns).toBe(3);
    expect(calendar.activeDays).toBe(2);
    expect(calendar.bestDay).toBe(2);

    const busiest = calendar.days.find((day) => day.date === "2026-11-28");
    expect(busiest?.completed).toBe(2);
    expect(busiest?.eligible).toBe(2);
    expect(busiest?.level).toBe(4);
  });

  it("marks the days after today as upcoming and leaves them out of the totals", () => {
    const calendar = buildYearCalendar(
      [habit({ completions: ["2026-11-29", "2026-11-30"] })],
      TODAY,
    );

    const future = calendar.days.find((day) => day.date === "2026-11-30");
    expect(future?.future).toBe(true);

    // The future completion is not counted: only elapsed days are.
    expect(calendar.checkIns).toBe(1);
  });

  it("counts each habit once per day even if the list repeats a date", () => {
    const calendar = buildYearCalendar(
      [habit({ completions: ["2026-11-28", "2026-11-28"] })],
      TODAY,
    );

    const day = calendar.days.find((entry) => entry.date === "2026-11-28");
    expect(day?.completed).toBe(1);
  });
});

describe("calendarMonthMarks", () => {
  it("labels one column per month", () => {
    const calendar = buildYearCalendar([habit()], TODAY);
    const marks = calendarMonthMarks(calendar.weeks);

    expect(marks.length).toBeGreaterThanOrEqual(12);
    expect(marks.length).toBeLessThanOrEqual(13);

    for (const mark of marks) {
      expect(mark.week).toBeGreaterThanOrEqual(0);
      expect(mark.week).toBeLessThan(calendar.weeks.length);
      expect(mark.label.length).toBeGreaterThan(0);
    }

    // One label per month, never two for the same month.
    const keys = new Set(marks.map((mark) => mark.key));
    expect(keys.size).toBe(marks.length);
  });

  it("pins each label to the week holding the first of that month", () => {
    const calendar = buildYearCalendar([habit()], TODAY);
    const marks = calendarMonthMarks(calendar.weeks);

    for (const mark of marks) {
      const week = calendar.weeks[mark.week];
      expect(week.days[0].date <= `${mark.key}-01`).toBe(true);
      expect(`${mark.key}-01` <= week.days[6].date).toBe(true);
    }
  });

  it("keeps the labels far enough apart to be read", () => {
    const calendar = buildYearCalendar([habit()], TODAY);
    const marks = calendarMonthMarks(calendar.weeks);

    for (let i = 1; i < marks.length; i += 1) {
      // A month is at least 28 days, so its label can never land on the
      // column next to the previous one.
      expect(marks[i].week - marks[i - 1].week).toBeGreaterThanOrEqual(4);
    }
  });
});

describe("calendarCellSummary", () => {
  const base = {
    date: TODAY,
    completed: 0,
    eligible: 0,
    level: 0 as const,
    future: false,
    before: false,
  };

  it("describes an empty day", () => {
    expect(calendarCellSummary(base)).toBe("no habits yet");
  });

  it("describes a day before any habit existed", () => {
    expect(calendarCellSummary({ ...base, before: true })).toBe(
      "before any habit existed",
    );
  });

  it("describes a partially completed day", () => {
    expect(
      calendarCellSummary({ ...base, completed: 2, eligible: 5, level: 2 }),
    ).toBe("2 of 5 habits completed");
  });

  it("describes a fully completed day", () => {
    expect(
      calendarCellSummary({ ...base, completed: 5, eligible: 5, level: 4 }),
    ).toBe("all 5 habits completed");
  });

  it("uses the singular for a single habit", () => {
    expect(
      calendarCellSummary({ ...base, completed: 1, eligible: 1, level: 4 }),
    ).toBe("all 1 habit completed");
    expect(calendarCellSummary({ ...base, eligible: 1 })).toBe(
      "0 of 1 habit completed",
    );
  });

  it("describes a day with habits but no check-ins", () => {
    expect(calendarCellSummary({ ...base, eligible: 3 })).toBe(
      "0 of 3 habits completed",
    );
  });

  it("describes an upcoming day", () => {
    expect(calendarCellSummary({ ...base, future: true })).toBe("upcoming");
  });
});
