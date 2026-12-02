"use client";

import { useEffect, useId, useRef, useState } from "react";
import { COLOR_CLASSES, HABIT_COLORS, type HabitColor } from "@/lib/colors";
import {
  DEFAULT_CATEGORY,
  CATEGORY_MAX,
  DESCRIPTION_MAX,
  NAME_MAX,
  NOTES_MAX,
  categoryError,
  nameError,
  notesError,
  normalizeHabitInput,
} from "@/lib/habits";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { ScheduleFields } from "@/components/ScheduleFields";
import { useSettings } from "@/lib/settings";
import { formatTime } from "@/lib/schedule";
import { cn } from "cn";
import type { Habit, HabitInput, HabitSchedule } from "@/lib/types";

type Props = {
  open: boolean;
  defaultColor: HabitColor;
  onClose: () => void;
  onCreate: (input: HabitInput) => void;
  /** When true, the form is in edit mode pre-filled with the habit's current values. */
  isEdit?: boolean;
  /** The habit being edited, used only when isEdit is true. */
  initialHabit?: Habit;
  /** Categories already in use, for the datalist suggestions. */
  categories?: string[];
  /** Every habit, so the schedule can warn about clashing times. */
  habits?: readonly Habit[];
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
  habits,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // No-op: shadcn Dialog handles open/close, focus trapping, and restoration
    // internally via `open`/`onOpenChange`. Kept for lifecycle parity.
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={onClose}
      modal
    >
      {open && (
        <DialogContent
          ref={dialogRef}
          aria-labelledby="habit-form-title"
          aria-describedby="habit-form-desc"
          className="m-auto w-[min(28rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-xl backdrop:bg-zinc-950/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <HabitForm
            defaultColor={isEdit && initialHabit ? initialHabit.color : defaultColor}
            onCancel={onClose}
            onCreate={onCreate}
            onEdit={onEdit}
            isEdit={isEdit}
            initialHabit={initialHabit}
            habits={habits ?? []}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}

function HabitForm({
  defaultColor,
  onCancel,
  onCreate,
  onEdit,
  isEdit,
  initialHabit,
  categories,
  habits,
}: Omit<Props, "open" | "onClose"> & { onCancel: () => void }) {
  const idPrefix = useId();
  const { settings } = useSettings();
  const [name, setName] = useState(
    isEdit && initialHabit ? initialHabit.name : "",
  );
  const [description, setDescription] = useState(
    isEdit && initialHabit && initialHabit.description !== null
      ? initialHabit.description
      : "",
  );
  const [category, setCategory] = useState(
    isEdit && initialHabit ? initialHabit.category : DEFAULT_CATEGORY,
  );
  const [color, setColor] = useState<HabitColor>(
    isEdit && initialHabit ? initialHabit.color : defaultColor
  );
  const [schedule, setSchedule] = useState<HabitSchedule | null>(
    isEdit && initialHabit ? initialHabit.schedule : null,
  );
  const [notes, setNotes] = useState(
    isEdit && initialHabit && initialHabit.notes !== null
      ? initialHabit.notes
      : "",
  );
  const [timeValid, setTimeValid] = useState(true);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [nameTouched, setNameTouched] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const error = nameError(name);
  const categoryErrorMessage = categoryTouched ? categoryError(category) : null;
  const notesErrorMessage = notesError(notes);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameTouched(true);
    setCategoryTouched(true);
    if (error !== null || categoryErrorMessage !== null) return;

    // A habit may only be saved with a time it can actually read.
    if (schedule !== null && !timeValid) {
      // The time field already explains what is wrong with what was typed.
      return;
    }
    if (schedule !== null && schedule.time === "") {
      setScheduleError(
        `Enter a start time, like ${formatTime(7 * 60 + 30, settings.timeFormat)}.`,
      );
      return;
    }
    if (notesErrorMessage !== null) return;
    setScheduleError(null);

    const input = normalizeHabitInput({
      name,
      description,
      category,
      color,
      schedule,
      notes,
    });

    if (isEdit && onEdit) {
      onEdit(input);
    } else {
      onCreate(input);
    }
    setSubmitSuccess(isEdit ? "Habit updated" : "Habit saved");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 p-6" noValidate aria-live="polite" aria-atomic="true">
      <div className="flex flex-col gap-2">
        <DialogTitle id="habit-form-title" className="text-lg font-semibold">
          {isEdit ? "Edit habit" : "New habit"}
        </DialogTitle>
        <DialogDescription id="habit-form-desc" className="sr-only">
          Add a new habit with name, description, category, and color.
        </DialogDescription>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-name`} className="text-sm font-medium">
          Name
        </label>
        <Input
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
        <Input
          id={`${idPrefix}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX}
          aria-describedby={`${idPrefix}-description-hint`}
          placeholder="Ten minutes before breakfast"
        />
        <p id={`${idPrefix}-description-hint`} className="sr-only">
          Up to {DESCRIPTION_MAX} characters.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${idPrefix}-notes`}
          className="text-sm font-medium"
        >
          Notes{" "}
          <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          id={`${idPrefix}-notes`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={NOTES_MAX}
          className="h-24 w-full min-w-0 rounded-lg border border-zinc-300 bg-transparent px-2.5 py-1.5 text-base transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-100 dark:focus-visible:border-ring dark:focus-visible:ring-ring/50"
          aria-invalid={notesErrorMessage !== null}
          aria-describedby={
            notesErrorMessage !== null ? `${idPrefix}-notes-error` : `${idPrefix}-notes-hint`
          }
          placeholder="Jot down anything you want to remember about this habit"
        />
        {notesErrorMessage !== null && (
          <p
            id={`${idPrefix}-notes-error`}
            role="alert"
            className="text-sm text-rose-600 dark:text-rose-400"
          >
            {notesErrorMessage}
          </p>
        )}
        <p id={`${idPrefix}-notes-hint`} className="sr-only">
          Optional. Up to {NOTES_MAX} characters.
        </p>
      </div>

      <Field data-invalid={categoryErrorMessage !== null}>
        <FieldLabel htmlFor={`${idPrefix}-category`}>
          Category
          <span className="font-normal text-zinc-500">(optional)</span>
        </FieldLabel>
        <Input
          id={`${idPrefix}-category`}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          onBlur={() => setCategoryTouched(true)}
          maxLength={CATEGORY_MAX}
          list={`${idPrefix}-category-list`}
          aria-invalid={categoryErrorMessage !== null}
          aria-describedby={
            categoryErrorMessage !== null
              ? `${idPrefix}-category-error`
              : `${idPrefix}-category-hint`
          }
          placeholder="General"
        />
        <datalist id={`${idPrefix}-category-list`}>
          {categories?.map((cat) => (
            <option key={cat} value={cat} />
          ))}
        </datalist>
        {categoryErrorMessage !== null && (
          <FieldError>{categoryErrorMessage}</FieldError>
        )}
        <p id={`${idPrefix}-category-hint`} className="sr-only">
          Optional. Defaults to General. Up to {CATEGORY_MAX} characters.
        </p>
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {HABIT_COLORS.map((option) => {
            const selected = option === color;
            return (
              <Button
                key={option}
                type="button"
                variant="ghost"
                size="icon"
                aria-pressed={selected}
                aria-label={COLOR_CLASSES[option].label}
                onClick={() => setColor(option)}
                /* Set inline so the swatch always shows the habit colour: a
                   `bg-habit-*` utility alone loses to the button variant's
                   own background (and its `dark:` counterpart) in dark mode. */
                style={{ backgroundColor: COLOR_CLASSES[option].color }}
                className={cn(
                  "rounded-full ring-offset-2 ring-offset-white transition dark:ring-offset-zinc-900",
                  selected
                    ? "ring-2 ring-zinc-900 dark:ring-white"
                    : "ring-1 ring-black/10 hover:scale-105 dark:ring-white/20",
                )}
              />
            );
          })}
        </div>
      </fieldset>

      <ScheduleFields
        idPrefix={idPrefix}
        habits={habits ?? []}
        habitId={initialHabit?.id}
        schedule={schedule}
        accentColor={color}
        onScheduleChange={setSchedule}
        onTimeValidityChange={setTimeValid}
      />

      {scheduleError !== null && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {scheduleError}
        </p>
      )}

      <div className="mt-1 flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          aria-label="Cancel habit form"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={error !== null}
          aria-label={submitSuccess || "Save habit"}
          className="text-zinc-950"
          style={{ backgroundColor: COLOR_CLASSES[color].color }}
        >
          Save habit
        </Button>
      </div>
    </form>
  );
}
