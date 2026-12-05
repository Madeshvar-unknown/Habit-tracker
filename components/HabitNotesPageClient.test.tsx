import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import HabitNotesPageClient from "@/components/HabitNotesPageClient";
import { STORAGE_KEY } from "@/lib/storage";
import { __resetForTests } from "@/lib/useHabits";

/**
 * The notes page draws its back controls as links through the Base UI Button.
 * Base UI warns when a button renders something other than a native <button>
 * while `nativeButton` is left on, so every link the page renders has to be
 * marked non-native. The warning is raised in an effect, so the page has to be
 * mounted before the captured output is read.
 */
describe("habit notes page", () => {
  let captured: string[] = [];
  let originalError: typeof console.error;

  beforeEach(() => {
    window.localStorage.clear();
    __resetForTests();
    captured = [];
    originalError = console.error;
    console.error = (...args: unknown[]) => {
      captured.push(args.map(String).join(" "));
    };
  });

  afterEach(() => {
    console.error = originalError;
  });

  it("renders its links without Base UI's native-button warning", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        habits: [
          {
            id: "h1",
            name: "Morning walk",
            description: null,
            category: "Health",
            color: "sky",
            createdAt: "2026-01-01",
            completions: [],
            schedule: null,
            notes: null,
          },
        ],
      }),
    );

    render(<HabitNotesPageClient habitId="h1" />);

    expect(
      await screen.findByRole("heading", { name: "Morning walk" }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(captured.filter((m) => m.includes("nativeButton"))).toEqual([]);
    });
  });
});
