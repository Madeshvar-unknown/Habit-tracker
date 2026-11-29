import { describe, expect, it } from "vitest";
import {
  CATEGORY_MAX,
  DEFAULT_CATEGORY,
  categoryError,
  normalizeCategory,
} from "@/lib/habits";

describe("category helpers", () => {
  it("trims categories and defaults blank ones", () => {
    expect(normalizeCategory("  Health  ")).toBe("Health");
    expect(normalizeCategory("")).toBe(DEFAULT_CATEGORY);
    expect(normalizeCategory("   ")).toBe(DEFAULT_CATEGORY);
  });

  it("allows blank categories and rejects more than the maximum length", () => {
    expect(categoryError("")).toBeNull();
    expect(categoryError("   ")).toBeNull();
    expect(categoryError("a".repeat(CATEGORY_MAX))).toBeNull();
    expect(categoryError("a".repeat(CATEGORY_MAX + 1))).not.toBeNull();
  });
});
