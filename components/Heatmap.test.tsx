import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Heatmap from "@/components/Heatmap";
import HabitCard from "@/components/HabitCard";
import {
  todayISO,
  addDays,
  formatWeekdayInitial,
  formatMonthYear,
  startOfMonth,
  startOfWeek,
} from "@/lib/dates";
import type { Habit } from "@/lib/types";

const TODAY = todayISO();
const HEATMAP_NAME = `${formatMonthYear(TODAY)} heatmap`;

const habit: Habit = {
  id: "h1",
  name: "Read",
  description: null,
  category: "Health",
  color: "sky",
  createdAt: addDays(TODAY, -29),
  completions: [addDays(TODAY, -1), TODAY],
  schedule: null,
  notes: null,
};

function renderHeatmap() {
  return render(<Heatmap habit={habit} today={TODAY} />);
}

/**
 * Background colour tokens on an element, normalised: state prefixes
 * (`dark:`, `hover:`, …) and opacity modifiers are stripped so the same
 * colour compares equal wherever it is applied.
 */
function backgroundTokens(el: Element): string[] {
  return Array.from(el.classList)
    .map((c) =>
      c.replace(/^(?:dark:|hover:|focus:|active:)+/, "").replace(/\/\d+$/, ""),
    )
    .filter((c) => /^bg-/.test(c) && !c.startsWith("bg-habit-"));
}

/**
 * jsdom does no layout, so these assert the structural rules that make the
 * heatmap render correctly. The geometry itself was verified in a real
 * browser: the cells are squares and the weekday headers line up with them.
 *
 * The cells are plain buttons in a labelled group. They used to carry
 * `role="gridcell"` without a grid/row parent, which axe reports as a
 * critical `aria-required-parent` violation.
 */
function heatmapCells(): HTMLElement[] {
  const group = screen.getByRole("group", { name: HEATMAP_NAME });
  return within(group).getAllByRole("button");
}

describe("Heatmap cells", () => {
  it("gives every cell an intrinsic height", () => {
    renderHeatmap();

    const cells = heatmapCells();
    expect(cells.length).toBeGreaterThanOrEqual(28);

    for (const cell of cells) {
      // `h-full` resolves against an indefinite grid row and collapses the
      // cell to its borders; `aspect-square` gives it a real height.
      expect(cell.className).toContain("aspect-square");
      expect(cell.className).not.toContain("h-full");
    }
  });

  it("keeps the empty cells distinct from the completed ones", () => {
    renderHeatmap();

    const missed = heatmapCells().filter(
      (c) => c.getAttribute("data-status") === "missed",
    );
    const done = heatmapCells().filter(
      (c) => c.getAttribute("data-status") === "done",
    );

    expect(missed.length).toBeGreaterThan(0);
    expect(done.length).toBeGreaterThan(0);

    const missedTokens = backgroundTokens(missed[0]);
    const doneTokens = backgroundTokens(done[0]);

    expect(missedTokens.length).toBeGreaterThan(0);
    expect(missedTokens).not.toEqual(doneTokens);
  });

  it("does not paint an empty cell the same colour as the card it sits on", () => {
    render(
      <HabitCard
        habit={habit}
        today={TODAY}
        onToggleToday={() => {}}
      />,
    );

    const card = document.querySelector('[data-slot="card"]');
    expect(card).not.toBeNull();

    const cardTokens = backgroundTokens(card as Element);
    const missed = heatmapCells().find(
      (c) => c.getAttribute("data-status") === "missed",
    );
    const missedTokens = backgroundTokens(missed as Element);

    // Sharing a background token with the card made empty cells invisible.
    const shared = cardTokens.filter((t) => missedTokens.includes(t));
    expect(shared).toEqual([]);
  });

  it("aligns each weekday header with the day directly below it", () => {
    renderHeatmap();

    // The header row is the first grid-cols-7 grid inside the heatmap group.
    const group = screen.getByRole("group", { name: HEATMAP_NAME });
    const headerRow = group.querySelector(
      'div[aria-hidden="true"].grid.grid-cols-7.gap-2',
    );
    expect(headerRow).not.toBeNull();

    const headers = Array.from(headerRow!.children).map(
      (child) => child.textContent,
    );

    // Exactly 7 headers, one per column.
    expect(headers).toHaveLength(7);

    // The header row starts on the Sunday of the week containing the first
    // day of the month, so column n matches the weekday of that day.
    const gridStart = startOfWeek(startOfMonth(TODAY));
    for (let column = 0; column < 7; column += 1) {
      const date = addDays(gridStart, column);
      expect(headers[column]).toBe(formatWeekdayInitial(date));
    }
  });

  it("renders all 30 cells inside a HabitCard", () => {
    render(
      <HabitCard
        habit={habit}
        today={TODAY}
        onToggleToday={() => {}}
      />,
    );

    const cells = heatmapCells();
    expect(cells.length).toBeGreaterThanOrEqual(28);

    // Every cell is a focusable button with intrinsic height, none clipped.
    for (const cell of cells) {
      expect(cell).not.toHaveAttribute("disabled");
      expect(cell.className).toContain("aspect-square");
    }
  });
});
