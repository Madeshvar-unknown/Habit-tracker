import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  backupFileName,
  downloadBackup,
  parseBackup,
  serializeBackup,
} from "@/lib/backup";
import type { Habit } from "@/lib/types";

const HABIT: Habit = {
  id: "habit-1",
  name: "Read",
  description: null,
  category: "Health",
  color: "sky",
  createdAt: "2026-01-01",
  completions: ["2026-01-02"],
  schedule: null,
  notes: null,
};

describe("serializeBackup", () => {
  it("produces a valid v3 envelope pretty-printed with 2 spaces", () => {
    const raw = serializeBackup([HABIT]);
    expect(raw).toContain('"version": 3');
    expect(raw).toContain('"habits"');
    expect(JSON.parse(raw)).toEqual({
      version: 3,
      habits: [HABIT],
    });
    // Pretty-printed: keys are on their own lines after `{`.
    expect(raw).toMatch(/^\{\n  "version":/);
  });

  it("produces a valid empty envelope with zero habits", () => {
    const raw = serializeBackup([]);
    expect(JSON.parse(raw)).toEqual({ version: 3, habits: [] });
  });
});

describe("backupFileName", () => {
  it("names the file for the given day", () => {
    expect(backupFileName("2026-01-15")).toBe("habits-backup-2026-01-15.json");
  });
});

describe("parseBackup", () => {
  it("round-trips a valid v3 backup", () => {
    const raw = serializeBackup([HABIT]);
    const result = parseBackup(raw);
    expect(result.error).toBeNull();
    expect(result.habits).toEqual([HABIT]);
    expect(result.skipped).toBe(0);
  });

  it("rejects payloads over 1 MB before parsing", () => {
    const oversized = "a".repeat(1_000_001);
    const result = parseBackup(oversized);
    expect(result.error).not.toBeNull();
    expect(result.habits).toEqual([]);
    expect(result.skipped).toBe(0);
  });

  it("rejects non-backup JSON with an error", () => {
    const result = parseBackup(JSON.stringify({ version: 4, habits: [] }));
    expect(result.error).not.toBeNull();
    expect(result.habits).toEqual([]);
  });

  it("skips invalid records and counts them", () => {
    const raw = JSON.stringify({
      version: 2,
      habits: [
        { ...HABIT, id: "bad", color: "not-a-colour" },
        { ...HABIT, id: "good" },
      ],
    });
    const result = parseBackup(raw);
    expect(result.error).toBeNull();
    expect(result.habits.map((h) => h.id)).toEqual(["good"]);
    expect(result.skipped).toBe(1);
  });

  it("salvages completions as unique, valid ISO days in order", () => {
    const raw = JSON.stringify({
      version: 2,
      habits: [
        {
          ...HABIT,
          completions: ["2026-01-03", "bad", "2026-01-01", "2026-01-03", "2026-01-02"],
        },
      ],
    });
    expect(parseBackup(raw).habits[0].completions).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
  });

  it("defaults a blank v2 category to General", () => {
    const raw = JSON.stringify({ version: 2, habits: [{ ...HABIT, category: "   " }] });
    expect(parseBackup(raw).habits[0].category).toBe("General");
  });
});

describe("downloadBackup", () => {
  let originalCreateObjectURL: typeof URL.createObjectURL;
  let originalRevokeObjectURL: typeof URL.revokeObjectURL;

  beforeEach(() => {
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => "blob:mock");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it("creates and revokes an object URL and triggers a download anchor", () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click");

    const originalAppendChild = document.body.appendChild.bind(document.body);
    const captured: { anchor: HTMLAnchorElement | null } = { anchor: null };
    document.body.appendChild = ((node: Node) => {
      if (node instanceof HTMLAnchorElement) captured.anchor = node;
      return originalAppendChild(node);
    }) as typeof document.body.appendChild;

    const result = downloadBackup([HABIT], "2026-01-15");

    expect(result).toBe(true);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(captured.anchor?.download).toBe("habits-backup-2026-01-15.json");
    expect(captured.anchor?.href).toBe("blob:mock");

    clickSpy.mockRestore();
    document.body.appendChild = originalAppendChild;
  });

  it("does not throw when the browser refuses the object URL", () => {
    URL.createObjectURL = vi.fn(() => {
      throw new Error("object URLs are blocked");
    });

    expect(() => downloadBackup([HABIT], "2026-01-15")).not.toThrow();
    expect(downloadBackup([HABIT], "2026-01-15")).toBe(false);
  });

  it("leaves no anchor behind when the download fails", () => {
    URL.createObjectURL = vi.fn(() => {
      throw new Error("object URLs are blocked");
    });

    downloadBackup([HABIT], "2026-01-15");

    expect(document.querySelectorAll("a[download]")).toHaveLength(0);
  });
});
