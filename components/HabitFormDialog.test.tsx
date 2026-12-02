import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import HabitFormDialog from "@/components/HabitFormDialog";
import { COLOR_CLASSES, HABIT_COLORS } from "@/lib/colors";

function renderDialog() {
  return render(
    <HabitFormDialog
      open
      defaultColor="emerald"
      onClose={() => {}}
      onCreate={() => {}}
    />,
  );
}

describe("HabitFormDialog colour swatches", () => {
  it("renders every swatch with its habit colour visible", () => {
    renderDialog();

    for (const option of HABIT_COLORS) {
      const swatch = screen.getByRole("button", {
        name: COLOR_CLASSES[option].label,
      });
      // The colour is set inline, so no utility class can override it in
      // either theme — the previous `bg-habit-*` class lost to the button
      // variant's own background in dark mode.
      expect(swatch).toHaveStyle(
        `background-color: ${COLOR_CLASSES[option].color}`,
      );
    }
  });

  it("marks the selected swatch as pressed", () => {
    renderDialog();

    const emerald = screen.getByRole("button", { name: "Emerald" });
    const violet = screen.getByRole("button", { name: "Violet" });

    expect(emerald).toHaveAttribute("aria-pressed", "true");
    expect(violet).toHaveAttribute("aria-pressed", "false");
  });

  it("updates active form controls when the selected colour changes", async () => {
    renderDialog();

    const violet = COLOR_CLASSES.violet.color;
    await userEvent.click(screen.getByRole("button", { name: "Violet" }));
    await userEvent.click(screen.getByLabelText("Set a start time"));

    expect(screen.getByLabelText("Set a start time")).toHaveStyle(
      `accent-color: ${violet}`,
    );
    expect(screen.getByRole("button", { name: "Every day" })).toHaveStyle(
      `background-color: ${violet}`,
    );
    expect(screen.getByRole("button", { name: "Save habit" })).toHaveStyle(
      `background-color: ${violet}`,
    );

    const hours = screen.getByRole("listbox", { name: "Hours" });
    const selectedHour = hours.querySelector('[aria-selected="true"]');
    expect(selectedHour).toHaveStyle(`background-color: ${violet}`);

    const minutes = screen.getByRole("listbox", { name: "Minutes" });
    const selectedMinute = minutes.querySelector('[aria-selected="true"]');
    expect(selectedMinute).toHaveStyle(`background-color: ${violet}`);
    expect(screen.getByRole("button", { name: "AM" })).toHaveStyle(
      `background-color: ${violet}`,
    );
  });
});
