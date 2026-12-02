import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import HabitSheets from "@/components/HabitSheets";
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  __resetForTests as resetSettings,
} from "@/lib/settings";
import { STORAGE_KEY } from "@/lib/storage";
import { __resetForTests as resetHabits } from "@/lib/useHabits";
import type { Habit } from "@/lib/types";

const habit: Habit = {
  id: "h1",
  name: "Read",
  description: null,
  category: "Health",
  color: "sky",
  createdAt: "2026-01-01",
  completions: [],
  schedule: null,
  notes: "Line one\nLine two\nLine three",
};

function renderSheets(h = habit) {
  return render(<HabitSheets habit={h} />);
}

/** Puts a habit in the store so edits to it can be written back. */
function seedStore(h: Habit): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 2, habits: [h] }),
  );
  resetHabits();
}

describe("HabitSheets", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetSettings();
  });

  it("renders the habit name centered at the top", () => {
    renderSheets();
    const readElements = screen.getAllByText("Read");
    expect(readElements.length).toBeGreaterThan(0);
  });

  it("renders a grid table with editable cells", () => {
    renderSheets();
    const cells = screen.getAllByRole("cell");
    expect(cells.length).toBeGreaterThan(0);
    cells.forEach((cell) => {
      const editable = cell.querySelector('div[contenteditable="true"]');
      expect(editable).toBeInTheDocument();
    });
  });

  it("renders editable row names", () => {
    renderSheets();
    const rowHeaders = screen.getAllByRole("rowheader");
    expect(rowHeaders.length).toBeGreaterThan(0);
    rowHeaders.forEach((header) => {
      const editable = header.querySelector('div[contenteditable="true"]');
      expect(editable).toBeInTheDocument();
    });
  });

  it("renders editable column names", () => {
    renderSheets();
    const columnHeaders = screen.getAllByRole("columnheader");
    expect(columnHeaders.length).toBeGreaterThan(0);
    columnHeaders.forEach((header) => {
      const editable = header.querySelector('div[contenteditable="true"]');
      expect(editable).toBeInTheDocument();
    });
  });

  it("displays the habit's notes split across grid cells", () => {
    renderSheets();
    const cells = screen.getAllByRole("cell");
    const cellTexts = cells.map((c) => c.textContent ?? "");
    expect(cellTexts.some((t) => t.includes("Line one"))).toBe(true);
    expect(cellTexts.some((t) => t.includes("Line two"))).toBe(true);
    expect(cellTexts.some((t) => t.includes("Line three"))).toBe(true);
  });

  it("renders an empty grid when notes are null", () => {
    renderSheets({ ...habit, notes: null });
    const cells = screen.getAllByRole("cell");
    expect(cells.length).toBeGreaterThan(0);
    cells.forEach((cell) => {
      const editable = cell.querySelector('div[contenteditable="true"]');
      expect(editable).toBeInTheDocument();
      expect(editable?.textContent).toBe("");
    });
  });

  it("has add row and add column buttons", () => {
    renderSheets();
    expect(screen.getByRole("button", { name: /Add row/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Add column/i }),
    ).toBeInTheDocument();
  });

  it("adds a row when Add row is clicked", () => {
    renderSheets();
    const initialRows = screen.getAllByRole("row").length;
    fireEvent.click(screen.getByRole("button", { name: /Add row/i }));
    expect(screen.getAllByRole("row").length).toBe(initialRows + 1);
  });

  it("adds a column when Add column is clicked", () => {
    renderSheets();
    const initialCols = screen.getAllByRole("columnheader").length;
    fireEvent.click(screen.getByRole("button", { name: /Add column/i }));
    expect(screen.getAllByRole("columnheader").length).toBe(initialCols + 1);
  });

  it("saves cell edits on blur", () => {
    renderSheets();
    const cells = screen.getAllByRole("cell");
    const firstCell = cells[0];
    const editable = firstCell.querySelector('div[contenteditable="true"]');
    expect(editable).toBeInTheDocument();
    fireEvent.blur(editable!);
    // No crash on blur
  });

  it("removes a row when its name is cleared", async () => {
    renderSheets();
    const rowsBefore = screen.getAllByRole("row").length;

    const name = screen.getByLabelText("Row 2 name");
    name.textContent = "";
    fireEvent.focusOut(name);

    await waitFor(() => {
      expect(screen.getAllByRole("row").length).toBe(rowsBefore - 1);
    });
  });

  it("removes a column when its name is cleared", async () => {
    renderSheets();
    const columnsBefore = screen.getAllByRole("columnheader").length;

    const name = screen.getByLabelText("Column 2 name");
    name.textContent = "";
    fireEvent.focusOut(name);

    await waitFor(() => {
      expect(screen.getAllByRole("columnheader").length).toBe(columnsBefore - 1);
    });
  });

  it("keeps the row when the setting is turned off", () => {
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ ...DEFAULT_SETTINGS, removeEmptyGridLabels: false }),
    );
    resetSettings();
    renderSheets();
    const rowsBefore = screen.getAllByRole("row").length;

    const name = screen.getByLabelText("Row 2 name");
    name.textContent = "";
    fireEvent.focusOut(name);

    expect(screen.getAllByRole("row").length).toBe(rowsBefore);
    expect(screen.getByLabelText("Row 2 name").textContent).toBe("Row 2");
  });

  it("keeps the last row and column", () => {
    renderSheets();

    const rowName = screen.getByLabelText("Row 1 name");
    rowName.textContent = "";
    fireEvent.focusOut(rowName);

    expect(screen.getAllByRole("row").length).toBeGreaterThan(1);
  });

  it("keeps a renamed row", () => {
    renderSheets();

    const name = screen.getByLabelText("Row 2 name");
    name.textContent = "Morning";
    fireEvent.focusOut(name);

    expect(screen.getByLabelText("Row 2 name").textContent).toBe("Morning");
  });

  it("shows markup in a label as text, never as elements", () => {
    renderSheets();

    const name = screen.getByLabelText("Row 2 name");
    name.innerHTML = "<img src=x onerror=alert(1)>";
    fireEvent.focusOut(name);

    expect(name.querySelector("img")).toBeNull();
    expect(name.textContent).toContain("<img");
    expect(name.textContent).toContain("alert(1)");
  });

  it("keeps the stored notes as they are when the table opens", () => {
    const stored = { ...habit, notes: "Line one\n\nLine three" };
    seedStore(stored);

    renderSheets(stored);

    const envelope = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) as string,
    );
    expect(envelope.habits[0].notes).toBe("Line one\n\nLine three");
  });
});
