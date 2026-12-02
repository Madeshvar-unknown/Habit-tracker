"use client";

import { useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { categoriesOf, isDone, type HabitFilter } from "@/lib/habits";
import type { Habit } from "@/lib/types";
import { cn } from "cn";

type HabitFilterBarProps = {
  habits: readonly Habit[];
  today: string;
  filter: HabitFilter;
  onFilterChange: (filter: HabitFilter) => void;
};

type FilterChipProps = {
  label: string;
  count: number;
  pressed: boolean;
  onClick: () => void;
};

/**
 * A single, compact chip row: status first, then a category group when there
 * is more than one category to choose from. The row scrolls horizontally on
 * narrow screens instead of wrapping into stacked full-width bars.
 */
function FilterChip({ label, count, pressed, onClick }: FilterChipProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      variant={pressed ? "secondary" : "ghost"}
      size="sm"
      className={cn(
        "h-7 shrink-0 gap-1 rounded-full px-3 text-xs font-medium active:scale-[0.97]",
        !pressed && "text-muted-foreground",
      )}
    >
      {label}
      <Badge
        variant={pressed ? "default" : "outline"}
        className="h-4 min-w-4 rounded-full px-1 text-[10px] tabular-nums"
      >
        {count}
      </Badge>
    </Button>
  );
}

export function HabitFilterBar({
  habits,
  today,
  filter,
  onFilterChange,
}: HabitFilterBarProps) {
  const categories = categoriesOf(habits);
  // "All" alone carries no information, so the category group is hidden
  // until there are at least two named categories to filter between.
  const showCategories = categories.length > 1;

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

  return (
    <div
      role="group"
      aria-label="Habit filters"
      className="no-scrollbar mb-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1"
    >
      <div
        role="group"
        aria-label="Filter by status"
        className="flex flex-nowrap items-center gap-1.5"
      >
        <FilterChip
          label="All"
          count={countForStatus("all")}
          pressed={filter.status === "all"}
          onClick={() => setStatus("all")}
        />
        <FilterChip
          label="Done"
          count={countForStatus("done")}
          pressed={filter.status === "done"}
          onClick={() => setStatus("done")}
        />
        <FilterChip
          label="Pending"
          count={countForStatus("not-done")}
          pressed={filter.status === "not-done"}
          onClick={() => setStatus("not-done")}
        />
      </div>

      {showCategories && (
        <>
          <Separator orientation="vertical" className="mx-0.5 h-5" />
          <div
            role="group"
            aria-label="Filter by category"
            className="flex flex-nowrap items-center gap-1.5"
          >
            <FilterChip
              label="Any"
              count={countForCategory("all")}
              pressed={filter.category === "all"}
              onClick={() => setCategory("all")}
            />
            {categories.map((category) => (
              <FilterChip
                key={category}
                label={category}
                count={countForCategory(category)}
                pressed={filter.category === category}
                onClick={() => setCategory(category)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
