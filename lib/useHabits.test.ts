import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY } from "@/lib/storage";
import type { Habit } from "@/lib/types";

const HABIT: Habit = {
  id: "habit-a",
  name: "Read",
  description: null,
  category: "General",
  color: "sky",
  createdAt: "2026-01-01",
  completions: [],
  schedule: null,
  notes: null,
};

function writeStore(habits: unknown[]): string {
  const raw = JSON.stringify({ version: 1, habits });
  window.localStorage.setItem(STORAGE_KEY, raw);
  return raw;
}

function dispatchStorage(newValue: string | null): void {
  window.dispatchEvent(
    new StorageEvent("storage", { key: STORAGE_KEY, newValue }),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  // The store keeps its snapshot and `loaded` flag at module scope.
  vi.resetModules();
});

describe("useHabits cross-tab rehydrate", () => {
  it("picks up a habit written by another tab", async () => {
    const { useHabits } = await import("@/lib/useHabits");
    const { result } = renderHook(() => useHabits());
    expect(result.current.habits).toEqual([]);

    act(() => {
      dispatchStorage(writeStore([HABIT]));
    });

    expect(result.current.habits.map((habit) => habit.id)).toEqual([
      "habit-a",
    ]);
    // Rehydrating must not write back and echo the event.
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) as string)).toEqual(
      { version: 1, habits: [HABIT] },
    );
  });

  it("clears when another tab removes the store", async () => {
    writeStore([HABIT]);
    const { useHabits } = await import("@/lib/useHabits");
    const { result } = renderHook(() => useHabits());
    expect(result.current.habits).toHaveLength(1);

    act(() => {
      window.localStorage.removeItem(STORAGE_KEY);
      dispatchStorage(null);
    });

    expect(result.current.habits).toEqual([]);
  });
});

describe("useHabits listener lifecycle", () => {
  it("attaches one storage listener for all subscribers and removes it last", async () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { useHabits } = await import("@/lib/useHabits");
    const first = renderHook(() => useHabits());
    const second = renderHook(() => useHabits());

    const storageAdds = addSpy.mock.calls.filter(
      ([type]) => type === "storage",
    );
    expect(storageAdds).toHaveLength(1);

    first.unmount();
    const storageRemovalsAfterFirst = removeSpy.mock.calls.filter(
      ([type]) => type === "storage",
    );
    expect(storageRemovalsAfterFirst).toHaveLength(0);

    second.unmount();
    const storageRemovalsAfterLast = removeSpy.mock.calls.filter(
      ([type]) => type === "storage",
    );
    expect(storageRemovalsAfterLast).toHaveLength(1);

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

describe("useHabits replaceHabits", () => {
  it("commits the imported habits in one write", async () => {
    const imported = {
      ...HABIT,
      id: "habit-imported",
      category: "Health",
    };
    const { useHabits } = await import("@/lib/useHabits");
    const { result } = renderHook(() => useHabits());
    expect(result.current.habits).toEqual([]);

    act(() => {
      result.current.replaceHabits([imported]);
    });

    expect(result.current.habits).toEqual([imported]);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) as string)).toEqual(
      { version: 3, habits: [imported] },
    );
  });
});
