import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TimePicker } from "@/components/TimePicker";

function ControlledTimePicker({
  initialValue,
  onChange,
}: {
  initialValue: string;
  onChange: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <TimePicker
      id="time"
      value={value}
      accentColor="#0ea5e9"
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

function giveHoursWheelLayout(): void {
  const hours = screen.getByRole("listbox", { name: "Hours" });

  Object.defineProperty(hours, "clientHeight", {
    configurable: true,
    value: 120,
  });
  Object.defineProperty(hours, "scrollTop", {
    configurable: true,
    writable: true,
    value: 0,
  });

  within(hours)
    .getAllByRole("option")
    .forEach((option, index) => {
      Object.defineProperty(option, "offsetHeight", {
        configurable: true,
        value: 36,
      });
      Object.defineProperty(option, "offsetTop", {
        configurable: true,
        value: 68 + index * 36,
      });
    });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("TimePicker", () => {
  it("updates the canonical time when a wheel is scrolled", async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<ControlledTimePicker initialValue="07:30" onChange={onChange} />);
    giveHoursWheelLayout();

    const hours = screen.getByRole("listbox", { name: "Hours" });
    fireEvent.wheel(hours, { deltaY: 36 });
    hours.scrollTop = 278;
    fireEvent.scroll(hours);

    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    expect(onChange).toHaveBeenCalledWith("08:30");
  });

  it("does not choose a time before the user interacts with a wheel", async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<ControlledTimePicker initialValue="" onChange={onChange} />);

    await act(async () => {
      vi.advanceTimersByTime(250);
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("supports keyboard selection on the hour wheel", async () => {
    const onChange = vi.fn();
    render(<ControlledTimePicker initialValue="07:30" onChange={onChange} />);

    const hours = screen.getByRole("listbox", { name: "Hours" });
    hours.focus();
    await userEvent.keyboard("{ArrowDown}");

    expect(onChange).toHaveBeenCalledWith("08:30");
    expect(hours).toHaveAttribute(
      "aria-activedescendant",
      "time-hours-7",
    );
  });
});
