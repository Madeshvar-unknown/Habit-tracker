"use client";

import { useCallback, useRef, useState } from "react";
import type { Habit } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Bold } from "lucide-react";
import { motion } from "framer-motion";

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
    <section
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Notes
        </h2>
        <Button
          onClick={toggleBold}
          size="icon"
          aria-label="Make selection bold"
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
          {saved === true ? "Saved" : saved === false ? "Saving…" : ""}
        </span>
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
      >
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          dangerouslySetInnerHTML={{
            __html: (habit.notes ?? "").replace(/\n/g, "<br>"),
          }}
          onBlur={handleBlur}
          className="min-h-[240px] rounded-lg border border-zinc-300 bg-transparent px-4 py-3 text-base leading-relaxed focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring outline-none dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-100"
          aria-label="Notes"
        />
      </motion.div>
      <p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">
        Select text and click <b>B</b> to make it bold. Notes save automatically.
      </p>
    </section>
  );
}
