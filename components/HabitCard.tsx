import { COLOR_CLASSES } from "@/lib/colors";
import type { Habit } from "@/lib/types";

export default function HabitCard({ habit }: { habit: Habit }) {
  const { fill } = COLOR_CLASSES[habit.color];

  return (
    <article className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${fill}`}
      />
      <div className="pl-2">
        <h2 className="text-lg font-medium break-words">{habit.name}</h2>
        {habit.description !== null && (
          <p className="mt-1 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
            {habit.description}
          </p>
        )}
      </div>
    </article>
  );
}
