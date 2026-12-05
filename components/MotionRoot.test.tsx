import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { m } from "motion/react";
import { MotionRoot } from "@/components/MotionRoot";
import { Progress } from "@/components/ui/progress";

/**
 * Animate UI's primitives render the full `motion` components, while the app's
 * own components use the lazy `m` ones. Both live under `MotionRoot`, so the
 * wrapper has to accept both kinds: a `LazyMotion` in strict mode throws on the
 * full components and took the page down in development.
 */
describe("MotionRoot", () => {
  it("renders Animate UI primitives that use the full motion components", () => {
    render(
      <MotionRoot>
        <Progress value={50} />
      </MotionRoot>,
    );

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("renders the app's own lazy motion components", () => {
    render(
      <MotionRoot>
        <m.div data-testid="lazy-motion">lazy</m.div>
      </MotionRoot>,
    );

    expect(screen.getByTestId("lazy-motion")).toBeInTheDocument();
  });
});
