"use client";

import { useState } from "react";
import { useHabits } from "@/lib/useHabits";
import type { Habit } from "@/lib/types";
import { Plus, Save } from "lucide-react";
import { cn } from "cn";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

/**
 * Google Sheets–like editable table for a single habit's notes.
 *
 * - The habit name is centered at the top of the box.
 * - Row names and column names are editable.
 * - Every cell is editable and saves on blur.
 * - The user can extend rows and columns with the "+ Row" / "+ Column"
 *   buttons.
 * - Each habit gets its own table — notes are never shared across habits.
 */
export default function HabitSheets({ habit }: { habit: Habit }) {
  const { editHabit } = useHabits();

  const [rowCount, setRowCount] = useState(6);
  const [colCount, setColCount] = useState(3);
  // Row labels keyed by row index.
  const [rowLabels, setRowLabels] = useState<string[]>([]);
  // Column labels keyed by column index.
  const [colLabels, setColLabels] = useState<string[]>([]);
  // Cell contents keyed by `row:col`.
  const [cells, setCells] = useState<Record<string, string>>({});
  // Cells that were saved recently, shown with a check badge.
  const [saved, setSaved] = useState<Set<string>>(new Set());

  // Initialise labels and cells from stored notes on first render.
  const [initialised, setInitialised] = useState(false);

  const notesText = habit.notes ?? "";
  const lines = notesText.split("\n");

  const initialRowLabels: string[] = [];
  const initialColLabels: string[] = [];
  const initialCells: Record<string, string> = {};

  for (let r = 0; r < rowCount; r += 1) {
    initialRowLabels[r] = `Row ${r + 1}`;
  }
  for (let c = 0; c < colCount; c += 1) {
    initialColLabels[c] = `Col ${c + 1}`;
  }
  lines.forEach((line, index) => {
    const row = Math.floor(index / colCount);
    const col = index % colCount;
    if (row < rowCount) {
      initialCells[`${row}:${col}`] = line;
    }
  });

  if (!initialised) {
    setRowLabels(initialRowLabels);
    setColLabels(initialColLabels);
    setCells(initialCells);
    setInitialised(true);
  }

  function cellKey(row: number, col: number): string {
    return `${row}:${col}`;
  }

  function cellValue(row: number, col: number): string {
    return cells[cellKey(row, col)] ?? "";
  }

  function saveCell(
    row: number,
    col: number,
    value: string,
    kind: "cell" | "rowLabel" | "colLabel",
  ): void {
    const key = kind === "cell" ? cellKey(row, col) : `${kind}:${row}:${col}`;
    setCells((prev) => {
      const next = { ...prev };
      if (value.trim() === "") {
        delete next[key];
      } else {
        next[key] = value;
      }
      return next;
    });

    persistNotes();
    setSaved((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    setTimeout(() => {
      setSaved((currentSet) => {
        const next = new Set(currentSet);
        next.delete(key);
        return next;
      });
    }, 1200);
  }

  function persistNotes(): void {
    const ordered: string[] = [];
    const used = new Set<string>();

    // Flatten row-major order for existing content.
    for (let r = 0; r < rowCount; r += 1) {
      for (let c = 0; c < colCount; c += 1) {
        const key = cellKey(r, c);
        const value = cells[key];
        if (value && value.trim().length > 0) {
          ordered.push(value);
          used.add(key);
        }
      }
    }

    // Include any drafted cells beyond the current grid.
    for (const [key, value] of Object.entries(cells)) {
      if (!used.has(key) && value && value.trim().length > 0) {
        ordered.push(value);
      }
    }

    editHabit(habit.id, { ...habit, notes: ordered.join("\n") || null });
  }

  function addRow(): void {
    setRowCount((prev) => prev + 1);
    setRowLabels((prev) => [...prev, `Row ${prev.length + 1}`]);
    setSaved((prev) => {
      const next = new Set(prev);
      next.clear();
      return next;
    });
  }

  function addColumn(): void {
    setColCount((prev) => prev + 1);
    setColLabels((prev) => [...prev, `Col ${prev.length + 1}`]);
    setSaved((prev) => {
      const next = new Set(prev);
      next.clear();
      return next;
    });
  }

  return (
    <section
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
        <div>
          <h2
            className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 text-center sm:text-left"
          >
            {habit.name}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center sm:text-left">
            Every cell, row name, and column name is editable — type and leave
            the cell to save.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={addRow}
            variant="outline"
            size="sm"
            aria-label="Add row"
          >
            <Plus className="h-3 w-3 mr-1.5" />
            Row
          </Button>
          <Button
            onClick={addColumn}
            variant="outline"
            size="sm"
            aria-label="Add column"
          >
            <Plus className="h-3 w-3 mr-1.5" />
            Column
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto border border-zinc-200 rounded-lg dark:border-zinc-800">
        <table className="w-full text-sm text-zinc-900 dark:text-zinc-100">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 sticky top-0 z-10">
              <th className="py-3 text-left font-medium text-zinc-600 dark:text-zinc-400 w-[1/5]">
                {/* Top-left corner cell: editable habit-name chip */}
                <div
                  contentEditable
                  suppressContentEditableWarning
                  dangerouslySetInnerHTML={{
                    __html: habit.name.replace(/\n/g, "<br>"),
                  }}
                  onBlur={(event) => {
                    const name = event.target.innerHTML
                      .replace(/<br>/g, "\n")
                      .replace(/<br\/>/g, "\n")
                      .replace(/<\/div>/g, "\n")
                      .trim();
                    editHabit(habit.id, { ...habit, name: name || habit.name });
                  }}
                  className={cn(
                    "block min-w-0 rounded-lg border px-2.5 py-1.5 text-base font-semibold focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring outline-none border-transparent",
                  )}
                  aria-label={`Habit name for ${habit.name}`}
                  spellCheck="false"
                />
              </th>
              {[...Array(colCount)].map((_, colIndex) => (
                <th key={colIndex} scope="col" className="py-3">
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    dangerouslySetInnerHTML={{
                    __html: (colLabels[colIndex] ?? `Col ${colIndex + 1}`).replace(
                      /\n/g,
                      "<br>",
                    ),
                  }}
                    onBlur={(event) => {
                      const value = event.target.innerHTML
                        .replace(/<br>/g, "\n")
                        .replace(/<br\/>/g, "\n")
                        .replace(/<\/div>/g, "\n")
                        .trim();
                      saveCell(colIndex, -1, value, "colLabel");
                    }}
                    className={cn(
                      "block min-w-0 rounded-lg border px-2.5 py-1.5 text-sm font-medium focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring outline-none border-transparent",
                      saved.has(`colLabel:-1:${colIndex}`)
                        ? "border-emerald-500 ring-1 ring-emerald-500"
                        : "",
                    )}
                    aria-label={`Column ${colIndex + 1} name`}
                    spellCheck="false"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(rowCount)].map((_, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-b border-zinc-100 dark:border-zinc-800/50 last:border-0"
              >
                <th scope="row" className="py-4">
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    dangerouslySetInnerHTML={{
                    __html: (rowLabels[rowIndex] ?? `Row ${rowIndex + 1}`).replace(
                      /\n/g,
                      "<br>",
                    ),
                  }}
                    onBlur={(event) => {
                      const value = event.target.innerHTML
                        .replace(/<br>/g, "\n")
                        .replace(/<br\/>/g, "\n")
                        .replace(/<\/div>/g, "\n")
                        .trim();
                      saveCell(rowIndex, -1, value, "rowLabel");
                    }}
                    className={cn(
                      "block min-w-0 rounded-lg border px-2.5 py-1.5 text-sm font-medium focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring outline-none border-transparent",
                      saved.has(`rowLabel:-1:${rowIndex}`)
                        ? "border-emerald-500 ring-1 ring-emerald-500"
                        : "",
                    )}
                    aria-label={`Row ${rowIndex + 1} name`}
                    spellCheck="false"
                  />
                </th>
                {[...Array(colCount)].map((_, colIndex) => {
                  const key = cellKey(rowIndex, colIndex);
                  return (
                    <td key={colIndex} className="py-4">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        dangerouslySetInnerHTML={{
                          __html: cellValue(rowIndex, colIndex).replace(
                            /\n/g,
                            "<br>",
                          ),
                        }}
                        onBlur={(event) => {
                          const value = event.target.innerHTML
                            .replace(/<br>/g, "\n")
                            .replace(/<br\/>/g, "\n")
                            .replace(/<\/div>/g, "\n")
                            .trim();
                          saveCell(rowIndex, colIndex, value, "cell");
                        }}
                        className={cn(
                          "min-w-0 rounded-lg border px-2.5 py-1.5 text-base focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring outline-none",
                          saved.has(key)
                            ? "border-emerald-500 ring-1 ring-emerald-500"
                            : "border-transparent",
                        )}
                        aria-label={`Cell row ${rowIndex + 1} column ${colIndex + 1} for ${habit.name}`}
                        spellCheck="false"
                      />
                      {saved.has(key) && (
                        <AnimatePresence>
                          <motion.span
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5"
                          >
                            <Save className="h-3 w-3 mr-1" /> saved
                          </motion.span>
                        </AnimatePresence>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
