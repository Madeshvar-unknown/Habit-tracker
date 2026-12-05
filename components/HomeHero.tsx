import { Calendar } from "lucide-react";

/**
 * The opening band on the home page: today's punch card, stated plainly.
 *
 * The header already carries the "Habits" wordmark, so this band never repeats
 * it. It shows the one thing the header cannot: the current streak, or the fact
 * that the card is still blank. A row of empty punch slots is the product's own
 * artifact, so the concept is visible before a single habit exists.
 *
 * Flat card stock and hairlines only. No gradient, no glow, no canvas: the
 * printed language the rest of the app already speaks. Nothing here animates,
 * so it is complete under `prefers-reduced-motion` without a special case.
 */
export function HomeHero({
  streakDays = 0,
  habitCount = 0,
}: {
  /** Current streak length; drives the headline when it is above zero. */
  streakDays?: number;
  /** How many habits exist, so an empty card can say so honestly. */
  habitCount?: number;
}) {
  const hasStreak = streakDays > 0;

  return (
    <section
      aria-label="Today's card"
      className="mb-8 rounded-[3px] border border-border bg-card px-5 py-5 sm:px-6 sm:py-6"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
        <h2 className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
          today&rsquo;s card
        </h2>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          live
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-[clamp(1.5rem,1.1rem+2vw,2.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-foreground">
            {hasStreak
              ? `${streakDays}-day streak`
              : habitCount > 0
                ? "Today's card is open"
                : "A blank card, ready to punch"}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {hasStreak
              ? "The longest run on the card is still inked."
              : habitCount > 0
                ? "Nothing has been punched in yet today."
                : "Add a habit and make the first mark."}
          </p>
        </div>

        {/* The product's own artifact: a week of unpunched squares. */}
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
            last 7 days
          </span>
          <div aria-hidden="true" className="flex gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
              <span
                key={day}
                className="size-7 rounded-[3px] border border-dashed border-border bg-[var(--calendar-empty)]"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
