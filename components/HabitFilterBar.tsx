"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { categoriesOf, isDone, type HabitFilter } from "@/lib/habits";
import type { Habit } from "@/lib/types";

type HabitFilterBarProps = {
  habits: readonly Habit[];
  today: string;
  filter: HabitFilter;
  onFilterChange: (filter: HabitFilter) => void;
};

/**
 * Category and status filter pills built on shadcn Button.
 * Kept as native `<button role="button">` elements (shadcn Button forwards to a
 * button) so Tab/Enter/Space work without custom key handling and existing
 * role-based tests keep passing. Pressed pills use the default (primary)
 * variant; unpressed pills use outline.
 */
export function HabitFilterBar({
  habits,
  today,
  filter,
  onFilterChange,
}: HabitFilterBarProps) {
  const categories = categoriesOf(habits);

  const setCategory = useCallback(
    (category: string) => {
      onFilterChange({ ...filter, category });
    },
    [filter, onFilterChange],
  );

  const setStatus = useCallback(
    (status: HabitFilter["status"]) => {
      onFilterChange({ ...filter, status });
    },
    [filter, onFilterChange],
  );

  const countMatching = (
    base: readonly Habit[],
    status: HabitFilter["status"],
  ): number => {
    if (status === "done") {
      return base.filter((h) => isDone(h, today)).length;
    }
    if (status === "not-done") {
      return base.filter((h) => !isDone(h, today)).length;
    }
    return base.length;
  };

  const countForCategory = (category: string): number => {
    const base =
      category === "all"
        ? habits
        : habits.filter((h) => h.category === category);
    return countMatching(base, filter.status);
  };

  const countForStatus = (status: HabitFilter["status"]): number => {
    const base =
      filter.category === "all"
        ? habits
        : habits.filter((h) => h.category === filter.category);
    return countMatching(base, status);
  };

  const pill = (pressed: boolean) =>
    pressed
      ? "default"
      : ("outline" as const);

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        <Button
          onClick={() => setCategory("all")}
          aria-pressed={filter.category === "all"}
          variant={pill(filter.category === "all")}
          size="sm"
          className="w-full sm:w-auto"
        >
          All <span className="text-muted-foreground ml-1">({countForCategory("all")})</span>
        </Button>
        {categories.map((category) => (
          <Button
            key={category}
            onClick={() => setCategory(category)}
            aria-pressed={filter.category === category}
            variant={pill(filter.category === category)}
            size="sm"
            className="w-full sm:w-auto"
          >
            {category}
            <span className="text-muted-foreground ml-1">({countForCategory(category)})</span>
          </Button>
        ))}
      </div>

      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Button
          onClick={() => setStatus("all")}
          aria-pressed={filter.status === "all"}
          variant={pill(filter.status === "all")}
          size="sm"
          className="w-full sm:w-auto"
        >
          All <span className="text-muted-foreground ml-1">({countForStatus("all")})</span>
        </Button>
        <Button
          onClick={() => setStatus("done")}
          aria-pressed={filter.status === "done"}
          variant={pill(filter.status === "done")}
          size="sm"
          className="w-full sm:w-auto"
        >
          Done today <span className="text-muted-foreground ml-1">({countForStatus("done")})</span>
        </Button>
        <Button
          onClick={() => setStatus("not-done")}
          aria-pressed={filter.status === "not-done"}
          variant={pill(filter.status === "not-done")}
          size="sm"
          className="w-full sm:w-auto"
        >
          Not done today <span className="text-muted-foreground ml-1">({countForStatus("not-done")})</span>
        </Button>
      </div>
    </div>
  );
}
