"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "cn";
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
  CALENDAR_DAYS,
  type CalendarCell,
  type CalendarLevel,
} from "@/lib/calendar";
import { addDays, formatFullDate, formatMonthYear } from "@/lib/dates";
import { onPunch, yearTargetKey } from "@/lib/punch";
import { punchCell } from "@/components/PunchMark";
import type { Habit } from "@/lib/types";

/**
 * Side of one day square, in pixels. The grid grows to fill the card when
 * there is room for it and falls back to the small size, where the year is
 * read by scrolling.
 */
const MIN_CELL = 11;
const MAX_CELL = 17;
/** Space between day squares, in pixels. */
const GAP = 3;
/** Height reserved for the month labels above the grid. */
const MONTH_ROW = 18;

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  // The size of one day square. It is measured, not guessed, so the grid
  // fills the card on a wide screen instead of floating in the middle of it.
  const [cell, setCell] = useState(MIN_CELL);
  const cellRef = useRef(MIN_CELL);
  const calendar = useMemo(
    () => buildYearCalendar(habits, today),
    [habits, today],
  );
  const weekCount = calendar.weeks.length;

  // The year is wider than a narrow screen. It opens on the most recent
  // weeks — that is where the story is — and the edges fade to invite the
  // scroll back.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const update = () => {
      const available = element.clientWidth;
      const next = Math.max(
        MIN_CELL,
        Math.min(
          MAX_CELL,
          Math.floor((available - (weekCount - 1) * GAP) / weekCount),
        ),
      );
      if (next !== cellRef.current) {
        // Whether the newest weeks are in view before the grid changes size.
        // If they were, they stay in view after it.
        const atEnd =
          element.scrollWidth - element.clientWidth - element.scrollLeft <= 4;
        cellRef.current = next;
        setCell(next);
        if (atEnd) {
          requestAnimationFrame(() => {
            element.scrollLeft = element.scrollWidth;
          });
        }
      }
      setEdges({
        left: element.scrollLeft > 4,
        right:
          element.scrollWidth - element.clientWidth - element.scrollLeft > 4,
      });
    };
    element.scrollLeft = element.scrollWidth;
    update();
    element.addEventListener("scroll", update, { passive: true });
    // jsdom has no ResizeObserver; the scroll listener still keeps the fade
    // in step there.
    if (typeof ResizeObserver === "undefined") {
      return () => element.removeEventListener("scroll", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [weekCount]);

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

  // The live column: the week that holds today, marked behind the squares.
  const todayWeek = todayIndex >= 0 ? Math.floor(todayIndex / 7) : -1;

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

  // The day that was punched answers with a dip.
  useEffect(
    () =>
      onPunch((event) => {
        const target = gridRef.current?.querySelector<HTMLElement>(
          `[data-punch-target="${yearTargetKey(event.date)}"]`,
        );
        punchCell(target);
      }),
    [],
  );

  const columns = `repeat(${weekCount}, ${cell}px)`;
  const rangeStart = addDays(today, -(CALENDAR_DAYS - 1));

  return (
    <Card className="rounded-lg border border-border bg-card p-0">
      <CardHeader className="px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <CardTitle
              id={titleId}
              render="h2"
              className="text-xl leading-none font-semibold tracking-tight text-foreground"
            >
              Your year
            </CardTitle>
            <CardDescription className="mt-2 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
              Every habit, every day of the last year
            </CardDescription>
          </div>
          <dl className="flex w-full shrink-0 items-start justify-between gap-x-6 gap-y-2 sm:w-auto sm:justify-end">
            <Stat value={calendar.checkIns} label="check-ins" />
            <Stat value={calendar.activeDays} label="active days" />
            <Stat value={calendar.bestDay} label="in one day" />
          </dl>
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-4">
        <TooltipProvider>
          <Tooltip handle={tooltipHandle}>
            {({ payload }) => (
              <TooltipContent className="max-w-none font-mono text-xs">
                {payload ? (
                  <span className="whitespace-nowrap">
                    {formatFullDate(payload.date)}: {calendarCellSummary(payload)}
                  </span>
                ) : null}
              </TooltipContent>
            )}
          </Tooltip>

          <div className="flex gap-2">
            <div
              aria-hidden="true"
              className="grid shrink-0 font-mono"
              style={{
                gridTemplateRows: `repeat(7, ${cell}px)`,
                gap: `${GAP}px`,
                paddingTop: `${MONTH_ROW}px`,
              }}
            >
              {WEEKDAY_LABELS.map((label, weekday) => (
                <span
                  key={weekday}
                  className="flex items-center justify-end pr-1 text-[10px] leading-none text-muted-foreground"
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="relative min-w-0 flex-1">
              <div ref={scrollRef} className="no-scrollbar overflow-x-auto">
              <div className="pr-2">
                <div className="relative">
                <div
                  aria-hidden="true"
                  className="grid"
                  style={{
                    gridTemplateColumns: columns,
                    gridTemplateRows: `${MONTH_ROW}px`,
                    gap: `${GAP}px`,
                  }}
                >
                  {calendar.weeks.map((_, week) => (
                    <span
                      key={week}
                      className="whitespace-nowrap font-mono text-[10px] leading-4 tracking-[0.04em] text-muted-foreground"
                    >
                      {markByWeek.get(week)?.label ?? ""}
                    </span>
                  ))}
                </div>

                {/* The registration mark: a short rule under the month names,
                    pinned to the week that holds today. */}
                {todayWeek >= 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 h-[2px] bg-primary"
                    style={{
                      left: `${todayWeek * (cell + GAP)}px`,
                      width: `${cell + GAP}px`,
                    }}
                  />
                )}
                </div>

                <div className="relative">
                  {/* The live column. Today is the only day on the card that
                      is still being punched, so its week is marked. */}
                  {todayWeek >= 0 && (
                    <div
                      aria-hidden="true"
                      className="card-live-column pointer-events-none absolute inset-y-0 rounded-[2px]"
                      style={{
                        left: `${todayWeek * (cell + GAP)}px`,
                        width: `${cell + GAP}px`,
                      }}
                    />
                  )}

                <div
                  ref={gridRef}
                  role="grid"
                  aria-labelledby={titleId}
                  aria-readonly="true"
                  className="grid justify-items-start"
                  style={{
                    gridTemplateRows: `repeat(7, ${cell}px)`,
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
                        gridTemplateColumns: columns,
                        gap: `${GAP}px`,
                      }}
                    >
                      {calendar.weeks.map((week, weekIndex) => {
                        const dayCell = week.days[weekday];
                        const index = weekday * weekCount + weekIndex;
                        const isActive =
                          weekIndex === activeWeek && weekday === activeWeekday;
                        const isToday = dayCell.date === today;

                        if (dayCell.future) {
                          return (
                            <div
                              key={dayCell.date}
                              role="gridcell"
                              aria-label={`${formatFullDate(dayCell.date)}: upcoming`}
                              tabIndex={isActive ? 0 : -1}
                              data-cell-index={String(index)}
                              className="rounded-[2px]"
                              style={{ width: `${cell}px`, height: `${cell}px` }}
                            />
                          );
                        }

                        return (
                          <TooltipTrigger
                            key={dayCell.date}
                            handle={tooltipHandle}
                            payload={dayCell}
                            render={<div />}
                            role="gridcell"
                            aria-label={`${formatFullDate(dayCell.date)}: ${calendarCellSummary(dayCell)}`}
                            tabIndex={isActive ? 0 : -1}
                            data-cell-index={String(index)}
                            data-punch-target={yearTargetKey(dayCell.date)}
                            className={cn(
                              "relative cursor-default rounded-[2px]",
                              "transition-[box-shadow,background-color] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
                              "hover:shadow-[inset_0_0_0_1.5px_var(--foreground)] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground",
                              "motion-reduce:transition-none",
                              isToday
                                ? "shadow-[inset_0_0_0_1.5px_var(--foreground)]"
                                : "",
                              dayCell.before
                                ? "bg-[var(--calendar-before)]"
                                : LEVEL_CLASSES[dayCell.level],
                            )}
                            style={{ width: `${cell}px`, height: `${cell}px` }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                </div>
              </div>
              </div>

              {/* The year is wider than a phone. Where it runs off the edge,
                  the edge fades so the cut reads as "scroll on", not as "the
                  chart ends here". */}
              {edges.left && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-7 bg-linear-to-r from-card from-20% via-card/45 to-transparent"
                />
              )}
              {edges.right && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-7 bg-linear-to-l from-card from-20% via-card/45 to-transparent"
                />
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-3">
            <p className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
              {formatMonthYear(rangeStart)} to {formatMonthYear(today)}
            </p>
            <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as CalendarLevel[]).map((level) => (
                <span
                  key={level}
                  aria-hidden="true"
                  className={cn("size-3 rounded-[2px]", LEVEL_CLASSES[level])}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}

/**
 * One headline number with its label. The value is rendered as it is, not
 * counted up: the number is the largest thing on the card, so animating it
 * holds back the page's largest contentful paint until the count finishes.
 */
function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col-reverse items-start gap-1 sm:items-end">
      <dt className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="font-mono text-sm leading-none font-medium tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}
