"use client";

import { useEffect, useRef } from "react";
import { animate } from "motion/react";
import {
  ease,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import {
  findPunchTarget,
  onPunch,
  prefersReducedMotion,
  punchTargetKey,
} from "@/lib/punch";

/** One easing family for the whole app: expo-out for travel and punches. */

export function PunchMark() {
  const ref = useRef<HTMLSpanElement>(null);

  // The punch travel respects the app's tempo setting and stops under
  // reduced motion. The scale and opacity keyframes are the recipe's own;
  // the timing comes from the animate-ui token.
  const punchTravel = useTempoTransition({
    duration: 0.44,
    ease: ease.out,
  });

  useEffect(
    () =>
      onPunch((event) => {
        const mark = ref.current;
        if (!mark || prefersReducedMotion()) return;

        const target = findPunchTarget(punchTargetKey(event.habitId, event.date));
        if (!target) return;
        const rect = target.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        // The landing place has to be on screen, otherwise the mark would fly
        // to a square the visitor cannot see.
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;

        const size = Math.max(10, Math.min(rect.width, rect.height));
        mark.style.width = `${size}px`;
        mark.style.height = `${size}px`;
        mark.style.left = `${event.origin.x - size / 2}px`;
        mark.style.top = `${event.origin.y - size / 2}px`;
        mark.style.background = event.color;

        const dx = rect.left + rect.width / 2 - event.origin.x;
        const dy = rect.top + rect.height / 2 - event.origin.y;

        animate(
          mark,
          {
            x: [0, dx],
            y: [0, dy],
            scale: [0.45, 1.15, 0.7],
            opacity: [0, 1, 1, 0],
          },
          punchTravel,
        );
      }),
    [punchTravel],
  );

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 rounded-[2px] opacity-0"
    />
  );
}

/**
 * The landing: the square that took the punch dips and springs back.
 * Call it on the element that received the ink.
 */
export function punchCell(cell: HTMLElement | null | undefined): void {
  if (!cell || prefersReducedMotion()) return;
  animate(cell, { scale: [0.5, 1.18, 1] }, { duration: 0.36, ease: ease.out });
}
