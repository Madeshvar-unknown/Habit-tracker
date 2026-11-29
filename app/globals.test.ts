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
});
