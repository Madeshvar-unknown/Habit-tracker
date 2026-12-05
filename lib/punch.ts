/**
 * The punch: one event that every surface on the page reacts to.
 *
 * A check-in is a physical action in this app, so it is published as a single
 * event instead of being animated separately in three places. The day strip,
 * the 30 day strip on the habit slip and the year card all listen for it, so
 * the interface can never disagree about what just happened.
 */

export type PunchEvent = {
  /** The habit that was punched. */
  habitId: string;
  /** The day that was punched, as a local `YYYY-MM-DD` string. */
  date: string;
  /** The habit's ink, as a CSS colour. */
  color: string;
  /** Where the punch started, in viewport pixels. */
  origin: { x: number; y: number };
};

type Listener = (event: PunchEvent) => void;

const listeners = new Set<Listener>();

/** Subscribe to punch events. Returns the unsubscribe function. */
export function onPunch(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Publish a punch. */
export function emitPunch(event: PunchEvent): void {
  for (const listener of [...listeners]) listener(event);
}

/**
 * Publish a punch that starts at a control the visitor just pressed. The
 * control's centre is where the ink mark leaves from.
 */
export function punchFrom(
  control: HTMLElement,
  habitId: string,
  date: string,
  color: string,
): void {
  const rect = control.getBoundingClientRect();
  emitPunch({
    habitId,
    date,
    color,
    origin: {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    },
  });
}

/** True when the visitor asked for less movement. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Find the element that registered itself as the landing place for a punch.
 * The lookup compares the data value instead of building a selector, so an id
 * from an imported backup can never break the query.
 */
export function findPunchTarget(key: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>("[data-punch-target]");
  for (const node of nodes) {
    if (node.dataset.punchTarget === key) return node;
  }
  return null;
}

/** The key a habit's day square registers itself under. */
export function punchTargetKey(habitId: string, date: string): string {
  return `habit:${habitId}:${date}`;
}

/** The key a day registers itself under in the year card. */
export function yearTargetKey(date: string): string {
  return `year:${date}`;
}
