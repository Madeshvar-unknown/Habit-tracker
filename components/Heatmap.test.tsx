import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Heatmap from "@/components/Heatmap";
import HabitCard from "@/components/HabitCard";
import { todayISO, addDays } from "@/lib/dates";
import type { Habit } from "@/lib/types";

const TODAY = todayISO();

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
 */
describe("Heatmap cells", () => {
  it("gives every cell an intrinsic height", () => {
    renderHeatmap();

    const cells = screen.getAllByRole("gridcell");
    expect(cells.length).toBe(30);

    for (const cell of cells) {
      // `h-full` resolves against an indefinite grid row and collapses the
      // cell to its borders; `aspect-square` gives it a real height.
      expect(cell.className).toContain("aspect-square");
      expect(cell.className).not.toContain("h-full");
    }
  });

  it("keeps the empty cells distinct from the completed ones", () => {
    renderHeatmap();

    const missed = screen.getAllByRole("gridcell").filter(
      (c) => c.getAttribute("data-status") === "missed",
    );
    const done = screen.getAllByRole("gridcell").filter(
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
    const missed = screen
      .getAllByRole("gridcell")
      .find((c) => c.getAttribute("data-status") === "missed");
    const missedTokens = backgroundTokens(missed as Element);

    // Sharing a background token with the card made empty cells invisible.
    const shared = cardTokens.filter((t) => missedTokens.includes(t));
    expect(shared).toEqual([]);
  });
});
