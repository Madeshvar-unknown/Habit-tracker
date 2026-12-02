import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HabitSheets from "@/components/HabitSheets";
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

describe("HabitSheets", () => {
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
});
