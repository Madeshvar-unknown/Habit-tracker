"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
 *
 * The chips are tabs on a printed form: square corners, a hairline border, and
 * the chosen one is inked in.
 */
function FilterChip({ label, count, pressed, onClick }: FilterChipProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      variant="ghost"
      size="sm"
      className={cn(
        "press shrink-0 gap-1.5 rounded-[3px] border px-2.5 font-mono text-[11px] tracking-[0.08em] uppercase",
        pressed
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-transparent text-muted-foreground hover:border-foreground/45 hover:bg-transparent hover:text-foreground",
      )}
    >
      {label}
      <span
        className={cn(
          "font-mono text-[11px] tabular-nums",
          pressed ? "text-background/70" : "text-muted-foreground/70",
        )}
      >
        {count}
      </span>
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

  // The chip row scrolls on a narrow screen. The cut-off chip used to look
  // like a broken layout, so the edges fade to invite the scroll.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const update = () => {
      setEdges({
        left: element.scrollLeft > 4,
        right:
          element.scrollWidth - element.clientWidth - element.scrollLeft > 4,
      });
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    if (typeof ResizeObserver === "undefined") {
      return () => element.removeEventListener("scroll", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [habits, filter]);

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
    <div className="relative mb-6">
      <div
        ref={scrollRef}
        role="group"
        aria-label="Habit filters"
        className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto"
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
            <Separator orientation="vertical" className="mx-1 h-5 bg-border" />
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

      {edges.left && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-7 bg-linear-to-r from-background from-20% via-background/70 to-transparent"
        />
      )}
      {edges.right && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-7 bg-linear-to-l from-background from-20% via-background/70 to-transparent"
        />
      )}
    </div>
  );
}
