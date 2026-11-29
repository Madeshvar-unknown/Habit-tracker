import { render, screen } from "@testing-library/react";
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
});
