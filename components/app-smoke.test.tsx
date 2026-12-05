import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY } from "@/lib/storage";
import { __resetForTests } from "@/lib/useHabits";
import { ThemeProvider } from "@/components/ThemeProvider";

/**
 * Drives every interactive path in the app and fails if any of them logs an
 * error or throws.
 *
 * The existing suites assert behaviour one feature at a time, which meant a
 * component could render fine and still blow up when actually opened — the
 * Base UI `MenuGroupContext` crash was reachable only by opening the theme
 * dropdown. This test opens everything.
 */

/**
 * `next-themes` renders its pre-paint theme script inline. React warns about
 * a `<script>` inside a component only when it is created on the client, so
 * this appears here but not in the browser: the page is server-rendered and
 * hydrated, and hydration produces no warning. Verified against the real
 * server output — see the hydration check in the commit message.
 */
const BENIGN_CLIENT_ONLY_SCRIPT_WARNING =
  "Encountered a script tag while rendering React component";

function isBenign(message: string): boolean {
  return message.includes(BENIGN_CLIENT_ONLY_SCRIPT_WARNING);
}

let captured: string[] = [];
let originalError: typeof console.error;
let originalWarn: typeof console.warn;

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
  __resetForTests();
  captured = [];
  originalError = console.error;
  originalWarn = console.warn;
  console.error = (...args: unknown[]) => {
    captured.push(`console.error: ${args.map(String).join(" ")}`);
  };
  console.warn = (...args: unknown[]) => {
    captured.push(`console.warn: ${args.map(String).join(" ")}`);
  };
});

afterEach(() => {
  console.error = originalError;
  console.warn = originalWarn;
  vi.restoreAllMocks();
});

async function renderApp() {
  const mod = await import("@/components/HabitTracker");
  const HabitTracker = mod.default as React.ComponentType;
  return render(
    <ThemeProvider>
      <HabitTracker />
    </ThemeProvider>,
  );
}

async function openThemeMenu() {
  await userEvent.click(
    screen.getByRole("button", { name: "Theme & accent" }),
  );
}

describe("app smoke test", () => {
  // This drives the whole app end to end, so it needs more than the default
  // five seconds once the suite runs several files in parallel.
  it("runs every interactive path without logging an error", async () => {
    await renderApp();

    // --- create a habit through the dialog, picking a colour ---
    await userEvent.click(
      screen.getByRole("button", { name: "Add your first habit" }),
    );
    await screen.findByLabelText("Name");
    await userEvent.type(screen.getByLabelText("Name"), "Meditate");
    await userEvent.click(screen.getByRole("button", { name: "Violet" }));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));
    const meditateTitles = await screen.findAllByText("Meditate");
    expect(
      meditateTitles.some((el) => el.closest("article")),
    ).toBe(true);

    // --- check in for today ---
    await userEvent.click(
      screen.getByRole("button", { name: /check in Meditate/ }),
    );

    // --- edit the habit ---
    await userEvent.click(
      screen.getByRole("button", { name: "Edit habit Meditate" }),
    );
    await screen.findByText("Edit habit");
    await userEvent.click(screen.getByRole("button", { name: "Amber" }));
    await userEvent.click(screen.getByRole("button", { name: "Save habit" }));

    // --- every theme mode and every accent ---
    for (const mode of ["Dark Mode", "Light Mode", "System"]) {
      await openThemeMenu();
      await userEvent.click(await screen.findByText(mode));
    }
    for (const accent of ["Emerald", "Violet", "Amber / Sunset", "Ocean Blue"]) {
      await openThemeMenu();
      await userEvent.click(await screen.findByText(accent));
    }

    // --- heatmap tooltip ---
    const cells = document.querySelectorAll(".grid.grid-cols-7.gap-2 button");
    expect(cells.length).toBeGreaterThan(0);
    await userEvent.click(cells[0]);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    // --- export from the settings dialog ---
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Export JSON" }),
    );
    // The export must complete cleanly: no failure alert, no thrown error.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    // --- delete asks first, then removes ---
    await userEvent.click(
      screen.getByRole("button", { name: /Delete habit Meditate/ }),
    );
    const confirmDialog = await screen.findByRole("alertdialog");
    expect(
      within(confirmDialog).getByText(/permanently removed/),
    ).toBeInTheDocument();
    await userEvent.click(
      within(confirmDialog).getByRole("button", { name: "Delete habit" }),
    );
    await waitFor(() => {
      expect(screen.queryByText("Meditate")).not.toBeInTheDocument();
    });

    // --- the store is still a valid v3 envelope ---
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string).version).toBe(3);

    const unexpected = captured.filter((m) => !isBenign(m));
    expect(unexpected).toEqual([]);
  }, 20_000);

  it("surfaces an export failure instead of leaving an unhandled error", async () => {
    await renderApp();

    const originalCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = vi.fn(() => {
      throw new Error("object URLs are blocked");
    });

    try {
      await userEvent.click(screen.getByRole("button", { name: "Settings" }));
      await userEvent.click(
        await screen.findByRole("button", { name: "Export JSON" }),
      );
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Could not export the backup file.",
      );
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
    }

    const unexpected = captured.filter((m) => !isBenign(m));
    expect(unexpected).toEqual([]);
  });
});
