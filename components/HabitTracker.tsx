"use client";

import { useMounted } from "@/lib/use-mounted";

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  month: "long",
  day: "numeric",
};

export default function HabitTracker() {
  const mounted = useMounted();

  return (
    <>
      <p className="mb-8 text-sm text-zinc-500 dark:text-zinc-400">
        {mounted ? (
          new Date().toLocaleDateString(undefined, DATE_FORMAT)
        ) : (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-52 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800"
          />
        )}
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {mounted ? <EmptyState /> : <ListSkeleton />}
      </div>
    </>
  );
}

function EmptyState() {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-16 text-center md:col-span-2 xl:col-span-3 dark:border-zinc-700 dark:bg-zinc-900/40">
      <h2 className="text-lg font-medium">No habits yet</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
        Habits you add will show up here with their streak and the last 30 days
        of progress.
      </p>
    </section>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="contents">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="h-52 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
        />
      ))}
    </div>
  );
}
