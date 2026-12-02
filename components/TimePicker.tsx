"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { formatClockTime, parseClockTime } from "@/lib/schedule";
import { cn } from "cn";

type Props = {
  id: string;
  /** Canonical `HH:mm`, or "" when no time has been chosen. */
  value: string;
  /** Called with the canonical time; "" when the field is cleared. */
  onChange: (value: string) => void;
  /** Reports whether the selected time can be read. */
  onValidityChange?: (valid: boolean) => void;
  /** The currently selected habit colour. */
  accentColor: string;
};

type Meridiem = "AM" | "PM";

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);
const SCROLL_SETTLE_DELAY = 120;
const FALLBACK_ITEM_HEIGHT = 36;

type Selection = {
  hour: number;
  minute: number;
  meridiem: Meridiem;
};

function selectionFromValue(value: string): Selection {
  const minutes = parseClockTime(value);
  if (minutes === null) return { hour: 12, minute: 0, meridiem: "AM" };

  const hours24 = Math.floor(minutes / 60);
  return {
    hour: hours24 % 12 || 12,
    minute: minutes % 60,
    meridiem: hours24 < 12 ? "AM" : "PM",
  };
}

function valueFromSelection(selection: Selection): string {
  const hours24 =
    (selection.hour % 12) + (selection.meridiem === "PM" ? 12 : 0);
  return formatClockTime(hours24 * 60 + selection.minute);
}

/**
 * A two-wheel time picker with a 12-hour AM/PM toggle.
 *
 * The picker always writes the canonical `HH:mm` value used by schedules, so
 * changing the app's display format never changes the saved time.
 */
export function TimePicker({
  id,
  value,
  onChange,
  onValidityChange,
  accentColor,
}: Props) {
  const selection = selectionFromValue(value);
  const selectionRef = useRef(selection);

  useEffect(() => {
    selectionRef.current = selectionFromValue(value);
  }, [value]);

  useEffect(() => {
    onValidityChange?.(true);
  }, [onValidityChange]);

  function update(patch: Partial<Selection>) {
    const next = { ...selectionRef.current, ...patch };
    selectionRef.current = next;
    onChange(valueFromSelection(next));
    onValidityChange?.(true);
  }

  return (
    <div
      role="group"
      aria-label="Start time"
      className="flex flex-col gap-1.5"
    >
      <div className="flex items-center justify-center gap-2">
        <TimeWheel
          id={`${id}-hours`}
          label="Hours"
          values={HOURS}
          selected={selection.hour}
          formatValue={(hour) => String(hour)}
          accentColor={accentColor}
          onSelect={(hour) => update({ hour })}
        />
        <span aria-hidden="true" className="text-lg font-semibold">
          :
        </span>
        <TimeWheel
          id={`${id}-minutes`}
          label="Minutes"
          values={MINUTES}
          selected={selection.minute}
          formatValue={(minute) => String(minute).padStart(2, "0")}
          accentColor={accentColor}
          onSelect={(minute) => update({ minute })}
        />
        <ToggleGroup
          aria-label="AM or PM"
          value={[selection.meridiem.toLowerCase()]}
          onValueChange={(values) => {
            const meridiem = values[0]?.toUpperCase();
            if (meridiem === "AM" || meridiem === "PM") {
              update({ meridiem });
            }
          }}
          orientation="vertical"
          spacing={0}
          variant="outline"
          className="flex flex-col"
        >
          <ToggleGroupItem
            value="am"
            aria-label="AM"
            className={cn(
              "h-7 min-w-12 border-zinc-200 bg-transparent px-2 text-xs text-zinc-600 hover:bg-transparent dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-transparent",
              selection.meridiem === "AM" && "text-zinc-950 dark:text-zinc-950",
            )}
            style={
              selection.meridiem === "AM"
                ? { backgroundColor: accentColor, borderColor: accentColor }
                : undefined
            }
          >
            AM
          </ToggleGroupItem>
          <ToggleGroupItem
            value="pm"
            aria-label="PM"
            className={cn(
              "h-7 min-w-12 border-zinc-200 bg-transparent px-2 text-xs text-zinc-600 hover:bg-transparent dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-transparent",
              selection.meridiem === "PM" && "text-zinc-950 dark:text-zinc-950",
            )}
            style={
              selection.meridiem === "PM"
                ? { backgroundColor: accentColor, borderColor: accentColor }
                : undefined
            }
          >
            PM
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <p
        id={`${id}-hint`}
        className="text-xs text-zinc-500 dark:text-zinc-400"
      >
        12-hour time, for example 7:30 AM.
      </p>
    </div>
  );
}

