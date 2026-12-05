"use client";

import { useCallback, useRef, useState } from "react";
import type { Habit } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Bold } from "lucide-react";
import { m } from "motion/react";

type Props = {
  habit: Habit;
  onSave: (notes: string | null) => void;
};

/**
 * Rich-text notes editor for a single habit.
 * Stores HTML (so `<strong>` bold headings render as real bold font).
 * The bold button wraps the current selection in `<strong>…</strong>`.
 * Changes persist on blur.
 */
export default function HabitNotesEditor({ habit, onSave }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<boolean | null>(null);

  const keepSelection = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Keep focus in the editor: moving it to the toolbar collapses the text
    // selection before the click handler can format it.
    event.preventDefault();
  };

  const toggleBold = useCallback(() => {
    const editor = ref.current;
    if (!editor) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    editor.focus();
    const range = selection.getRangeAt(0);
    const selectedText = range.toString().trim();
    if (!selectedText) return;

    // Wrap the selection in <strong>, preserving the rest of the range.
    const strong = document.createElement("strong");
    strong.textContent = selectedText;
    range.deleteContents();
    range.insertNode(strong);
    range.selectNodeContents(strong);
    selection.removeAllRanges();
    selection.addRange(range);
  }, []);

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const html = event.target.innerHTML.trim();
    onSave(html.length ? html : null);
    setSaved(true);
    setTimeout(() => setSaved(null), 1200);
  };

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="mb-3 flex items-center gap-2 border-b border-border px-5 py-3">
        <h2 className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          Notes
        </h2>
        <Button
          onMouseDown={keepSelection}
          onClick={toggleBold}
          size="icon"
          aria-label="Make selection bold"
          title="Bold"
          variant="outline"
          className="rounded-[3px]"
        >
          <Bold className="h-3.5 w-3.5" />
        </Button>
        <span className="ml-auto font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
          {saved === true ? "Saved" : saved === false ? "Saving" : ""}
        </span>
      </div>
      <m.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        className="px-5 pb-5"
      >
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          dangerouslySetInnerHTML={{
            __html: (habit.notes ?? "").replace(/\n/g, "<br>"),
          }}
          onBlur={handleBlur}
          className="ruled-sheet min-h-[280px] rounded-[3px] border border-border bg-card px-4 py-3 font-mono text-sm leading-7 text-foreground outline-none focus-visible:border-foreground/45"
          aria-label="Notes"
        />
      </m.div>
      <p className="border-t border-border px-5 py-3 font-mono text-[11px] leading-relaxed tracking-[0.06em] text-muted-foreground">
        Select text and click <b className="font-medium text-foreground">B</b> to
        make it bold. Notes save automatically.
      </p>
    </section>
  );
}
