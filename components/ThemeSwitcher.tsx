"use client";

import { useTheme } from "next-themes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Palette, Check, Sun, Moon, Monitor } from "lucide-react";
import { cn } from "cn";
import { useCallback, useEffect, useState } from "react";

type AccentPreset = {
  id: string;
  label: string;
  primary: string;
  ring: string;
};

const ACCENT_PRESETS: AccentPreset[] = [
  { id: "emerald", label: "Emerald", primary: "#10b981", ring: "#34d399" },
  { id: "violet", label: "Violet", primary: "#8b5cf6", ring: "#a78bfa" },
  { id: "amber", label: "Amber / Sunset", primary: "#f59e0b", ring: "#fcd34d" },
  { id: "ocean", label: "Ocean Blue", primary: "#0ea5e9", ring: "#38bdf8" },
];

const MODES = [
  { id: "light", label: "Light Mode", icon: Sun },
  { id: "dark", label: "Dark Mode", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

function readAccent(): string {
  if (typeof window === "undefined") return "emerald";
  return localStorage.getItem("habit-tracker.accent") ?? "emerald";
}

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [activeAccent, setActiveAccent] = useState<string>(readAccent);

  const applyAccent = useCallback(
    (id: string) => {
      const preset = ACCENT_PRESETS.find((p) => p.id === id);
      if (!preset) return;
      const root = document.documentElement;
      root.style.setProperty("--primary", preset.primary);
      root.style.setProperty("--ring", preset.ring);
    },
    [],
  );

  // Re-apply the persisted accent on mount so it survives reloads.
  useEffect(() => {
    applyAccent(activeAccent);
  }, [activeAccent, applyAccent]);

  const setAccent = useCallback(
    (id: string) => {
      setActiveAccent(id);
      try {
        localStorage.setItem("habit-tracker.accent", id);
      } catch {
        // localStorage unavailable; ignore
      }
    },
    [],
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="sm" className="text-sm">
            <Palette data-icon="inline-start" />
            <span className="sr-only">Theme & accent</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Appearance</DropdownMenuLabel>
          {MODES.map(({ id, label, icon: Icon }) => {
            const active = theme === id;
            return (
              <DropdownMenuItem
                key={id}
                onClick={() => setTheme(id)}
                className={cn(
                  active ? "bg-primary text-primary-foreground" : "",
                )}
              >
                <Icon className="mr-2 h-4 w-4" />
                {label}
                {active && <Check className="ml-auto h-4 w-4" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Accent color</DropdownMenuLabel>
          {ACCENT_PRESETS.map((preset) => {
            const active = activeAccent === preset.id;
            return (
              <DropdownMenuItem
                key={preset.id}
                onClick={() => setAccent(preset.id)}
                className={cn(
                  "flex items-center gap-2.5",
                  active ? "bg-primary text-primary-foreground" : "",
                )}
              >
                <span
                  className={cn(
                    "size-5 rounded-full border border-white/20",
                    active ? "ring-2 ring-inset" : "",
                  )}
                  style={{ backgroundColor: preset.primary }}
                />
                {preset.label}
                {active && <Check className="ml-auto h-4 w-4" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