type TimeWheelProps = {
  id: string;
  label: string;
  values: readonly number[];
  selected: number;
  formatValue: (value: number) => string;
  accentColor: string;
  onSelect: (value: number) => void;
};

function TimeWheel({
  id,
  label,
  values,
  selected,
  formatValue,
  accentColor,
  onSelect,
}: TimeWheelProps) {
  const selectedIndex = values.indexOf(selected);
  const viewportRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [previewValue, setPreviewValue] = useState<number | null>(null);

  useEffect(() => {
    scrollSelectedIntoView(viewportRef.current, selectedIndex);
  }, [selectedIndex]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, []);

  function markUserInteraction() {
    userInteractedRef.current = true;
  }

  function commitValue(value: number) {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    setPreviewValue(null);
    onSelect(value);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    let nextIndex: number;

    switch (event.key) {
      case "ArrowUp":
        nextIndex = selectedIndex - 1;
        break;
      case "ArrowDown":
        nextIndex = selectedIndex + 1;
        break;
      case "PageUp":
        nextIndex = selectedIndex - 5;
        break;
      case "PageDown":
        nextIndex = selectedIndex + 5;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = values.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    markUserInteraction();
    nextIndex = Math.max(0, Math.min(values.length - 1, nextIndex));

    const nextValue = values[nextIndex];
    if (nextValue !== undefined) commitValue(nextValue);
  }

  function handleScroll() {
    if (!userInteractedRef.current) return;

    const viewport = viewportRef.current;
    const index = indexAtCenter(viewport, values.length);
    if (viewport === null || index === null) return;

    const nextValue = values[index];
    if (nextValue === undefined) return;

    setPreviewValue(nextValue);
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      commitValue(nextValue);
    }, SCROLL_SETTLE_DELAY);
  }

  const activeValue = previewValue ?? selected;

  return (
    <div
      className="relative h-[7.5rem] w-16 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
      onPointerDown={markUserInteraction}
      onWheel={markUserInteraction}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 -translate-y-1/2 rounded-md border border-zinc-300 bg-transparent shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)] dark:border-zinc-600"
      />
      <ScrollArea
        viewportRef={viewportRef}
        className="relative z-10 h-full [&_[data-slot=scroll-area-scrollbar]]:hidden"
        viewportProps={{
          role: "listbox",
          tabIndex: 0,
          "aria-label": label,
          "aria-orientation": "vertical",
          "aria-activedescendant": `${id}-${selectedIndex}`,
          onKeyDown: handleKeyDown,
          onScroll: handleScroll,
        }}
        viewportClassName="snap-y snap-proximity overscroll-contain"
      >
        <div className="py-[4.25rem]">
          {values.map((value, index) => {
            const isSelected = index === selectedIndex;
            const isActive = value === activeValue;
            return (
              <div
                key={value}
                id={`${id}-${index}`}
                data-wheel-index={index}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  markUserInteraction();
                  commitValue(value);
                }}
                className={cn(
                  "flex h-9 cursor-pointer snap-center items-center justify-center text-sm transition-colors",
                  isActive
                    ? "font-semibold text-zinc-950"
                    : "text-zinc-500 dark:text-zinc-400",
                )}
                style={
                  isActive ? { backgroundColor: accentColor } : undefined
                }
              >
                {formatValue(value)}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

function indexAtCenter(
  viewport: HTMLDivElement | null,
  itemCount: number,
): number | null {
  if (!viewport) return null;

  const firstItem = viewport.querySelector<HTMLElement>(
    "[data-wheel-index]",
  );
  if (!firstItem) return null;

  const itemHeight = firstItem.offsetHeight || FALLBACK_ITEM_HEIGHT;
  const firstItemCenter = firstItem.offsetTop + itemHeight / 2;
  const viewportCenter = viewport.scrollTop + viewport.clientHeight / 2;
  const index = Math.round(
    (viewportCenter - firstItemCenter) / itemHeight,
  );

  return Math.max(0, Math.min(itemCount - 1, index));
}

function scrollSelectedIntoView(
  viewport: HTMLDivElement | null,
  selectedIndex: number,
): void {
  if (!viewport || selectedIndex < 0) return;

  const item = viewport.querySelector<HTMLElement>(
    `[data-wheel-index="${selectedIndex}"]`,
  );
  if (!item) return;

  const target =
    item.offsetTop - (viewport.clientHeight - item.offsetHeight) / 2;
  const top = Math.max(0, target);

  if (typeof viewport.scrollTo === "function") {
    viewport.scrollTo({ top, behavior: "auto" });
  } else {
    viewport.scrollTop = top;
  }
}
