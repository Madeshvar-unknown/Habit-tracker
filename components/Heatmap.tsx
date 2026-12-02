"use client";

import { cn } from "cn";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { addDays, formatLongDate, formatWeekdayInitial } from "@/lib/dates";
import {
  heatmapCellStatus,
  heatmapCellStatusText,
  isDone,
  type HeatmapCellStatus,
} from "@/lib/habits";
import { COLOR_CLASSES, type HabitColor } from "@/lib/colors";
import type { Habit } from "@/lib/types";

type HeatmapCellProps = {
  date: string;
  color?: HabitColor;
  status: HeatmapCellStatus;
  active: boolean;
  tooltipId: string | undefined;
  index: number;
  onEnter: () => void;
  onLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onClick: () => void;
  tabIndex: number;
};

function getHabitClassName(color?: HabitColor): string {
  return color ? COLOR_CLASSES[color].fill : "bg-zinc-100 dark:bg-zinc-800";
}

function HeatmapCell({
  date,
  color,
  status,
  active,
  tooltipId,
  index,
  onEnter,
  onLeave,
  onFocus,
  onBlur,
  onClick,
  tabIndex,
}: HeatmapCellProps) {
  const ariaLabel = heatmapCellStatusText(status, date);
  const isBefore = status === "before";

  return (
    <button
      key={date}
      type="button"
      role="gridcell"
      aria-label={ariaLabel}
      aria-describedby={active ? tooltipId : undefined}
      tabIndex={tabIndex}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      onClick={onClick}
      className={cn(
        // `aspect-square` gives the cell an intrinsic height. `h-full` cannot:
        // the grid rows are auto-sized, so a percentage height resolves against
        // an indefinite area and the row collapses to the cell's borders.
        "aspect-square w-full rounded-sm transition-all duration-200 motion-reduce:transition-none border border-transparent transform hover:scale-[1.08] active:scale-95",
        isBefore
          ? "bg-zinc-200/50 dark:bg-zinc-800/50 border-zinc-300/50"
          : status === "today-done"
            ? cn(
                "ring-2 ring-zinc-900 dark:ring-white shadow-sm",
                getHabitClassName(color),
              )
            : status === "today-pending"
              ? cn(
                  "border-2 border-zinc-300 dark:border-zinc-600 hover:border-zinc-400 dark:hover:border-zinc-500",
                  "bg-zinc-100 dark:bg-zinc-800",
                )
              : status === "done"
                ? cn(getHabitClassName(color), "hover:opacity-90")
                : "bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700",
      )}
      disabled={false}
      data-cell-index={String(index)}
      data-status={status}
    />
  );
}

