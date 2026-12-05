import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import YearCalendar from "@/components/YearCalendar";
import { addDays, formatFullDate } from "@/lib/dates";
import type { Habit } from "@/lib/types";

const TODAY = "2026-11-29";

function dayLabel(date: string, summary: string): RegExp {
  // The date is rendered in the reader's locale, so the expectation is built
  // from the same formatter rather than a hard-coded string.
  return new RegExp(
    `${formatFullDate(date).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: ${summary}`,
  );
}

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

const habits: Habit[] = [
  habit({ id: "a", completions: [addDays(TODAY, -1), TODAY] }),
  habit({ id: "b", completions: [TODAY] }),
];

function renderCalendar(list: Habit[] = habits) {
  return render(<YearCalendar habits={list} today={TODAY} />);
}

describe("YearCalendar", () => {
  it("renders a grid of one square per day of the year", () => {
    renderCalendar();

    const grid = screen.getByRole("grid");
    expect(grid).toBeInTheDocument();

    // Seven rows of seven-day weeks, plus the days that pad the first and
    // last week to whole Sunday-to-Saturday weeks.
    const cells = screen.getAllByRole("gridcell");
    expect(cells.length).toBeGreaterThanOrEqual(365);
    expect(cells.length % 7).toBe(0);

    const rows = within(grid).getAllByRole("row");
    expect(rows).toHaveLength(7);
  });

  it("labels every day with what was completed", () => {
    renderCalendar();

    const today = screen.getByRole(
      "gridcell",
      { name: dayLabel(TODAY, "all 2 habits completed") },
    );
    expect(today).toBeInTheDocument();

    const yesterday = screen.getByRole(
      "gridcell",
      { name: dayLabel(addDays(TODAY, -1), "1 of 2 habits completed") },
    );
    expect(yesterday).toBeInTheDocument();
  });

  it("marks the days after today as upcoming", () => {
    renderCalendar();

    const upcoming = screen.getAllByRole("gridcell", {
      name: /: upcoming$/,
    });
    expect(upcoming.length).toBeGreaterThan(0);
    expect(upcoming.length).toBeLessThanOrEqual(6);
  });

  it("colours a day by the share of its habits that were completed", () => {
    renderCalendar();

    const allDone = screen.getByRole("gridcell", {
      name: dayLabel(TODAY, "all 2 habits completed"),
    });
    const halfDone = screen.getByRole("gridcell", {
      name: dayLabel(addDays(TODAY, -1), "1 of 2 habits completed"),
    });
    const none = screen.getByRole("gridcell", {
      name: dayLabel(addDays(TODAY, -2), "0 of 2 habits completed"),
    });

    expect(allDone.className).toContain("--calendar-level-4");
    expect(halfDone.className).toContain("--calendar-level-2");
    expect(none.className).toContain("--calendar-empty");
  });

  it("keeps a single tab stop and moves it with the arrow keys", async () => {
    const user = userEvent.setup();
    renderCalendar();

    const cells = screen.getAllByRole("gridcell");
    const tabbable = cells.filter((cell) => cell.getAttribute("tabindex") === "0");
    expect(tabbable).toHaveLength(1);

    const today = screen.getByRole("gridcell", {
      name: dayLabel(TODAY, "all 2 habits completed"),
    });
    expect(today.getAttribute("tabindex")).toBe("0");

    today.focus();
    await user.keyboard("{ArrowLeft}");

    const moved = document.activeElement as HTMLElement;
    expect(moved.getAttribute("data-cell-index")).not.toBe(
      today.getAttribute("data-cell-index"),
    );

    const stillOne = screen
      .getAllByRole("gridcell")
      .filter((cell) => cell.getAttribute("tabindex") === "0");
    expect(stillOne).toHaveLength(1);
  });

  it("moves the tab stop to the day the pointer lands on", async () => {
    const user = userEvent.setup();
    renderCalendar();

    const yesterday = screen.getByRole("gridcell", {
      name: dayLabel(addDays(TODAY, -1), "1 of 2 habits completed"),
    });
    await user.click(yesterday);

    expect(yesterday.getAttribute("tabindex")).toBe("0");
    const tabbable = screen
      .getAllByRole("gridcell")
      .filter((cell) => cell.getAttribute("tabindex") === "0");
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(yesterday);
  });

  it("marks the grid as read-only", () => {
    renderCalendar();

    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
  });

  it("shows the totals for the year", () => {
    renderCalendar();

    expect(screen.getByText("check-ins")).toBeInTheDocument();
    expect(screen.getByText("active days")).toBeInTheDocument();
    expect(screen.getByText("in one day")).toBeInTheDocument();
  });

  it("explains the colour scale", () => {
    renderCalendar();

    expect(screen.getByText("Less")).toBeInTheDocument();
    expect(screen.getByText("More")).toBeInTheDocument();
  });
});
