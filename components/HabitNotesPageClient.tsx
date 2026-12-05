"use client";

import { useState } from "react";
import { ViewTransition } from "react";
import Link from "next/link";
import { useHabits } from "@/lib/useHabits";
import HabitNotesEditor from "@/components/HabitNotesEditor";
import HabitSheets from "@/components/HabitSheets";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Layout } from "lucide-react";
import { m, AnimatePresence } from "motion/react";

type Props = {
  habitId: string;
};

export default function HabitNotesPageClient({ habitId }: Props) {
  const { habits, editHabit } = useHabits();
  const [showSheets, setShowSheets] = useState(false);

  const habit = habits.find((h) => h.id === habitId);

  if (!habit) {
    return (
      <main
        id="main"
        className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-24 text-center sm:px-6"
      >
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Habit not found
        </h1>
        <Button
          render={<Link href="/" />}
          nativeButton={false}
          variant="outline"
          className="mt-4 rounded-[3px]"
        >
          Back to habits
        </Button>
      </main>
    );
  }

  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <main
        id="main"
        className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8 sm:px-6 sm:py-12"
      >
        <header className="mb-8">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <p className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                Habits
                <span
                  aria-hidden="true"
                  className="mx-2 inline-block size-[3px] -translate-y-[2px] rounded-full bg-current align-middle"
                />
                {habit.category}
              </p>
              <h1 className="mt-2 text-[clamp(2.25rem,1.5rem+2.8vw,3.75rem)] leading-[0.98] font-semibold tracking-[-0.04em] text-foreground">
                {habit.name}
              </h1>
            </div>
            <div className="flex shrink-0 items-center gap-1 rounded-[3px] border border-border bg-card p-1">
              <Button
                render={<Link href="/" />}
                nativeButton={false}
                variant="ghost"
                size="icon"
                aria-label="Back to habits"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                onClick={() => setShowSheets(!showSheets)}
                variant="ghost"
                aria-label={showSheets ? "Hide table view" : "Show table view"}
                className="rounded-[3px] px-3.5 font-mono text-[11px] tracking-[0.08em] uppercase"
              >
                <Layout className="h-4 w-4" aria-hidden="true" />
                <span className="ml-2 hidden sm:inline">
                  {showSheets ? "Hide table" : "Table view"}
                </span>
              </Button>
            </div>
          </div>
          <div className="mt-6 border-t border-border" />
        </header>

        <HabitNotesEditor
          habit={habit}
          onSave={(notes) => {
            editHabit(habit.id, { ...habit, notes });
          }}
        />

        <AnimatePresence>
          {showSheets && (
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-8"
            >
              <HabitSheets habit={habit} />
            </m.div>
          )}
        </AnimatePresence>

        <footer className="mt-12 border-t border-border pt-5 font-mono text-[11px] tracking-[0.06em] text-muted-foreground">
          Notes save as you type. Stored in this browser.
        </footer>
      </main>
    </ViewTransition>
  );
}
