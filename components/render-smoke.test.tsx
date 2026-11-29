import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

it("renders React into jsdom", () => {
  render(<p>Test harness ready</p>);
  expect(screen.getByText("Test harness ready")).toBeInTheDocument();
});
