import { fireEvent, render, screen, within } from "@testing-library/react";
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
    notes: null,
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

/** Opens the habit form from the header, or from the empty state when empty. */
async function openForm() {
  await userEvent.click(
    screen.getByRole("button", { name: /Add your first habit|New habit/ }),
  );
  // The dialog animates in, so wait for its fields before touching them.
  await screen.findByLabelText("Name");
}

/** Habit names render both in cards and in the NotesTable, so scope to cards. */
async function findCardTitle(name: string) {
  const titles = await screen.findAllByText(name);
  const cardTitle = titles.find((el) => el.closest("article"));
  if (!cardTitle) throw new Error(`No habit card titled ${name}`);
  return cardTitle;
}

/** Chooses a time using the hour wheel, minute wheel, and AM/PM toggle. */
function chooseTime(
  hour: number,
  minute: number,
  meridiem: "AM" | "PM" = "AM",
): void {
  const hours = screen.getByRole("listbox", { name: "Hours" });
  const minutes = screen.getByRole("listbox", { name: "Minutes" });

  fireEvent.click(
    within(hours).getByRole("option", { name: String(hour) }),
  );
  fireEvent.click(
    within(minutes).getByRole("option", { name: String(minute).padStart(2, "0") }),
  );
  fireEvent.click(screen.getByRole("button", { name: meridiem }));
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("scheduling", () => {
  it("stores the start time and the weekdays the habit repeats on", async () => {
    await renderTracker();

    await openForm();
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    chooseTime(7, 30);
    await userEvent.click(screen.getByRole("button", { name: "Monday" }));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    await findCardTitle("Meditate");

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) as string);
    expect(stored.habits[0].schedule).toEqual({ time: "07:30", days: [1] });
  });

  it("shows the scheduled time on the card in the chosen format", async () => {
    await renderTracker();

    await openForm();
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    chooseTime(7, 30);
    await userEvent.click(screen.getByRole("button", { name: "Monday" }));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    await findCardTitle("Meditate");
    expect(screen.getByText("7:30 AM · Mon")).toBeInTheDocument();

    // --- switch the app to the 24-hour format ---
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    await userEvent.click(await screen.findByRole("button", { name: "24-hour" }));

    expect(await screen.findByText("07:30 · Mon")).toBeInTheDocument();
  });

  it("warns when another habit is due at nearly the same time", async () => {
    seedStore([habit("h1", "Read", "09:30")]);
    await renderTracker();

    await openForm();
    await userEvent.click(screen.getByLabelText("Set a start time"));
    chooseTime(9, 32);

    expect(await screen.findByRole("status")).toHaveTextContent(
      '"Read" is due at nearly the same time',
    );
  });

  it("does not warn when the habits are far enough apart", async () => {
    seedStore([habit("h1", "Read", "09:30")]);
    await renderTracker();

    await openForm();
    await userEvent.click(screen.getByLabelText("Set a start time"));
    chooseTime(11, 0);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("refuses to save a habit with a start time but no time", async () => {
    await renderTracker();

    await openForm();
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

  it("uses the selected time when the start-time checkbox is enabled", async () => {
    await renderTracker();

    await openForm();
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    chooseTime(7, 30);
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    await findCardTitle("Meditate");

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) as string);
    expect(stored.habits[0].schedule).toEqual({ time: "07:30", days: [] });
  });

  it("stores the selected AM or PM time in 24-hour form", async () => {
    await renderTracker();

    await openForm();
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByLabelText("Set a start time"));
    chooseTime(7, 30, "PM");
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    await findCardTitle("Meditate");

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) as string);
    expect(stored.habits[0].schedule).toEqual({ time: "19:30", days: [] });
  });
});
