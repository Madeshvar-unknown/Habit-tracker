import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  NOTIFICATION_LEAD_OPTIONS,
  SETTINGS_KEY,
  __resetForTests,
  parseSettings,
  useSettings,
} from "@/lib/settings";

beforeEach(() => {
  window.localStorage.clear();
  __resetForTests();
});

describe("parseSettings", () => {
  it("falls back to the defaults when there is nothing stored", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back to the defaults for unreadable values", () => {
    expect(parseSettings("not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("null")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("42")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("[]")).toEqual(DEFAULT_SETTINGS);
  });

  it("reads a stored value", () => {
    expect(
      parseSettings(
        JSON.stringify({ timeFormat: "24h", notificationLeadMinutes: 15 }),
      ),
    ).toEqual({ timeFormat: "24h", notificationLeadMinutes: 15 });
  });

  it("falls back for an unknown time format or lead time", () => {
    expect(
      parseSettings(
        JSON.stringify({ timeFormat: "36h", notificationLeadMinutes: 42 }),
      ),
    ).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps the parts of a stored value that are usable", () => {
    expect(
      parseSettings(
        JSON.stringify({ timeFormat: "24h", notificationLeadMinutes: 42 }),
      ),
    ).toEqual({ timeFormat: "24h", notificationLeadMinutes: 10 });
  });
});

describe("useSettings", () => {
  it("starts from the defaults when nothing is stored", () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it("reads the stored settings", () => {
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ timeFormat: "24h", notificationLeadMinutes: 5 }),
    );

    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual({
      timeFormat: "24h",
      notificationLeadMinutes: 5,
    });
  });

  it("saves a changed time format", () => {
    const { result } = renderHook(() => useSettings());

    act(() => result.current.setTimeFormat("24h"));

    expect(result.current.settings.timeFormat).toBe("24h");
    expect(
      JSON.parse(window.localStorage.getItem(SETTINGS_KEY) as string).timeFormat,
    ).toBe("24h");
  });

  it("saves a changed lead time", () => {
    const { result } = renderHook(() => useSettings());

    act(() => result.current.setNotificationLeadMinutes(15));

    expect(result.current.settings.notificationLeadMinutes).toBe(15);
    expect(
      JSON.parse(window.localStorage.getItem(SETTINGS_KEY) as string)
        .notificationLeadMinutes,
    ).toBe(15);
  });

  it("offers the three lead times", () => {
    expect([...NOTIFICATION_LEAD_OPTIONS]).toEqual([5, 10, 15]);
  });
});
