"use client";

import { useEffect, useId, useRef, useState } from "react";
import { COLOR_CLASSES, HABIT_COLORS, type HabitColor } from "@/lib/colors";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  nameError,
  normalizeDescription,
} from "@/lib/habits";
import { primaryButton, secondaryButton, textInput } from "@/lib/styles";
import type { Habit, HabitInput } from "@/lib/types";

type Props = {
  open: boolean;
  defaultColor: HabitColor;
  onClose: () => void;
  onCreate: (input: HabitInput) => void;
  /** When true, the form is in edit mode pre-filled with the habit's current values. */
  isEdit?: boolean;
  /** The habit being edited, used only when isEdit is true. */
  initialHabit?: Habit;
  /** Called when saving an edited habit; receives the updated habit input. */
  onEdit?: (input: HabitInput) => void;
};

/**
 * Stays mounted so the browser can run its native close sequence: Esc, the
 * `close` event, and focus restoration to whatever opened the dialog. Only the
 * form is remounted per open, which is what resets its fields.
 */
export default function HabitFormDialog({
  open,
  defaultColor,
  isEdit,
  initialHabit,
  onClose,
  onCreate,
  onEdit,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="habit-form-title"
      aria-describedby="habit-form-desc"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-xl backdrop:bg-zinc-950/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {open && (
        <HabitForm
          defaultColor={isEdit && initialHabit ? initialHabit.color : defaultColor}
          onCancel={onClose}
          onCreate={onCreate}
          onEdit={onEdit}
          isEdit={isEdit}
          initialHabit={initialHabit}
        />
      )}
    </dialog>
  );
}

function HabitForm({
  defaultColor,
  onCancel,
  onCreate,
  onEdit,
  isEdit,
  initialHabit,
}: Omit<Props, "open" | "onClose"> & { onCancel: () => void }) {
  const idPrefix = useId();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<HabitColor>(
    isEdit && initialHabit ? initialHabit.color : defaultColor
  );
  const [nameTouched, setNameTouched] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const error = nameError(name);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameTouched(true);
    if (error !== null) return;

    if (isEdit && onEdit) {
      onEdit({
        name: name.trim(),
        description: normalizeDescription(description),
        color,
      });
    } else {
      onCreate({
        name: name.trim(),
        description: normalizeDescription(description),
        color,
      });
    }
    setSubmitSuccess(isEdit ? "Habit updated" : "Habit saved");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 p-6" noValidate aria-live="polite" aria-atomic="true">
      <h2 id="habit-form-title" className="text-lg font-semibold">
        New habit
      </h2>
      <p id="habit-form-desc" className="sr-only">
        Add a new habit with name, description, and color.
      </p>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-name`} className="text-sm font-medium">
          Name
        </label>
        <input
          id={`${idPrefix}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => setNameTouched(true)}
          maxLength={NAME_MAX}
          aria-invalid={nameTouched && error !== null}
          aria-describedby={
            nameTouched && error !== null ? `${idPrefix}-name-error` : undefined
          }
          placeholder="Meditate"
          className={textInput}
        />
        {nameTouched && error !== null && (
          <p
            id={`${idPrefix}-name-error`}
            role="alert"
            className="text-sm text-rose-600 dark:text-rose-400"
          >
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${idPrefix}-description`}
          className="text-sm font-medium"
        >
          Description{" "}
          <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input
          id={`${idPrefix}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX}
          aria-describedby={`${idPrefix}-description-hint`}
          placeholder="Ten minutes before breakfast"
          className={textInput}
        />
        <p id={`${idPrefix}-description-hint`} className="sr-only">
          Up to {DESCRIPTION_MAX} characters.
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {HABIT_COLORS.map((option) => {
            const selected = option === color;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                aria-label={COLOR_CLASSES[option].label}
                onClick={() => setColor(option)}
                className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-white transition dark:ring-offset-zinc-900 ${
                  COLOR_CLASSES[option].fill
                } ${
                  selected
                    ? "ring-2 ring-zinc-900 dark:ring-white"
                    : "ring-1 ring-black/10 hover:scale-105 dark:ring-white/20"
                }`}
              />
            );
          })}
        </div>
      </fieldset>

      <div className="mt-1 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondaryButton} aria-label="Cancel habit form">
          Cancel
        </button>
        <button type="submit" disabled={error !== null} className={primaryButton} aria-label={submitSuccess || "Save habit"}>
          Save habit
        </button>
      </div>
    </form>
  );
}
