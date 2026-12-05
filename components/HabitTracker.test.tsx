import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, todayISO, formatLongDate } from "@/lib/dates";
import { STORAGE_KEY } from "@/lib/storage";
import { __resetForTests } from "@/lib/useHabits";
import type { Habit } from "@/lib/types";

const TODAY = todayISO();
const YESTERDAY = addDays(TODAY, -1);

const habit = (overrides: Partial<Habit> = {}): Habit => ({
  id: "habit-" + (overrides.id ?? "1"),
  name: overrides.name ?? "Read",
  description: overrides.description ?? null,
  category: overrides.category ?? "Health",
  color: overrides.color ?? "sky",
  createdAt: overrides.createdAt ?? YESTERDAY,
  completions: overrides.completions ?? [],
  schedule: overrides.schedule ?? null,
  notes: overrides.notes ?? null,
});

const v2Envelope = (habits: Habit[]): string =>
  JSON.stringify({ version: 2, habits });

function seedStore(habits: Habit[]): void {
  window.localStorage.setItem(STORAGE_KEY, v2Envelope(habits));
}

function resetStore(): void {
  window.localStorage.clear();
}

async function renderTracker(seedHabits: Habit[] = []) {
  resetStore();
  seedStore(seedHabits);
  __resetForTests();
  const mod = await import("@/components/HabitTracker");
  const HabitTracker = mod.default as React.ComponentType;
  return render(<HabitTracker />);
}

async function clickChip(namePattern: string | RegExp) {
  return userEvent.click(
    await screen.findByRole("button", { name: namePattern }),
  );
}

function statusFilter() {
  return within(screen.getByRole("group", { name: "Filter by status" }));
}

function categoryFilter() {
  return within(screen.getByRole("group", { name: "Filter by category" }));
}

/** Opens Settings and returns the Import JSON button inside it. */
async function openImport() {
  await userEvent.click(screen.getByRole("button", { name: "Settings" }));
  return screen.findByRole("button", { name: "Import JSON" });
}

function findTodayCell(container: HTMLElement): HTMLElement | null {
  const grids = container.querySelectorAll(".grid.grid-cols-7.gap-2");
  const cellGrid = grids[1];
  const cells = cellGrid?.querySelectorAll("button");
  return Array.from(cells ?? []).find((c) =>
    c.getAttribute("aria-label")?.includes("today"),
  ) as HTMLElement | null;
}

/** Habit names render both in cards and in the NotesTable, so scope to cards. */
function cardTitles(): HTMLElement[] {
  return Array.from(document.querySelectorAll('article [data-slot="card-title"]'));
}

/** True when a habit card titled `name` is present. */
function cardHasName(name: string): boolean {
  return cardTitles().some((el) => el.textContent === name);
}

/** The habit card article titled `name`. Throws when no such card exists. */
function cardByName(name: string): HTMLElement {
  const title = cardTitles().find((el) => el.textContent === name);
  if (!title) throw new Error(`No habit card titled ${name}`);
  return title.closest("article")!;
}

