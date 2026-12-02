"use client";

import { useSyncExternalStore } from "react";
import type { TimeFormat } from "@/lib/types";

export type AppSettings = {
  /** How times are shown and typed across the app. */
  timeFormat: TimeFormat;
  /** How many minutes before a habit's time its reminder fires. */
  notificationLeadMinutes: number;
  /**
   * In the table view, clearing a row or column name removes that row or
   * column. Turning this off keeps the row and restores its default name.
   */
  removeEmptyGridLabels: boolean;
};

export const SETTINGS_KEY = "habit-tracker.settings";

export const DEFAULT_SETTINGS: AppSettings = {
  timeFormat: "12h",
  notificationLeadMinutes: 10,
  removeEmptyGridLabels: true,
};

/** Lead times the user can pick between, in minutes. */
export const NOTIFICATION_LEAD_OPTIONS = [5, 10, 15] as const;

export type NotificationLead = (typeof NOTIFICATION_LEAD_OPTIONS)[number];

function isLeadOption(value: unknown): value is NotificationLead {
  return (
    typeof value === "number" &&
    (NOTIFICATION_LEAD_OPTIONS as readonly number[]).includes(value)
  );
}

/**
 * Reads settings out of an untrusted stored value, falling back to the
 * defaults for anything missing or malformed.
 */
export function parseSettings(raw: string | null): AppSettings {
  if (raw === null) return DEFAULT_SETTINGS;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }

  if (typeof parsed !== "object" || parsed === null) return DEFAULT_SETTINGS;
  const record = parsed as Record<string, unknown>;

  return {
    timeFormat: record.timeFormat === "24h" ? "24h" : "12h",
    notificationLeadMinutes: isLeadOption(record.notificationLeadMinutes)
      ? record.notificationLeadMinutes
      : DEFAULT_SETTINGS.notificationLeadMinutes,
    // Only an explicit `false` turns removal off, so older stored values
    // (which lack the field) keep the default behaviour.
    removeEmptyGridLabels: record.removeEmptyGridLabels !== false,
  };
}

type Snapshot = {
  settings: AppSettings;
  /** True when the browser refused the last write. */
  storageWarning: boolean;
};

const SERVER_SNAPSHOT: Snapshot = {
  settings: DEFAULT_SETTINGS,
  storageWarning: false,
};

let snapshot: Snapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

/** Test-only: reset the store singleton so the next read re-reads localStorage. */
export function __resetForTests(): void {
  snapshot = SERVER_SNAPSHOT;
  loaded = false;
  listeners.clear();
}

function loadOnce(): void {
  if (loaded) return;
  loaded = true;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    raw = null;
  }

  snapshot = { settings: parseSettings(raw), storageWarning: false };
}

function subscribe(listener: () => void): () => void {
  loadOnce();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Snapshot {
  return snapshot;
}

function getServerSnapshot(): Snapshot {
  return SERVER_SNAPSHOT;
}

function commit(settings: AppSettings): void {
  let saved = true;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    saved = false;
  }

  snapshot = { settings, storageWarning: !saved };
  for (const listener of listeners) listener();
}

/**
 * The app's scheduling preferences. Time format and reminder lead time are
 * app-wide, so they live beside the habits rather than inside them.
 */
export function useSettings() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setTimeFormat(timeFormat: TimeFormat): void {
    if (timeFormat === snapshot.settings.timeFormat) return;
    commit({ ...snapshot.settings, timeFormat });
  }

  function setNotificationLeadMinutes(notificationLeadMinutes: number): void {
    if (
      notificationLeadMinutes === snapshot.settings.notificationLeadMinutes
    ) {
      return;
    }
    commit({ ...snapshot.settings, notificationLeadMinutes });
  }

  function setRemoveEmptyGridLabels(removeEmptyGridLabels: boolean): void {
    if (removeEmptyGridLabels === snapshot.settings.removeEmptyGridLabels) {
      return;
    }
    commit({ ...snapshot.settings, removeEmptyGridLabels });
  }

  return {
    settings: state.settings,
    storageWarning: state.storageWarning,
    setTimeFormat,
    setNotificationLeadMinutes,
    setRemoveEmptyGridLabels,
  };
}
