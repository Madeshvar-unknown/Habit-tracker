import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A 404 deserves its own title, not the home page's, for history and search. */
export const metadata: Metadata = {
  title: "This card is blank",
  description:
    "That address does not match a page in Habits. Head back to your habits and carry on.",
};

/**
 * The 404 page. It is a blank punch card: the same frame, the same type, and
 * a week with nothing punched in it.
 */
export default function NotFound() {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <main
        id="main"
        className="mx-auto flex w-full max-w-[1180px] flex-1 items-center px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="w-full max-w-2xl rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-6 py-3 sm:px-8">
            <span className="font-mono text-[11px] tracking-[0.16em] text-foreground uppercase">
              Habits
            </span>
            <span className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
              404
            </span>
          </div>

          <div className="px-6 py-8 sm:px-8 sm:py-12">
            <h1 className="text-[clamp(2.5rem,1.6rem+3.2vw,4rem)] leading-[0.96] font-semibold tracking-[-0.04em] text-foreground">
              This card is blank
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
              That address does not match a page in this app. Your habits are
              still where you left them, so head back and carry on.
            </p>

            <div aria-hidden="true" className="mt-9 flex gap-2">
              {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                <span
                  key={day}
                  className="size-9 rounded-[3px] border border-dashed border-border"
                />
              ))}
            </div>

            <Button
              render={<Link href="/" />}
              nativeButton={false}
              className="mt-9 rounded-[3px] px-4 font-mono text-[11px] tracking-[0.08em] uppercase"
            >
              <ArrowLeft data-icon="inline-start" />
              Back to habits
            </Button>
          </div>

          <p className="border-t border-border px-6 py-3 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase sm:px-8">
            Nothing was punched here
          </p>
        </div>
      </main>
    </ViewTransition>
  );
}
