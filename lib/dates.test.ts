import { describe, expect, it } from "vitest";
import { addDays, formatWeekdayInitial } from "@/lib/dates";

describe("dates", () => {
  it("shifts calendar days across DST boundaries", () => {
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
  });

  it("returns a non-empty weekday initial that repeats every seven days", () => {
    const day = "2026-11-29";
    const initial = formatWeekdayInitial(day);
    expect(initial.length).toBeGreaterThan(0);
    expect(formatWeekdayInitial(addDays(day, 7))).toBe(initial);
  });
});
