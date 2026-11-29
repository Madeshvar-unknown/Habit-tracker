import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { STORAGE_KEY } from "@/lib/storage";
import { __resetForTests as resetHabits } from "@/lib/useHabits";
import { __resetForTests as resetSettings } from "@/lib/settings";
import type { Habit } from "@/lib/types";

function habit(id: string, name: string, time: string | null): Habit {
  return {
    id,
    name,
    description: null,
    category: "General",
    color: "sky",
    createdAt: "2026-01-01",
    completions: [],
    schedule: time === null ? null : { time, days: [] },
  };
}

function seedStore(habits: Habit[]): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 3, habits }),
  );
}

async function renderTracker() {
  resetHabits();
  resetSettings();
  const mod = await import("@/components/HabitTracker");
  const HabitTracker = mod.default as React.ComponentType;
  return render(<HabitTracker />);
}

/** Fills the start-time field with a whole time at once. */
function typeTime(value: string): void {
  fireEvent.change(screen.getByLabelText("Start time"), {
    target: { value },
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("scheduling", () => {
  it("stores the start time and the weekdays the habit repeats on", async () => {
    await renderTracker();

    await userEvent.click(screen.getByRole("button", { name: "New habit" }));
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    typeTime("7:30 AM");
    await userEvent.click(screen.getByRole("button", { name: "Monday" }));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    await screen.findByText("Meditate");

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) as string);
    expect(stored.habits[0].schedule).toEqual({ time: "07:30", days: [1] });
  });

  it("shows the scheduled time on the card in the chosen format", async () => {
    await renderTracker();

    await userEvent.click(screen.getByRole("button", { name: "New habit" }));
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    typeTime("7:30 AM");
    await userEvent.click(screen.getByRole("button", { name: "Monday" }));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    await screen.findByText("Meditate");
    expect(screen.getByText("7:30 AM · Mon")).toBeInTheDocument();

    // --- switch the app to the 24-hour format ---
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    await userEvent.click(await screen.findByRole("button", { name: "24-hour" }));

    expect(await screen.findByText("07:30 · Mon")).toBeInTheDocument();
  });

  it("warns when another habit is due at nearly the same time", async () => {
    seedStore([habit("h1", "Read", "09:30")]);
    await renderTracker();

    await userEvent.click(screen.getByRole("button", { name: "New habit" }));
    await userEvent.click(screen.getByLabelText("Set a start time"));
    typeTime("9:32 AM");

    expect(await screen.findByRole("status")).toHaveTextContent(
      '"Read" is due at nearly the same time',
    );
  });

  it("does not warn when the habits are far enough apart", async () => {
    seedStore([habit("h1", "Read", "09:30")]);
    await renderTracker();

    await userEvent.click(screen.getByRole("button", { name: "New habit" }));
    await userEvent.click(screen.getByLabelText("Set a start time"));
    typeTime("11:00 AM");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("refuses to save a habit with a start time but no time", async () => {
    await renderTracker();

    await userEvent.click(screen.getByRole("button", { name: "New habit" }));
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    expect(
      await screen.findByText("Enter a start time, like 7:30 AM."),
    ).toBeInTheDocument();
    expect(
      window.localStorage.getItem(STORAGE_KEY) ?? "",
    ).not.toContain("Meditate");
  });

  it("refuses to save a habit whose time cannot be read", async () => {
    await renderTracker();

    await userEvent.click(screen.getByRole("button", { name: "New habit" }));
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    typeTime("half past seven");
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    expect(
      await screen.findByText("Enter a time like 7:30 AM."),
    ).toBeInTheDocument();
    expect(
      window.localStorage.getItem(STORAGE_KEY) ?? "",
    ).not.toContain("Meditate");
  });
});
