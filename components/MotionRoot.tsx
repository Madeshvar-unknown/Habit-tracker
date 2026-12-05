"use client";

import { ReducedMotionConfig } from "@animate-ui/react/utils/motion";
import { LazyMotion, domAnimation } from "motion/react";

/**
 * Wraps the app so every animation respects the OS "reduce motion" setting:
 * fades still play, movement does not.
 *
 * `LazyMotion` gives the app's own `m` components their feature bundle:
 * transitions, enter/exit and the hover/tap/focus gestures.
 *
 * `strict` stays off. Animate UI's primitives (dialog, menu, progress, switch)
 * render the full `motion` components, and strict mode throws as soon as one of
 * them appears inside a `LazyMotion` — in development that took the whole page
 * down with "You have rendered a `motion` component within a `LazyMotion`
 * component". The primitives ship the full runtime anyway, so the strict-mode
 * tree-shaking check buys nothing here.
 */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <ReducedMotionConfig>{children}</ReducedMotionConfig>
    </LazyMotion>
  );
}
