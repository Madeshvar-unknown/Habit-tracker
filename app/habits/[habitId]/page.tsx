import { Suspense } from "react";
import HabitNotesPageClient from "@/components/HabitNotesPageClient";

async function HabitNotesPageInner({
  params,
}: {
  params: Promise<{ habitId: string }>;
}) {
  const { habitId } = await params;
  return <HabitNotesPageClient habitId={habitId} />;
}

export default async function HabitNotesPage({
  params,
}: {
  params: Promise<{ habitId: string }>;
}) {
  return (
    <Suspense fallback={<div>Loading habit notes...</div>}>
      <HabitNotesPageInner params={params} />
    </Suspense>
  );
}
