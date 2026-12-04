import { beforeEach, describe, expect, it } from "vitest";
import {
  CORRUPT_STORAGE_KEY,
  STORAGE_KEY,
  loadHabits,
  parseEnvelope,
  saveHabits,
  serializeEnvelope,
} from "@/lib/storage";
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

function envelope(version: number, habits: unknown[]): string {
  return JSON.stringify({ version, habits });
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("parseEnvelope", () => {
  it("migrates version 1 habits to the General category", () => {
    const raw = envelope(1, [
      {
        id: "habit-1",
        name: "Read",
        description: "Ten pages",
        color: "sky",
        createdAt: "2026-01-01",
        completions: ["2026-01-02"],
      },
    ]);

    expect(parseEnvelope(raw)).toEqual({
      habits: [
        {
          id: "habit-1",
          name: "Read",
          description: "Ten pages",
          category: "General",
          color: "sky",
          createdAt: "2026-01-01",
          completions: ["2026-01-02"],
          schedule: null,
          notes: null,
        },
      ],
      skipped: 0,
      unreadable: false,
    });
  });

  it("round-trips a version 3 envelope", () => {
    const raw = JSON.stringify(serializeEnvelope([HABIT]));

    expect(parseEnvelope(raw)).toEqual({
      habits: [HABIT],
      skipped: 0,
      unreadable: false,
    });
  });

  it("loads a version 2 habit without a schedule", () => {
    const raw = envelope(2, [
      {
        id: "habit-1",
        name: "Read",
        description: null,
        category: "Health",
        color: "sky",
        createdAt: "2026-01-01",
        completions: [],
      },
    ]);

    expect(parseEnvelope(raw).habits[0].schedule).toBeNull();
  });

  it("keeps the schedule of a version 3 habit", () => {
    const raw = envelope(3, [
      { ...HABIT, schedule: { time: "07:30", days: [1, 3] } },
    ]);

    expect(parseEnvelope(raw).habits[0].schedule).toEqual({
      time: "07:30",
      days: [1, 3],
    });
  });

  it("drops a malformed schedule but keeps the habit", () => {
    const raw = envelope(3, [
      { ...HABIT, schedule: { time: "half past seven", days: [1] } },
    ]);

    const result = parseEnvelope(raw);
    expect(result.habits[0].schedule).toBeNull();
    expect(result.skipped).toBe(0);
  });

  it.each(["<br>", "<br/>", "<br />", "  <br>  "])(
    "drops schedule time that is only HTML markup: %s",
    (rawTime) => {
      const raw = envelope(3, [
        { ...HABIT, schedule: { time: rawTime, days: [1] } },
      ]);

      const result = parseEnvelope(raw);
      expect(result.habits[0].schedule).toBeNull();
      expect(result.skipped).toBe(0);
    },
  );

  it.each([
    ["07:30<br>", "07:30"],
    ["<strong>07:30</strong>", "07:30"],
  ])(
    "keeps a valid schedule time after stripping HTML: %s",
    (rawTime, expectedTime) => {
      const raw = envelope(3, [
        { ...HABIT, schedule: { time: rawTime, days: [1] } },
      ]);

      const result = parseEnvelope(raw);
      expect(result.habits[0].schedule).toEqual({
        time: expectedTime,
        days: [1],
      });
      expect(result.skipped).toBe(0);
    },
  );

  it("strips HTML tags from notes on load", () => {
    const raw = envelope(3, [
      { ...HABIT, notes: "Line one<br>Line two<br/>Done" },
    ]);

    const result = parseEnvelope(raw);
    expect(result.habits[0].notes).toBe("Line oneLine twoDone");
  });

  it.each([
    ["invalid JSON", "not json"],
    ["a non-object", JSON.stringify(null)],
    ["a missing version", JSON.stringify({ habits: [] })],
    ["an unknown version", envelope(4, [])],
    ["a non-array habits field", JSON.stringify({ version: 2, habits: {} })],
  ])("rejects %s", (_label, raw) => {
    expect(parseEnvelope(raw)).toEqual({
      habits: [],
      skipped: 0,
      unreadable: true,
    });
  });

  it("keeps the first record for duplicate ids and counts the rest as skipped", () => {
    const raw = envelope(2, [
      { ...HABIT, name: "First" },
      { ...HABIT, name: "Second" },
    ]);

    const result = parseEnvelope(raw);
    expect(result.habits.map((habit) => habit.name)).toEqual(["First"]);
    expect(result.skipped).toBe(1);
  });

  it("skips damaged records while keeping valid ones", () => {
    const raw = envelope(2, [
      { ...HABIT, id: "bad", color: "not-a-colour" },
      { ...HABIT, id: "good" },
    ]);

    const result = parseEnvelope(raw);
    expect(result.habits.map((habit) => habit.id)).toEqual(["good"]);
    expect(result.skipped).toBe(1);
    expect(result.unreadable).toBe(false);
  });

  it("salvages completions as unique, valid ISO days in order", () => {
    const raw = envelope(2, [
      {
        ...HABIT,
        completions: [
          "2026-01-03",
          "bad",
          "2026-01-01",
          "2026-01-03",
          "2026-01-02",
        ],
      },
    ]);

    expect(parseEnvelope(raw).habits[0].completions).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
  });

  it("defaults a blank version 2 category to General", () => {
    const raw = envelope(2, [{ ...HABIT, category: "   " }]);

    expect(parseEnvelope(raw).habits[0].category).toBe("General");
  });

  it("skips a version 2 record whose category is too long", () => {
    const raw = envelope(2, [
      { ...HABIT, id: "long", category: "a".repeat(31) },
      { ...HABIT, id: "ok" },
    ]);

    const result = parseEnvelope(raw);
    expect(result.habits.map((habit) => habit.id)).toEqual(["ok"]);
    expect(result.skipped).toBe(1);
  });
});

describe("loadHabits", () => {
  it("loads migrated version 1 data without flagging corruption", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      envelope(1, [
        {
          id: "habit-1",
          name: "Read",
          description: null,
          color: "sky",
          createdAt: "2026-01-01",
          completions: [],
        },
      ]),
    );

    const result = loadHabits();
    expect(result.isCorrupted).toBe(false);
    expect(result.habits[0].category).toBe("General");
  });

  it("backs up an unreadable store and reports corruption", () => {
    window.localStorage.setItem(STORAGE_KEY, "not json");

    expect(loadHabits()).toEqual({ habits: [], isCorrupted: true });

    const keys: (string | null)[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      keys.push(window.localStorage.key(index));
    }
    expect(
      keys.some((key) => key?.startsWith(`${CORRUPT_STORAGE_KEY}.`)),
    ).toBe(true);
  });

  it("returns an empty, uncorrupted list when nothing is stored", () => {
    expect(loadHabits()).toEqual({ habits: [], isCorrupted: false });
  });
});

describe("saveHabits", () => {
  it("writes the current version 3 envelope to the existing storage key", () => {
    expect(saveHabits([HABIT])).toBe(true);

    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string)).toEqual({ version: 3, habits: [HABIT] });
  });
});
