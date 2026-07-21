import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EntityIdentifier } from "./EntityIdentifier.js";
import { LaboratoryValue } from "./LaboratoryValue.js";
import { DateTimeText } from "./DateTimeText.js";
import { formatDateTime } from "./dateTimeFormat.js";
import type { ResultValue } from "../../domain/definitions.js";

describe("EntityIdentifier", () => {
  it("preserves the full value (even when truncated)", () => {
    render(
      <EntityIdentifier
        value="ACC-DEMO-000000004120"
        label="Accession"
        truncate
      />,
    );
    const el = screen.getByText("ACC-DEMO-000000004120");
    expect(el).toBeInTheDocument();
    expect(el).toHaveAttribute(
      "aria-label",
      "Accession: ACC-DEMO-000000004120",
    );
  });
});

describe("LaboratoryValue", () => {
  it("renders numeric values without silent rounding", () => {
    render(
      <LaboratoryValue
        value={{ kind: "numeric", value: 12.345, unit: "mg/dL" }}
      />,
    );
    expect(screen.getByText("12.345")).toBeInTheDocument();
  });

  it("renders the unit", () => {
    render(
      <LaboratoryValue value={{ kind: "numeric", value: 5, unit: "mmol/L" }} />,
    );
    expect(screen.getByText("mmol/L")).toBeInTheDocument();
  });

  it("renders qualitative and textual values", () => {
    const qual = render(
      <LaboratoryValue
        value={{ kind: "qualitative", value: "Not detected" }}
      />,
    );
    expect(screen.getByText("Not detected")).toBeInTheDocument();
    qual.unmount();
    render(
      <LaboratoryValue
        value={{ kind: "textual", value: "Benign findings noted." }}
      />,
    );
    expect(screen.getByText("Benign findings noted.")).toBeInTheDocument();
  });

  it("composes the stored interpretation without deriving it from the value", () => {
    // Value would look "normal", but the stored interpretation is critical-high.
    const value: ResultValue = { kind: "numeric", value: 4.2, unit: "mmol/L" };
    render(<LaboratoryValue value={value} interpretation="critical-high" />);
    expect(screen.getByText("Critical high")).toBeInTheDocument();
    expect(screen.getByText("4.2")).toBeInTheDocument();
  });
});

describe("DateTimeText", () => {
  const iso = "2026-07-21T09:30:00-05:00";

  it("formats in the configured timezone", () => {
    const chi = render(
      <DateTimeText value={iso} mode="time" timeZone="America/Chicago" />,
    );
    expect(screen.getByText("9:30 AM")).toBeInTheDocument();
    chi.unmount();
    render(
      <DateTimeText value={iso} mode="time" timeZone="America/New_York" />,
    );
    expect(screen.getByText("10:30 AM")).toBeInTheDocument();
  });

  it("renders a semantic <time> element with the original ISO value", () => {
    const { container } = render(<DateTimeText value={iso} mode="date" />);
    const time = container.querySelector("time");
    expect(time).not.toBeNull();
    expect(time).toHaveAttribute("dateTime", iso);
  });

  it("fails safe on invalid input (no <time>, fallback text)", () => {
    const { container } = render(
      <DateTimeText value="not-a-date" fallback="—" />,
    );
    expect(container.querySelector("time")).toBeNull();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(formatDateTime("not-a-date")).toBeNull();
  });
});
