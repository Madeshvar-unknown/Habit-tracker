"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * `false` while rendering on the server and during the first client render,
 * `true` from the next render onward.
 *
 * Anything that reads the clock or localStorage has to wait for this to flip:
 * rendering it earlier makes the pre-rendered HTML disagree with the hydrated
 * tree, and React throws a hydration error.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
