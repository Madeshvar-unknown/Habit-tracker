"use client";

import { cn } from "cn";
import { useClock } from "@/lib/clock";
import { useSettings } from "@/lib/settings";

/**
 * The clock on the punch clock.
 *
 * It is not decoration: the app's day ends at midnight, and this is the
 * clock that says how long is left in the card. It ticks once a second, which
 * is the one movement in the app that happens when nobody is touching it.
 */
export function LiveClock({ className }: { className?: string }) {
  const { settings } = useSettings();
  const now = useClock();

  const text = now
    ? new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: settings.timeFormat === "12h",
      }).format(new Date(now))
    : "--:--:--";

  return (
    <p
      className={cn(
        "font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase",
        className,
      )}
    >
      <span className="text-muted-foreground">local</span>{" "}
      <time className="inline-block min-w-[7ch] text-right tabular-nums">
        {text}
      </time>
    </p>
  );
}
