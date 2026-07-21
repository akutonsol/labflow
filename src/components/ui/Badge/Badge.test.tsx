import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge.js";

describe("Badge", () => {
  it("renders its content", () => {
    render(<Badge tone="brand">Foundation ready</Badge>);
    expect(screen.getByText("Foundation ready")).toBeInTheDocument();
  });

  it("renders a decorative dot when requested", () => {
    const { container } = render(
      <Badge tone="success" withDot>
        Active
      </Badge>,
    );
    // The dot is aria-hidden and decorative.
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});
