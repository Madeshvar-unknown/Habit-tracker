"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  formatClockTime,
  formatTime,
  parseClockTime,
  parseTimeInput,
  timeExample,
} from "@/lib/schedule";
import type { TimeFormat } from "@/lib/types";

type Props = {
  id: string;
  /** Canonical `HH:mm`, or "" when the field is empty. */
  value: string;
  /** The format the time is shown and typed in. */
  format: TimeFormat;
  /** Called with the canonical time; "" when the field is cleared. */
  onChange: (value: string) => void;
  /** Reports whether what is typed can be read as a time. */
  onValidityChange?: (valid: boolean) => void;
};

/** The text the field shows for a canonical time, in the chosen format. */
function toText(value: string, format: TimeFormat): string {
  if (value === "") return "";
  const minutes = parseClockTime(value);
  return minutes === null ? "" : formatTime(minutes, format);
}

/**
 * A text field for a time of day.
 *
 * A native time input would show the browser's own format, not the one the
 * user chose, so the field is a plain input that reads and writes the chosen
 * format. Text that cannot be read as a time is kept on screen and reported,
 * never written back to the habit.
 */
export function TimeInput({
  id,
  value,
  format,
  onChange,
  onValidityChange,
}: Props) {
  const [text, setText] = useState(() => toText(value, format));
  const [invalid, setInvalid] = useState(false);

  // What this field last handed up, so a value that arrives from elsewhere is
  // only re-rendered when it really changed.
  const emitted = useRef({ value, format });

  useEffect(() => {
    if (value === emitted.current.value && format === emitted.current.format) {
      return;
    }
    emitted.current = { value, format };
    setText(toText(value, format));
    setInvalid(false);
    onValidityChange?.(true);
  }, [value, format, onValidityChange]);

  function handleChange(raw: string) {
    setText(raw);

    if (raw.trim() === "") {
      setInvalid(false);
      emitted.current = { value: "", format };
      onChange("");
      onValidityChange?.(true);
      return;
    }

    const minutes = parseTimeInput(raw);
    if (minutes === null) {
      setInvalid(true);
      onValidityChange?.(false);
      return;
    }

    setInvalid(false);
    const canonical = formatClockTime(minutes);
    emitted.current = { value: canonical, format };
    onChange(canonical);
    onValidityChange?.(true);
  }

  function handleBlur() {
    if (invalid) return;
    const minutes = parseTimeInput(text);
    if (minutes === null) return;
    setText(formatTime(minutes, format));
  }

  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        id={id}
        value={text}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
        placeholder={timeExample(format)}
        inputMode="text"
        autoComplete="off"
        aria-invalid={invalid}
        aria-describedby={invalid ? `${hintId} ${errorId}` : hintId}
      />
      <p id={hintId} className="text-xs text-zinc-500 dark:text-zinc-400">
        {format === "12h" ? "12-hour time" : "24-hour time"}, for example{" "}
        {timeExample(format)}.
      </p>
      {invalid && (
        <p
          id={errorId}
          role="alert"
          className="text-sm text-rose-600 dark:text-rose-400"
        >
          Enter a time like {timeExample(format)}.
        </p>
      )}
    </div>
  );
}
