"use client";

import { useRouter } from "next/navigation";

/**
 * Returns the Next.js router, or `null` when the app router is not mounted
 * (e.g. in tests that render components outside a router context).
 * `useRouter` is called unconditionally at the top level of this hook so the
 * React rules-of-hooks lint rule is satisfied; any throw from a missing router
 * context is caught and `null` is returned instead.
 */
export function useSafeRouter(): ReturnType<typeof useRouter> | null {
  try {
    return useRouter();
  } catch {
    return null;
  }
}
