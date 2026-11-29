import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { JSDOM } from "jsdom";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

// Tests that seed `localStorage` must call `vi.resetModules()` and then import
// the component dynamically: `lib/useHabits.ts` caches its snapshot and
// `loaded` flag at module scope.

// Node 26 exposes an experimental `localStorage` global that is unavailable
// without `--localstorage-file`, which shadows the one jsdom installs. Replace
// it (without invoking its getter, which logs a warning) with a real jsdom
// Storage so the app and tests see a working store.
const localStorageDescriptor = Object.getOwnPropertyDescriptor(
  window,
  "localStorage",
);
if (!localStorageDescriptor || localStorageDescriptor.get) {
  const dom = new JSDOM("", { url: "http://localhost:3000" });
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: dom.window.localStorage,
  });
}

// jsdom lacks these browser APIs. Keep the stubs here so every test sees the
// same environment; individual tests can still spy on the mock functions.

if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  });
}

// Vitest 4 installs its own `URL.createObjectURL` that converts a jsdom Blob
// through Node's internal buffer API, which jsdom's Blob does not expose —
// calling it throws `Cannot read properties of undefined (reading '_buffer')`.
// Always replace it so code under test can create object URLs.
URL.createObjectURL = vi.fn(() => "blob:mock");
URL.revokeObjectURL = vi.fn();

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}

// jsdom defines `confirm` but throws when it is called.
window.confirm = vi.fn(() => true);

if (!globalThis.crypto?.randomUUID) {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    value: () => "test-uuid",
  });
}