export default function Heatmap({
  habit,
  today,
}: {
  habit: Habit;
  today: string;
}) {
  const id = useId();
  const tooltipId = id + "-tooltip";
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [tooltipBelow, setTooltipBelow] = useState(false);

  const windowStart = addDays(today, -29);
  const days = useMemo(() => {
    const result: string[] = [];
    for (let i = 0; i <= 29; i++) {
      result.push(addDays(windowStart, i));
    }
    return result;
  }, [windowStart]);

  const todayIndex = days.indexOf(today);

  // Roving tabindex: exactly one tab stop per heatmap, defaulting to today's cell
  const getTabIndex = (index: number): number =>
    index === (todayIndex >= 0 ? todayIndex : 0) ? 0 : -1;

  const showTooltipAt = useCallback(
    (date: string, element: HTMLElement) => {
      setActiveDate(date);
      const rect = element.getBoundingClientRect();
      const gridRect = gridRef.current?.getBoundingClientRect();
      if (!gridRect) return;
      // Clamp horizontally to the grid
      let x = rect.left + rect.width / 2 - gridRect.left;
      x = Math.max(8, Math.min(x, gridRect.width - 8));
      // Flip below when there is not enough viewport space above the cell
      const tooltipHeight = 28;
      const gap = 8;
      const fitsAbove = rect.top - gridRect.top > tooltipHeight + gap;
      if (fitsAbove) {
        setTooltipPos({ x, y: rect.top - gridRect.top - gap });
        setTooltipBelow(false);
      } else {
        setTooltipPos({ x, y: rect.bottom - gridRect.top + gap });
        setTooltipBelow(true);
      }
    },
    [],
  );

  const hideTooltip = useCallback(() => {
    setActiveDate(null);
    setTooltipPos(null);
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent, index: number) => {
      let next = index;
      switch (event.key) {
        case "ArrowLeft":
          next = Math.max(0, index - 1);
          break;
        case "ArrowRight":
          next = Math.min(29, index + 1);
          break;
        case "ArrowUp":
          next = Math.max(0, index - 7);
          break;
        case "ArrowDown":
          next = Math.min(29, index + 7);
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = 29;
          break;
        case "Escape":
          hideTooltip();
          return;
        default:
          return;
      }
      event.preventDefault();
      const cell = gridRef.current?.querySelector(
        `[data-cell-index="${next}"]`,
      ) as HTMLElement | null;
      if (cell) {
        cell.focus();
        const date = days[next];
        showTooltipAt(date, cell);
      }
    },
    [days, hideTooltip, showTooltipAt],
  );

  // Hide tooltip on Escape, scroll, or resize
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") hideTooltip();
    };
    const onScroll = () => hideTooltip();
    const onResize = () => hideTooltip();
    window.addEventListener("keydown", onEscape);
    window.addEventListener("scroll", onScroll);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onEscape);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [hideTooltip]);

  const active = activeDate !== null;
  const done = habit.completions.includes(activeDate ?? "");
  const status = activeDate
    ? heatmapCellStatus(activeDate, done, habit.createdAt, today)
    : null;

  const tooltipContent = active && activeDate && tooltipPos && status ? (
    <div
      id={tooltipId}
      role="tooltip"
      className="absolute z-50 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 motion-reduce:transition-none"
      style={{
        left: tooltipPos.x,
        top: tooltipPos.y,
        transform: `translateX(-50%) translateY(${tooltipBelow ? "0%" : "-100%"})`,
        opacity: 1,
      }}
    >
      <div className="flex items-center gap-1.5">
        {(() => {
          const isDoneState =
            status === "done" || status === "today-done";
          if (isDoneState) {
            return (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor:
                    COLOR_CLASSES[habit.color]?.color ?? "text-zinc-500",
                }}
              />
            );
          }
          return null;
        })()}
        <span>{formatLongDate(activeDate)}</span>
        <span className="text-zinc-500 dark:text-zinc-400">—</span>
        <span>
          {heatmapCellStatusText(status, activeDate).split(" — ").slice(1).join(" — ")}
        </span>
      </div>
    </div>
  ) : null;

  return (
    <div
      ref={gridRef}
      aria-labelledby={id + "-title"}
      className="relative space-y-2"
    >
      <h3 id={id + "-title"} className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
        30-day heatmap
      </h3>
      <div aria-hidden="true" className="w-full max-w-full grid grid-cols-7 gap-2">
        {[0, 1, 2, 3, 4, 5, 6].map((column) => (
          <div
            key={column}
            className="text-center text-xs text-zinc-500 dark:text-zinc-400"
          >
            {formatWeekdayInitial(addDays(windowStart, column))}
          </div>
        ))}
      </div>
      <div
        className="w-full max-w-full grid grid-cols-7 gap-2"
        onKeyDown={(event) => {
          const target = event.target as HTMLElement;
          const index = Number(target.dataset.cellIndex);
          if (!Number.isNaN(index)) {
            handleKeyDown(event as React.KeyboardEvent, index);
          }
        }}
      >
        {days.map((date, index) => {
          const done = isDone(habit, date);
          const status = heatmapCellStatus(
            date,
            done,
            habit.createdAt,
            today,
          );
          return (
            <HeatmapCell
              key={date}
              date={date}
              color={habit.color}
              status={status}
              active={active && activeDate === date}
              tooltipId={active ? tooltipId : undefined}
              index={index}
              onEnter={() => {
                const cell = gridRef.current?.querySelector(
                  `[data-cell-index="${index}"]`,
                ) as HTMLElement | null;
                if (cell) showTooltipAt(date, cell);
                else setActiveDate(date);
              }}
              onLeave={hideTooltip}
              onFocus={() => {
                const cell = gridRef.current?.querySelector(
                  `[data-cell-index="${index}"]`,
                ) as HTMLElement | null;
                if (cell) showTooltipAt(date, cell);
                else setActiveDate(date);
              }}
              onBlur={hideTooltip}
              onClick={() => {
                const cell = gridRef.current?.querySelector(
                  `[data-cell-index="${index}"]`,
                ) as HTMLElement | null;
                if (cell) showTooltipAt(date, cell);
                setActiveDate(date);
              }}
              tabIndex={getTabIndex(index)}
            />
          );
        })}
      </div>
      {tooltipContent}
    </div>
  );
}
