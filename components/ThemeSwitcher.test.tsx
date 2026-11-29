import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const THEME_KEY = "habit-tracker.theme";

function renderSwitcher() {
  return render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  );
}

async function choose(label: string) {
  await userEvent.click(screen.getByRole("button", { name: "Theme & accent" }));
  await userEvent.click(await screen.findByText(label));
}

describe("ThemeSwitcher", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.removeAttribute("style");
  });

  it("switches to dark mode by adding the `dark` class to <html>", async () => {
    renderSwitcher();

    await choose("Dark Mode");

    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
    });
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");
  });

  it("switches back to light mode and drops the `dark` class", async () => {
    renderSwitcher();

    await choose("Dark Mode");
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
    });

    await choose("Light Mode");

    await waitFor(() => {
      expect(document.documentElement.classList.contains("light")).toBe(true);
    });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("resolves System to the OS preference", async () => {
    // The jsdom `matchMedia` stub reports `matches: false` for every query.
    renderSwitcher();

    await choose("System");

    await waitFor(() => {
      expect(document.documentElement.classList.contains("light")).toBe(true);
    });
    expect(window.localStorage.getItem(THEME_KEY)).toBe("system");
  });
});
