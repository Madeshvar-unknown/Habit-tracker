import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HabitCard from "@/components/HabitCard";
import { todayISO, addDays } from "@/lib/dates";
import type { Habit } from "@/lib/types";

const TODAY = todayISO();

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "h1",
    name: "Read",
    description: null,
    category: "Health",
    color: "sky",
    createdAt: addDays(TODAY, -10),
    completions: [],
    schedule: null,
    notes: null,
    ...overrides,
  };
}

function renderCard(h: Habit) {
  return render(<HabitCard habit={h} today={TODAY} onToggleToday={() => {}} />);
}

describe("HabitCard schedule timing", () => {
  it("hides the timing row when schedule.time is only `<br>` markup", () => {
    renderCard(habit({ schedule: { time: "<br>", days: [] } }));

    expect(screen.queryByText(/7:30|19:30/)).toBeNull();
  });

  it("hides the timing row when schedule.time is `<br/>` and `<br />`", () => {
    renderCard(habit({ schedule: { time: "<br/>  <br />", days: [] } }));

    expect(screen.queryByText(/7:30|19:30/)).toBeNull();
  });

  it("renders the timing row when schedule.time is a valid clock time", () => {
    renderCard(habit({ schedule: { time: "07:30", days: [] } }));

    expect(screen.getByText("7:30 AM")).toBeInTheDocument();
  });
});

describe("HabitCard check-in button", () => {
  it("renders the toggle as a pill that fits its icon and label", () => {
    renderCard(habit());

    const button = screen.getByRole("button", { name: /Done/ });

    // A fixed square width forced the icon and the label to overflow the
    // control, so the shape has to follow its contents instead.
    expect(button.className).not.toMatch(/w-\[\d+px\]/);
    expect(button.className).toContain("rounded-full");
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button).toHaveTextContent("Done");
  });

  it("keeps the accessible name containing the visible label (WCAG 2.5.3)", () => {
    renderCard(habit());

    const button = screen.getByRole("button", { name: /Done/ });

    expect(button).toHaveTextContent("Done");
    expect(button.getAttribute("aria-label")).toContain("Done");
    expect(button.getAttribute("aria-label")).toContain("Read");
  });

  it("reports its state through aria-pressed", () => {
    renderCard(habit({ completions: [TODAY] }));

    const button = screen.getByRole("button", { name: /Done/ });
    expect(button).toHaveAttribute("aria-pressed", "true");
    // Completed habits show the filled circle check, pending ones the outline.
    expect(button.querySelector(".lucide-circle-check")).not.toBeNull();
  });
});