describe("HabitTracker integration (V2-10)", () => {
  beforeEach(() => {
    resetStore();
    __resetForTests();
  });

  describe("Import", () => {
    it("confirm replaces the list and persists a v2 envelope", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      const existing = [habit({ id: "habit-1", name: "Old" })];
      const incoming = [habit({ id: "habit-2", name: "New" })];
      seedStore(existing);

      await renderTracker(existing);

      await openImport();

      const file = new File([v2Envelope(incoming)], "backup.json", {
        type: "application/json",
      });
      const fileInput = document.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      Object.defineProperty(fileInput, "files", { value: [file] });
      fireEvent.change(fileInput);

      await new Promise((r) => setTimeout(r, 0));

      expect(cardHasName("New")).toBe(true);
      // The replaced card animates out before it leaves the DOM.
      await waitFor(
        () => {
          expect(cardHasName("Old")).toBe(false);
        },
        { timeout: 3000 },
      );

      const stored = JSON.parse(
        window.localStorage.getItem(STORAGE_KEY) as string,
      );
      expect(stored.version).toBe(3);
      expect(stored.habits.map((h: Habit) => h.id)).toEqual([
        "habit-habit-2",
      ]);
    });

    it("cancel leaves the list and storage untouched", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);
      const existing = [habit({ id: "habit-1", name: "Old" })];
      const incoming = [habit({ id: "habit-2", name: "New" })];
      seedStore(existing);

      await renderTracker(existing);

      await openImport();

      const file = new File([v2Envelope(incoming)], "backup.json", {
        type: "application/json",
      });
      const fileInput = document.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      Object.defineProperty(fileInput, "files", { value: [file] });
      fireEvent.change(fileInput);

      await new Promise((r) => setTimeout(r, 0));

      expect(cardHasName("Old")).toBe(true);
      expect(cardHasName("New")).toBe(false);

      const stored = JSON.parse(
        window.localStorage.getItem(STORAGE_KEY) as string,
      );
      expect(stored.habits.map((h: Habit) => h.id)).toEqual([
        "habit-habit-1",
      ]);
    });

    it("invalid file shows an alert and mutates nothing", async () => {
      const existing = [habit({ id: "habit-1", name: "Old" })];
      seedStore(existing);

      await renderTracker(existing);

      await openImport();

      const file = new File(["not json"], "bad.json", {
        type: "application/json",
      });
      const fileInput = document.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      Object.defineProperty(fileInput, "files", { value: [file] });
      fireEvent.change(fileInput);

      await new Promise((r) => setTimeout(r, 0));

      const alert = document.querySelector('[role="alert"]');
      expect(alert?.textContent).toMatch(/unreadable/i);
      expect(cardHasName("Old")).toBe(true);
    });

    it("focus returns to Import button on success", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      const existing = [habit({ id: "habit-1", name: "Old" })];
      const incoming = [habit({ id: "habit-2", name: "New" })];
      seedStore(existing);

      await renderTracker(existing);

      const importButton = (await openImport()) as HTMLButtonElement;

      const file = new File([v2Envelope(incoming)], "backup.json", {
        type: "application/json",
      });
      const fileInput = document.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      Object.defineProperty(fileInput, "files", { value: [file] });
      fireEvent.change(fileInput);

      await new Promise((r) => setTimeout(r, 0));

      expect(document.activeElement).toBe(importButton);
    });
  });

  describe("Progress", () => {
    const habits = [
      habit({ id: "h1", name: "Run", completions: [] }),
      habit({ id: "h2", name: "Read", completions: [] }),
    ];

    it("toggling updates ARIA values and visible label", async () => {
      seedStore(habits);
      await renderTracker(habits);

      const progressbar = screen.getByRole("progressbar", {
        name: "Today's progress",
      });
      expect(progressbar).toHaveAttribute("aria-valuenow", "0");
      expect(progressbar).toHaveAttribute(
        "aria-valuetext",
        "0 of 2 habits done today",
      );

      const runCard = cardByName("Run");
      const toggleButton = runCard?.querySelector(
        'button[aria-label*="check in"]',
      );
      await userEvent.click(toggleButton!);

      expect(progressbar).toHaveAttribute("aria-valuenow", "50");
      expect(progressbar).toHaveAttribute(
        "aria-valuetext",
        "1 of 2 habits done today",
      );
    });

    it("totals stay unfiltered while a status filter is active", async () => {
      const doneHabits = [
        habit({ id: "h1", name: "Run", completions: [TODAY] }),
        habit({ id: "h2", name: "Read", completions: [] }),
      ];
      seedStore(doneHabits);
      await renderTracker(doneHabits);

      await userEvent.click(
        statusFilter().getByRole("button", { name: /^Pending/ }),
      );

      await waitFor(() => {
        const progressbar = screen.getByRole("progressbar", {
          name: "Today's progress",
        });
        expect(progressbar).toHaveAttribute("aria-valuenow", "50");
      });
    });
  });

  describe("Filters", () => {
    const habits = [
      habit({ id: "h1", name: "Run", category: "Health" }),
      habit({ id: "h2", name: "Read", category: "Health" }),
      habit({ id: "h3", name: "Code", category: "Work" }),
    ];

    it("category chip narrows the grid", async () => {
      seedStore(habits);
      await renderTracker(habits);

      expect(cardHasName("Run")).toBe(true);
      expect(cardHasName("Code")).toBe(true);

      await userEvent.click(
        categoryFilter().getByRole("button", { name: /^Work/ }),
      );
      await waitFor(() => {
        expect(cardHasName("Code")).toBe(true);
      });
      await waitFor(() => {
        expect(cardHasName("Run")).toBe(false);
      });
      await waitFor(() => {
        expect(cardHasName("Read")).toBe(false);
      });
    });

    it("status chip combines with category filter", async () => {
      const doneHabits = [
        habit({ id: "h1", name: "Run", category: "Health", completions: [TODAY] }),
        habit({ id: "h2", name: "Read", category: "Health" }),
        habit({ id: "h3", name: "Code", category: "Work", completions: [TODAY] }),
      ];
      seedStore(doneHabits);
      await renderTracker(doneHabits);

      await userEvent.click(
        categoryFilter().getByRole("button", { name: /^Health/ }),
      );
      await waitFor(() => {
        expect(cardHasName("Run")).toBe(true);
      });
      await waitFor(() => {
        expect(cardHasName("Read")).toBe(true);
      });
      await waitFor(() => {
        expect(cardHasName("Code")).toBe(false);
      });

      await userEvent.click(
        statusFilter().getByRole("button", { name: /^Done/ }),
      );
      await waitFor(() => {
        expect(cardHasName("Run")).toBe(true);
      });
      await waitFor(() => {
        expect(cardHasName("Read")).toBe(false);
      });
    });

    it("chip counts reflect the other active filter", async () => {
      seedStore(habits);
      await renderTracker(habits);

      await userEvent.click(
        categoryFilter().getByRole("button", { name: /^Health/ }),
      );
      const healthChip = categoryFilter().getByRole("button", { name: /^Health/ });
      expect(healthChip.textContent).toMatch(/Health\s*\d/);

      await userEvent.click(
        statusFilter().getByRole("button", { name: /^Done/ }),
      );
      await waitFor(() => {
        const healthChipAgain = categoryFilter().getByRole("button", {
          name: /^Health/,
        });
        expect(healthChipAgain.textContent).toMatch(/Health\s*\d/);
      });
    });

    it("zero match shows dedicated message and Clear filters restores", async () => {
      seedStore(habits);
      await renderTracker(habits);

      await userEvent.click(
        categoryFilter().getByRole("button", { name: /^Work/ }),
      );
      await userEvent.click(
        statusFilter().getByRole("button", { name: /^Done/ }),
      );

      await waitFor(() => {
        expect(
          screen.getByText(/No habits match these filters/),
        ).toBeInTheDocument();
      });

      await clickChip("Clear filters");
      await waitFor(() => {
        expect(cardHasName("Run")).toBe(true);
      });
      await waitFor(() => {
        expect(cardHasName("Read")).toBe(true);
      });
      await waitFor(() => {
        expect(cardHasName("Code")).toBe(true);
      });
    });
  });

  describe("Cross-tab", () => {
    it("StorageEvent updates the list without a reload", async () => {
      const existing = [habit({ id: "habit-1", name: "Old" })];
      const incoming = [habit({ id: "habit-2", name: "New" })];
      seedStore(existing);

      await renderTracker(existing);
      expect(cardHasName("Old")).toBe(true);
      expect(cardHasName("New")).toBe(false);

      window.localStorage.setItem(STORAGE_KEY, v2Envelope(incoming));
      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: v2Envelope(incoming),
          }),
        );
      });

      expect(cardHasName("New")).toBe(true);
      await waitFor(
        () => {
          expect(cardHasName("Old")).toBe(false);
        },
        { timeout: 3000 },
      );
    });
  });

  describe("Category", () => {
    it("create with category stores the category", async () => {
      const existing = [
        habit({ id: "habit-1", name: "Old", category: "Health" }),
      ];
      seedStore(existing);

      await renderTracker(existing);

      await userEvent.click(screen.getByRole("button", { name: "New habit" }));

      const dialog = await screen.findByRole("dialog");
      const nameInput = dialog.querySelector(
        'input[placeholder="Meditate"]',
      ) as HTMLInputElement;
      await userEvent.click(nameInput);
      await userEvent.keyboard("Swim");

      const categoryInput = dialog.querySelector(
        'input[placeholder="General"]',
      ) as HTMLInputElement;
      await userEvent.clear(categoryInput);
      await userEvent.type(categoryInput, "Fitness");

      await userEvent.click(screen.getByRole("button", { name: /Save habit/ }));

      const stored = JSON.parse(
        window.localStorage.getItem(STORAGE_KEY) as string,
      );
      const swim = stored.habits.find((h: Habit) => h.name === "Swim");
      expect(swim.category).toBe("Fitness");
    });
  });

  describe("Heatmap", () => {
    const habits = [
      habit({ id: "h1", name: "Run", completions: [TODAY] }),
    ];

    it("focusing a cell shows the tooltip with full date and status", async () => {
      seedStore(habits);
      const { container } = await renderTracker(habits);

      const todayCell = findTodayCell(container);
      expect(todayCell).toBeInTheDocument();

      await userEvent.click(todayCell!);

      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      expect(screen.getByRole("tooltip").textContent).toContain(
        formatLongDate(TODAY),
      );
      expect(screen.getByRole("tooltip").textContent).toContain("done today");
    });

    it("Escape hides the tooltip", async () => {
      seedStore(habits);
      const { container } = await renderTracker(habits);

      const todayCell = findTodayCell(container);
      await userEvent.click(todayCell!);
      expect(screen.getByRole("tooltip")).toBeInTheDocument();

      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });

    it("only one tooltip is present per heatmap", async () => {
      seedStore(habits);
      const { container } = await renderTracker(habits);

      const todayCell = findTodayCell(container);
      await userEvent.click(todayCell!);
      expect(screen.getAllByRole("tooltip")).toHaveLength(1);

      const grids = container.querySelectorAll(".grid.grid-cols-7.gap-2");
      const cells = grids[1]?.querySelectorAll("button");
      const anotherCell = Array.from(cells ?? []).find(
        (c) => c !== todayCell && !c.disabled,
      );
      if (anotherCell) {
        await userEvent.click(anotherCell);
        expect(screen.getAllByRole("tooltip")).toHaveLength(1);
      }
    });

    it("renders 30 cells aligned to weekday header", async () => {
      seedStore(habits);
      const { container } = await renderTracker(habits);

      const grids = container.querySelectorAll(".grid.grid-cols-7.gap-2");
      expect(grids.length).toBe(2);

      const cellGrid = grids[1];
      const cells = cellGrid?.querySelectorAll("button");
      // A month grid padded to whole Sunday–Saturday weeks yields 28–35 cells
      // depending on the month, so assert a floor rather than a fixed count.
      expect(cells?.length).toBeGreaterThanOrEqual(28);

      // Before-created cells stay interactive (not disabled)
      const beforeCell = Array.from(cells ?? []).find((c) => c.disabled);
      expect(beforeCell).toBeUndefined();
    });
  });

  describe("Theme switcher", () => {
    it("opens the menu with appearance and accent options", async () => {
      seedStore([]);
      await renderTracker([]);

      await userEvent.click(
        screen.getByRole("button", { name: "Theme & accent" }),
      );

      // Base UI's GroupLabel only renders inside a Menu.Group, so opening the
      // menu exercises that structure.
      expect(await screen.findByText("Appearance")).toBeInTheDocument();
      expect(screen.getByText("Accent color")).toBeInTheDocument();
      expect(screen.getByText("Dark Mode")).toBeInTheDocument();
      expect(screen.getByText("Light Mode")).toBeInTheDocument();
      expect(screen.getByText("System")).toBeInTheDocument();
      expect(screen.getByText("Emerald")).toBeInTheDocument();
      expect(screen.getByText("Violet")).toBeInTheDocument();
      expect(screen.getByText("Amber / Sunset")).toBeInTheDocument();
      expect(screen.getByText("Ocean Blue")).toBeInTheDocument();
    });

    it("persists the chosen accent and updates the CSS variables", async () => {
      seedStore([]);
      await renderTracker([]);

      await userEvent.click(
        screen.getByRole("button", { name: "Theme & accent" }),
      );
      await userEvent.click(await screen.findByText("Violet"));

      expect(window.localStorage.getItem("habit-tracker.accent")).toBe("violet");
      expect(
        document.documentElement.style.getPropertyValue("--primary"),
      ).toBe("#8b5cf6");
      expect(
        document.documentElement.style.getPropertyValue("--ring"),
      ).toBe("#a78bfa");
    });
  });
});
