"use client";

import { useState } from "react";
import { useHabits } from "@/lib/useHabits";
import { useSafeRouter } from "@/lib/useSafeRouter";
import HabitNotesEditor from "@/components/HabitNotesEditor";
import HabitSheets from "@/components/HabitSheets";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Layout } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  habitId: string;
};

export default function HabitNotesPageClient({ habitId }: Props) {
  const router = useSafeRouter();
  const { habits, editHabit } = useHabits();
  const [showSheets, setShowSheets] = useState(false);

  const habit = habits.find((h) => h.id === habitId);

  if (!habit) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Habit not found
        </h1>
        <Button
          onClick={() => router?.push("/")}
          variant="outline"
          className="mt-4"
        >
          Back to habits
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100">
            {habit.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {habit.category} &middot; Notes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => router?.push("/")}
            variant="outline"
            size="icon"
            aria-label="Back to habits"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => setShowSheets(!showSheets)}
            variant="outline"
            aria-label={showSheets ? "Hide table view" : "Show table view"}
          >
            <Layout className="h-4 w-4" />
            <span className="ml-2 hidden sm:inline">
              {showSheets ? "Hide table" : "Table view"}
            </span>
          </Button>
        </div>
      </div>

      <HabitNotesEditor
        habit={habit}
        onSave={(notes) => {
          editHabit(habit.id, { ...habit, notes });
        }}
      />

      <AnimatePresence>
        {showSheets && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mt-8"
          >
            <HabitSheets habit={habit} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
