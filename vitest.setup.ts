import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { JSDOM } from "jsdom";
import { MotionGlobalConfig } from "motion/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

// Motion's animations do not need to be timed in tests: jsdom has no real
// animation frames to drive them, so they are applied instantly. Elements
// still reach their final state, and elements that animate out are removed
// right away.
MotionGlobalConfig.skipAnimations = true;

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

// jsdom has no Web Animations API. Animate UI's menus use it for the gliding
// item highlight and the staggered rows, so provide a stub that applies the
// last keyframe straight away and reports the animation as finished.
if (!Element.prototype.animate) {
  const applyLastKeyframe = (element: Element, keyframes: unknown): void => {
    const frames = Array.isArray(keyframes) ? keyframes : [];
    const last = frames[frames.length - 1];
    if (!last || typeof last !== "object") return;
    for (const [property, value] of Object.entries(
      last as Record<string, unknown>,
    )) {
      if (property === "offset" || property === "easing") continue;
      if (typeof value !== "string" && typeof value !== "number") continue;
      (element as HTMLElement).style.setProperty(property, String(value));
    }
  };

  Object.defineProperty(Element.prototype, "animate", {
    writable: true,
    value: function animate(
      keyframes: unknown,
      options?: { duration?: number; id?: string },
    ) {
      applyLastKeyframe(this, keyframes);
      const duration = options?.duration ?? 0;
      return {
        id: options?.id ?? "",
        playState: "finished",
        currentTime: duration,
        effect: { getComputedTiming: () => ({ endTime: duration }) },
        finished: Promise.resolve(this),
        cancel: () => {},
        finish: () => {},
        pause: () => {},
        play: () => {},
        updatePlaybackRate: () => {},
      };
    },
  });
}

if (!Element.prototype.getAnimations) {
  Object.defineProperty(Element.prototype, "getAnimations", {
    writable: true,
    value: () => [],
  });
}

// jsdom has no IntersectionObserver, and Motion's `useInView` creates one
// unconditionally. The stub reports every observed element as visible.
if (!window.IntersectionObserver) {
  class StubIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin: string = "";
    readonly thresholds: ReadonlyArray<number> = [0];

    constructor(private readonly callback: IntersectionObserverCallback) {}

    observe(target: Element): void {
      this.callback(
        [
          {
            isIntersecting: true,
            target,
            intersectionRatio: 1,
          } as IntersectionObserverEntry,
        ],
        this,
      );
    }

    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    value: StubIntersectionObserver,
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
