"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { useTempoTransition } from "@animate-ui/react/utils/motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  createHandle,
} from "@/components/ui/tooltip";
import {
  buildYearCalendar,
  calendarCellSummary,
  calendarMonthMarks,
  type CalendarCell,
  type CalendarLevel,
} from "@/lib/calendar";
import { formatFullDate } from "@/lib/dates";
import type { Habit } from "@/lib/types";

/** Side of one day square, in pixels. */
const CELL = 12;
/** Space between day squares, in pixels. */
const GAP = 3;
/** Height reserved for the month labels above the grid. */
const MONTH_ROW = 16;

/** Weekday names, Sunday first, on the rows GitHub labels them. */
const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

const LEVEL_CLASSES: Record<CalendarLevel, string> = {
  0: "bg-[var(--calendar-empty)]",
  1: "bg-[var(--calendar-level-1)]",
  2: "bg-[var(--calendar-level-2)]",
  3: "bg-[var(--calendar-level-3)]",
  4: "bg-[var(--calendar-level-4)]",
};

type Props = {
  habits: readonly Habit[];
  today: string;
};

/**
 * A GitHub-style contribution calendar of the last year. Each square is one
 * day, coloured by the share of that day's habits that were completed.
 */
export default function YearCalendar({ habits, today }: Props) {
  const titleId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const calendar = useMemo(
    () => buildYearCalendar(habits, today),
    [habits, today],
  );
  const weekCount = calendar.weeks.length;

  const marks = useMemo(
    () => calendarMonthMarks(calendar.weeks),
    [calendar.weeks],
  );
  const markByWeek = useMemo(
    () => new Map(marks.map((mark) => [mark.week, mark])),
    [marks],
  );

  // One tooltip serves every square, so the grid does not need a root, a
  // portal and a popup per day.
  const tooltipHandle = useMemo(() => createHandle<CalendarCell>(), []);

  // The square that owns the grid's single tab stop. It starts on today and
  // follows the arrow keys from there.
  const [cursorDate, setCursorDate] = useState<string | null>(null);
  const indexByDate = useMemo(
    () => new Map(calendar.days.map((day, index) => [day.date, index])),
    [calendar.days],
  );

  // The grid is laid out row-major (one weekday per row), while `days` runs
  // oldest to newest. `toChronological` maps a grid index onto `days`.
  const toChronological = useCallback(
    (gridIndex: number) =>
      (gridIndex % weekCount) * 7 + Math.floor(gridIndex / weekCount),
    [weekCount],
  );

  const todayIndex = calendar.days.findIndex((day) => day.date === today);
  const activeChronological =
    (cursorDate !== null ? indexByDate.get(cursorDate) : undefined) ??
    (todayIndex >= 0 ? todayIndex : 0);
  const activeWeek = Math.floor(activeChronological / 7);
  const activeWeekday = activeChronological % 7;

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement;
      const index = Number(target.dataset.cellIndex);
      if (Number.isNaN(index)) return;

      const weekday = Math.floor(index / weekCount);
      const week = index % weekCount;
      let nextWeek = week;
      let nextWeekday = weekday;

      switch (event.key) {
        case "ArrowLeft":
          nextWeek = week - 1;
          break;
        case "ArrowRight":
          nextWeek = week + 1;
          break;
        case "ArrowUp":
          nextWeekday = weekday - 1;
          break;
        case "ArrowDown":
          nextWeekday = weekday + 1;
          break;
        case "Home":
          nextWeek = 0;
          break;
        case "End":
          nextWeek = weekCount - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      nextWeek = Math.max(0, Math.min(weekCount - 1, nextWeek));
      nextWeekday = Math.max(0, Math.min(6, nextWeekday));
      const nextIndex = nextWeekday * weekCount + nextWeek;
      const nextDay = calendar.days[toChronological(nextIndex)];
      if (nextDay) setCursorDate(nextDay.date);

      const nextCell = gridRef.current?.querySelector(
        `[data-cell-index="${nextIndex}"]`,
      ) as HTMLElement | null;
      nextCell?.focus();
    },
    [calendar.days, toChronological, weekCount],
  );

  return (
    <Card className="rounded-2xl border border-zinc-200 bg-white/85 p-0 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/85 glass">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-2">
        <div className="min-w-0">
          <CardTitle id={titleId} className="text-lg font-medium">
            Your year
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Every habit, every day of the last year.
          </CardDescription>
        </div>
        <div className="flex shrink-0 gap-5">
          <Stat value={calendar.checkIns} label="check-ins" />
          <Stat value={calendar.activeDays} label="active days" />
          <Stat value={calendar.bestDay} label="best day" />
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-4">
        <TooltipProvider>
          <Tooltip handle={tooltipHandle}>
            {({ payload }) => (
              <TooltipContent className="max-w-none">
                {payload ? (
                  <span className="whitespace-nowrap">
                    {formatFullDate(payload.date)} — {calendarCellSummary(payload)}
                  </span>
                ) : null}
              </TooltipContent>
            )}
          </Tooltip>

          <div className="flex gap-2">
            <div
              aria-hidden="true"
              className="grid shrink-0 pt-4"
              style={{
                gridTemplateRows: `repeat(7, ${CELL}px)`,
                gap: `${GAP}px`,
              }}
            >
              {WEEKDAY_LABELS.map((label, weekday) => (
                <span
                  key={weekday}
                  className="flex items-center justify-end pr-1 text-[10px] leading-none text-zinc-500 dark:text-zinc-400"
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="min-w-0 flex-1 overflow-x-auto pb-1">
              <div className="pr-8">
                <div
                  aria-hidden="true"
                  className="grid"
                  style={{
                    gridTemplateColumns: `repeat(${weekCount}, ${CELL}px)`,
                    gridTemplateRows: `${MONTH_ROW}px`,
                    gap: `${GAP}px`,
                  }}
                >
                  {calendar.weeks.map((_, week) => (
                    <span
                      key={week}
                      className="whitespace-nowrap text-[10px] leading-4 text-zinc-500 dark:text-zinc-400"
                    >
                      {markByWeek.get(week)?.label ?? ""}
                    </span>
                  ))}
                </div>

                <div
                  ref={gridRef}
                  role="grid"
                  aria-labelledby={titleId}
                  aria-readonly="true"
                  className="grid justify-items-start"
                  style={{
                    gridTemplateRows: `repeat(7, ${CELL}px)`,
                    gap: `${GAP}px`,
                  }}
                  onKeyDown={handleKeyDown}
                  // Focus can also land on a square without an arrow key —
                  // the browser's sequential focus navigation starts from the
                  // last click — so the tab stop follows whatever is focused.
                  onFocusCapture={(event) => {
                    const index = (event.target as HTMLElement).dataset.cellIndex;
                    if (index === undefined) return;
                    const day = calendar.days[toChronological(Number(index))];
                    if (day) setCursorDate(day.date);
                  }}
                >
                  {calendar.weeks[0]?.days.map((_, weekday) => (
                    <div
                      key={weekday}
                      role="row"
                      className="grid"
                      style={{
                        gridTemplateColumns: `repeat(${weekCount}, ${CELL}px)`,
                        gap: `${GAP}px`,
                      }}
                    >
                      {calendar.weeks.map((week, weekIndex) => {
                        const cell = week.days[weekday];
                        const index = weekday * weekCount + weekIndex;
                        const isActive =
                          weekIndex === activeWeek && weekday === activeWeekday;

                        if (cell.future) {
                          return (
                            <div
                              key={cell.date}
                              role="gridcell"
                              aria-label={`${formatFullDate(cell.date)} — upcoming`}
                              tabIndex={isActive ? 0 : -1}
                              data-cell-index={String(index)}
                              className="size-3 rounded-[3px]"
                            />
                          );
                        }

                        return (
                          <TooltipTrigger
                            key={cell.date}
                            handle={tooltipHandle}
                            payload={cell}
                            render={<div />}
                            role="gridcell"
                            aria-label={`${formatFullDate(cell.date)} — ${calendarCellSummary(cell)}`}
                            tabIndex={isActive ? 0 : -1}
                            data-cell-index={String(index)}
                            className={cn(
                              "size-3 rounded-[3px] cursor-default",
                              "transition-[scale,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                              "hover:z-10 hover:scale-[1.3] focus-visible:z-10 focus-visible:scale-[1.3]",
                              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                              "motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-visible:scale-100",
                              cell.before
                                ? "bg-[var(--calendar-before)]"
                                : LEVEL_CLASSES[cell.level],
                            )}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-400">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as CalendarLevel[]).map((level) => (
              <span
                key={level}
                aria-hidden="true"
                className={cn("size-3 rounded-[3px]", LEVEL_CLASSES[level])}
              />
            ))}
            <span>More</span>
          </div>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  // `spring.number` takes several seconds to settle on a four-digit value.
  // This reaches the number in about a second and never overshoots it.
  const transition = useTempoTransition({
    type: "spring",
    visualDuration: 0.8,
    bounce: 0,
  });

  return (
    <div className="text-right">
      <div className="text-lg font-semibold leading-none tabular-nums">
        <CountingNumber number={value} transition={transition} />
      </div>
      <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
        {label}
      </div>
    </div>
  );
}
