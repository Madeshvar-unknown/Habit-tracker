import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");

/**
 * `next-themes` writes a `light` / `dark` class on `<html>`. jsdom does not
 * evaluate Tailwind, so no component test can catch a mismatch between the
 * class the switcher sets and the selector the stylesheet reacts to. These
 * assertions keep the two in sync.
 */
describe("globals.css theme contract", () => {
  it("drives Tailwind's dark variant from the class, not the OS query", () => {
    expect(css).toMatch(/@custom-variant\s+dark\s*\(/);
    expect(css).not.toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
  });

  it("defines the dark tokens on a .dark class", () => {
    expect(css).toMatch(/^\.dark\s*\{/m);
    expect(css).toMatch(/^\.dark\s*\{[\s\S]*?--background:/m);
    expect(css).toMatch(/^\.dark\s*\{[\s\S]*?--foreground:/m);
  });

  it("keeps the accent tokens in the root and dark blocks", () => {
    expect(css).toMatch(/^\s*--primary:/m);
    expect(css).toMatch(/^\s*--ring:/m);
  });

  it("keeps the today band in the tone of its own theme", () => {
    const light = css.slice(css.indexOf(":root {"), css.indexOf("@theme inline"));
    const dark = css.slice(css.indexOf(".dark {"));
    const bandOf = (block: string) =>
      /--band:\s*#([0-9a-f]{6})/i.exec(block)?.[1];
    const lightBand = bandOf(light);
    const darkBand = bandOf(dark);

    expect(lightBand).toBeDefined();
    expect(darkBand).toBeDefined();

    // The band follows the theme: paper in light mode, carbon in dark mode.
    // A black band in light mode is the bug this guards against.
    const luma = (hex: string) => {
      const channels = [0, 2, 4].map((offset) =>
        parseInt(hex.slice(offset, offset + 2), 16) / 255,
      );
      return (
        0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
      );
    };
    expect(luma(lightBand as string)).toBeGreaterThan(0.8);
    expect(luma(darkBand as string)).toBeLessThan(0.2);
  });
});
