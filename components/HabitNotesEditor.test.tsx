import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HabitNotesEditor from "@/components/HabitNotesEditor";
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
  notes: "Existing note",
};

function renderEditor(notes: string | null = habit.notes) {
  let saved: string | null = null;
  const { container } = render(
    <HabitNotesEditor
      habit={{ ...habit, notes }}
      onSave={(value) => {
        saved = value;
      }}
    />,
  );
  return { container, getSaved: () => saved };
}

describe("HabitNotesEditor", () => {
  it("renders existing notes in the editor", () => {
    renderEditor("Hello world");
    const editor = screen.getByLabelText("Notes");
    expect(editor.textContent).toContain("Hello world");
  });

  it("renders an empty editor when notes are null", () => {
    renderEditor(null);
    const editor = screen.getByLabelText("Notes");
    expect(editor.textContent).toBe("");
  });

  it("has a bold button that is clickable", () => {
    renderEditor("Hello world");
    const boldButton = screen.getByRole("button", { name: /Bold/i });
    expect(boldButton).toBeInTheDocument();
    expect(() => fireEvent.click(boldButton)).not.toThrow();
  });

  it("saves notes on blur", () => {
    const { container, getSaved } = renderEditor();
    const editor = container.querySelector('div[aria-label="Notes"]')!;
    fireEvent.blur(editor);
    expect(getSaved()).toBe("Existing note");
  });

  it("saves null when editor is empty on blur", () => {
    const { container, getSaved } = renderEditor("");
    const editor = container.querySelector('div[aria-label="Notes"]')!;
    fireEvent.blur(editor);
    expect(getSaved()).toBeNull();
  });
});
