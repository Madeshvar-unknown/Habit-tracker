"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * Wraps the app with `next-themes`. The inline script emitted by
 * `next-themes` carries `suppressHydrationWarning` so the `data-theme`
 * attribute and `color-scheme` it writes on `<html>` don't mismatch the
 * server-rendered shell.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      storageKey="habit-tracker.theme"
    >
      {children}
    </NextThemesProvider>
  );
}
