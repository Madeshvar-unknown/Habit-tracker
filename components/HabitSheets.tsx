"use client";

import { useEffect, useRef, useState } from "react";
import { useHabits } from "@/lib/useHabits";
import { sanitizeHtml } from "@/lib/storage";
import { useSettings } from "@/lib/settings";
import type { Habit } from "@/lib/types";
import { Plus, Save } from "lucide-react";
import { cn } from "cn";
import { AnimatePresence, m } from "motion/react";
import {
  spring,
  transition as motionTransition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { Button } from "@/components/ui/button";

const INITIAL_ROWS = 6;
const INITIAL_COLS = 3;

type GridItem = { id: string; label: string };
type Grid = {
  rows: GridItem[];
  cols: GridItem[];
  /** Cell contents keyed by `${rowId}:${colId}`. */
  cells: Record<string, string>;
};

function cellKey(rowId: string, colId: string): string {
  return `${rowId}:${colId}`;
}

/** Ids only key the grid internally, so a module counter is enough. */
let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

/** Builds the starting grid from the habit's newline-separated notes. */
function notesToGrid(notes: string, makeId: (prefix: string) => string): Grid {
  const rows = Array.from({ length: INITIAL_ROWS }, (_, index) => ({
    id: makeId("row"),
    label: `Row ${index + 1}`,
  }));
  const cols = Array.from({ length: INITIAL_COLS }, (_, index) => ({
    id: makeId("col"),
    label: `Col ${index + 1}`,
  }));
  const cells: Record<string, string> = {};

  notes.split("\n").forEach((line, index) => {
    const row = rows[Math.floor(index / INITIAL_COLS)];
    const col = cols[index % INITIAL_COLS];
    if (row && col && line.trim().length > 0) {
      cells[cellKey(row.id, col.id)] = line;
    }
  });

  return { rows, cols, cells };
}

/** Flattens the visible grid back into the habit's notes string. */
function gridToNotes(grid: Grid): string {
  const values: string[] = [];
  for (const row of grid.rows) {
    for (const col of grid.cols) {
      const value = grid.cells[cellKey(row.id, col.id)];
      if (value && value.trim().length > 0) values.push(value);
    }
  }
  return values.join("\n");
}

/** Picks the next free "Row n" / "Col n" label. */
function nextLabel(prefix: "Row" | "Col", items: readonly GridItem[]): string {
  const pattern = new RegExp(`^${prefix} (\\d+)$`);
  const highest = items.reduce((max, item) => {
    const match = item.label.match(pattern);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix} ${highest + 1}`;
}

/** The entities a contentEditable needs so it shows text instead of markup. */
const HTML_ESCAPES: Record<string, string> = {
  "&": "&#38;",
  "<": "&#60;",
  ">": "&#62;",
  '"': "&#34;",
  "'": "'",
};

/** Escapes text so a contentEditable shows it as plain text, never as markup. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Turns the markup of a contentEditable back into the plain text it shows. */
function decodeHtml(html: string): string {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = html;
  return textarea.value;
}

/** Reads the text out of an editable cell, keeping line breaks. */
function readEditable(html: string): string {
  const withBreaks = html
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/div>/g, "\n");
  return decodeHtml(withBreaks).trim();
}

/**
 * Google Sheets–like editable table for a single habit's notes.
 *
 * - The habit name is centered at the top of the box.
 * - Row names and column names are editable.
 * - Every cell is editable and saves on blur.
 * - Clearing a row or column name removes it (unless turned off in Settings).
 * - The user can extend rows and columns with the "+ Row" / "+ Column"
 *   buttons.
 * - Each habit gets its own table — notes are never shared across habits.
 */
export default function HabitSheets({ habit }: { habit: Habit }) {
  const { editHabit } = useHabits();
  const { settings } = useSettings();

  const enterTransition = useTempoTransition(spring.entrance);
  const fadeTransition = useTempoTransition(motionTransition.fade);

  // Stable ids let rows and columns animate in and out without shifting the
  // contents of the cells that remain.
  const [grid, setGrid] = useState<Grid>(() =>
    notesToGrid(sanitizeHtml(habit.notes ?? ""), makeId),
  );
  // Cells whose edit was saved in the last moment, shown with a check.
  const [saved, setSaved] = useState<Set<string>>(new Set());

  // Persist notes after every change. The first render keeps the stored notes
  // exactly as they are, so opening the table never rewrites them.
  const lastSaved = useRef<string | null>(null);
  useEffect(() => {
    const notes = gridToNotes(grid);
    if (lastSaved.current === null) {
      lastSaved.current = notes;
      return;
    }
    if (notes === lastSaved.current) return;
    lastSaved.current = notes;
    editHabit(habit.id, { ...habit, notes: notes || null });
  }, [grid, editHabit, habit]);

  function markSaved(key: string): void {
    setSaved((prev) => new Set(prev).add(key));
    setTimeout(() => {
      setSaved((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }, 1200);
  }

  function saveCell(rowId: string, colId: string, value: string): void {
    const key = cellKey(rowId, colId);
    setGrid((prev) => {
      const cells = { ...prev.cells };
      if (value.trim() === "") {
        delete cells[key];
      } else {
        cells[key] = value;
      }
      return { ...prev, cells };
    });
    markSaved(key);
  }

  function saveLabel(
    kind: "row" | "col",
    id: string,
    value: string,
    target: HTMLElement,
  ): void {
    const items = kind === "row" ? grid.rows : grid.cols;
    const item = items.find((entry) => entry.id === id);
    if (!item) return;

    if (value.trim() === "") {
      // Clearing the name removes the item when the setting allows it. The
      // last row and column always stay so the table remains usable.
      if (settings.removeEmptyGridLabels && items.length > 1) {
        removeItem(kind, id);
        return;
      }
      target.textContent = item.label;
      return;
    }

    setGrid((prev) => ({
      ...prev,
      [kind === "row" ? "rows" : "cols"]: (kind === "row"
        ? prev.rows
        : prev.cols
      ).map((entry) => (entry.id === id ? { ...entry, label: value } : entry)),
    }));
    markSaved(`${kind}Label:${id}`);
  }

  function removeItem(kind: "row" | "col", id: string): void {
    setGrid((prev) => {
      const items = kind === "row" ? prev.rows : prev.cols;
      if (items.length <= 1) return prev;

      // Drop only the cells that belong to the removed row or column; the
      // ids in the keys mean nothing else has to be re-indexed.
      const cells = Object.fromEntries(
        Object.entries(prev.cells).filter(([key]) => {
          const [rowId, colId] = key.split(":");
          return kind === "row" ? rowId !== id : colId !== id;
        }),
      );

      return kind === "row"
        ? { ...prev, rows: prev.rows.filter((row) => row.id !== id), cells }
        : { ...prev, cols: prev.cols.filter((col) => col.id !== id), cells };
    });
  }

  function addRow(): void {
    const id = makeId("row");
    setGrid((prev) => ({
      ...prev,
      rows: [...prev.rows, { id, label: nextLabel("Row", prev.rows) }],
    }));
  }

  function addColumn(): void {
    const id = makeId("col");
    setGrid((prev) => ({
      ...prev,
      cols: [...prev.cols, { id, label: nextLabel("Col", prev.cols) }],
    }));
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-center text-lg font-semibold text-foreground sm:text-left">
            {habit.name}
          </h2>
          <p className="text-center text-xs text-muted-foreground sm:text-left">
            Every cell, row name, and column name is editable — type and leave
            the cell to save.{" "}
            {settings.removeEmptyGridLabels
              ? "Clear a row or column name to remove it."
              : "An empty name keeps the row or column."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={addRow}
            variant="outline"
            size="sm"
            aria-label="Add row"
          >
            <Plus data-icon="inline-start" />
            Row
          </Button>
          <Button
            onClick={addColumn}
            variant="outline"
            size="sm"
            aria-label="Add column"
          >
            <Plus data-icon="inline-start" />
            Column
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm text-foreground">
          <thead>
            <tr className="sticky top-0 z-10 border-b border-border bg-muted/50">
              <th className="w-1/5 py-3 text-left font-medium text-muted-foreground">
                {/* Top-left corner cell: editable habit-name chip */}
                <div
                  contentEditable
                  suppressContentEditableWarning
                  dangerouslySetInnerHTML={{
                    __html: escapeHtml(habit.name).replace(/\n/g, "<br>"),
                  }}
                  onBlur={(event) => {
                    const name = readEditable(event.target.innerHTML);
                    editHabit(habit.id, { ...habit, name: name || habit.name });
                  }}
                  className="block min-w-0 rounded-lg border border-transparent px-2.5 py-1.5 text-base font-semibold outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={`Habit name for ${habit.name}`}
                  spellCheck="false"
                />
              </th>
              <AnimatePresence initial={false}>
                {grid.cols.map((col, colIndex) => (
                  <m.th
                    key={col.id}
                    scope="col"
                    className="py-3"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={enterTransition}
                  >
                    <div
                      contentEditable
                      suppressContentEditableWarning
                      dangerouslySetInnerHTML={{
                        __html: escapeHtml(col.label).replace(/\n/g, "<br>"),
                      }}
                      onBlur={(event) => {
                        saveLabel(
                          "col",
                          col.id,
                          readEditable(event.target.innerHTML),
                          event.target,
                        );
                      }}
                      className={cn(
                        "block min-w-0 rounded-lg border px-2.5 py-1.5 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring",
                        saved.has(`colLabel:${col.id}`)
                          ? "border-emerald-500 ring-1 ring-emerald-500"
                          : "border-transparent",
                      )}
                      aria-label={`Column ${colIndex + 1} name`}
                      spellCheck="false"
                    />
                  </m.th>
                ))}
              </AnimatePresence>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {grid.rows.map((row, rowIndex) => (
                <m.tr
                  key={row.id}
                  className="border-b border-border/60 last:border-0"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={enterTransition}
                >
                  <th scope="row" className="py-4">
                    <div
                      contentEditable
                      suppressContentEditableWarning
                      dangerouslySetInnerHTML={{
                        __html: escapeHtml(row.label).replace(/\n/g, "<br>"),
                      }}
                      onBlur={(event) => {
                        saveLabel(
                          "row",
                          row.id,
                          readEditable(event.target.innerHTML),
                          event.target,
                        );
                      }}
                      className={cn(
                        "block min-w-0 rounded-lg border px-2.5 py-1.5 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring",
                        saved.has(`rowLabel:${row.id}`)
                          ? "border-emerald-500 ring-1 ring-emerald-500"
                          : "border-transparent",
                      )}
                      aria-label={`Row ${rowIndex + 1} name`}
                      spellCheck="false"
                    />
                  </th>
                  <AnimatePresence initial={false}>
                    {grid.cols.map((col, colIndex) => {
                      const key = cellKey(row.id, col.id);
                      return (
                        <m.td
                          key={col.id}
                          className="py-4"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={fadeTransition}
                        >
                          <div
                            contentEditable
                            suppressContentEditableWarning
                            dangerouslySetInnerHTML={{
                              __html: escapeHtml(grid.cells[key] ?? "").replace(
                                /\n/g,
                                "<br>",
                              ),
                            }}
                            onBlur={(event) => {
                              saveCell(
                                row.id,
                                col.id,
                                readEditable(event.target.innerHTML),
                              );
                            }}
                            className={cn(
                              "min-w-0 rounded-lg border px-2.5 py-1.5 text-base outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring",
                              saved.has(key)
                                ? "border-emerald-500 ring-1 ring-emerald-500"
                                : "border-transparent",
                            )}
                            aria-label={`Cell row ${rowIndex + 1} column ${colIndex + 1} for ${habit.name}`}
                            spellCheck="false"
                          />
                          <AnimatePresence>
                            {saved.has(key) && (
                              <m.span
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="mt-0.5 flex items-center text-[10px] text-emerald-600 dark:text-emerald-400"
                              >
                                <Save className="mr-1 size-3" /> saved
                              </m.span>
                            )}
                          </AnimatePresence>
                        </m.td>
                      );
                    })}
                  </AnimatePresence>
                </m.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </section>
  );
}
