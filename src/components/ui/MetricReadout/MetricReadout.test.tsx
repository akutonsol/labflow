import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MetricReadout } from "./MetricReadout.js";

describe("MetricReadout", () => {
  it("exposes label, value, and unit as accessible text", () => {
    render(<MetricReadout label="Turnaround time" value="4.2" unit="hrs" />);
    expect(screen.getByText("Turnaround time")).toBeInTheDocument();
    expect(screen.getByText("4.2")).toBeInTheDocument();
    expect(screen.getByText("hrs")).toBeInTheDocument();
  });

  it("renders supporting text when provided", () => {
    render(
      <MetricReadout
        label="Throughput"
        value={1284}
        supportingText="12% vs. last cycle"
        trend="up"
      />,
    );
    expect(screen.getByText("12% vs. last cycle")).toBeInTheDocument();
  });

  it("uses tabular numerals so digits align", () => {
    render(<MetricReadout label="Flagged" value={7} />);
    expect(screen.getByText("7")).toHaveClass("tabular-nums");
  });
});
