import HabitTracker from "@/components/HabitTracker";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Habits
        </h1>
      </header>
      <HabitTracker />
    </main>
  );
}
