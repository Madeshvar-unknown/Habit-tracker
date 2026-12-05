import { ViewTransition } from "react";
import HabitTracker from "@/components/HabitTracker";

export default function Home() {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <main
        id="main"
        className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8 sm:px-6 sm:py-12"
      >
        <HabitTracker />
      </main>
    </ViewTransition>
  );
}
