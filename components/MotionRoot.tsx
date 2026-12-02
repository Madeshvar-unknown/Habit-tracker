"use client";

import { ReducedMotionConfig } from "@animate-ui/react/utils/motion";

/**
 * Wraps the app so every animation respects the OS "reduce motion" setting:
 * fades still play, movement does not.
 */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <ReducedMotionConfig>{children}</ReducedMotionConfig>;
}
