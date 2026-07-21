import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card } from "./Card.js";

describe("Card", () => {
  it("renders children", () => {
    render(<Card>Panel body</Card>);
    expect(screen.getByText("Panel body")).toBeInTheDocument();
  });

  it("renders each variant with the shared card shape", () => {
    const variants = ["default", "raised", "outlined"] as const;
    for (const variant of variants) {
      const { container, unmount } = render(
        <Card variant={variant}>{variant}</Card>,
      );
      const el = container.firstElementChild as HTMLElement;
      expect(el).toHaveClass("rounded-card");
      unmount();
    }
  });

  it("applies the requested padding scale", () => {
    const { container } = render(<Card padding="lg">x</Card>);
    expect(container.firstElementChild).toHaveClass("p-6");
  });
});
