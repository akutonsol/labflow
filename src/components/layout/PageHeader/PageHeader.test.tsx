import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PageHeader } from "./PageHeader.js";

describe("PageHeader", () => {
  it("renders exactly one h1 containing the title", () => {
    render(<PageHeader title="Specimens" />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Specimens");
  });

  it("renders optional eyebrow, description, and status regions", () => {
    render(
      <PageHeader
        eyebrow="Quality"
        title="Quality Control"
        description="QC runs and review."
        status={<span>Foundation ready</span>}
      />,
    );
    expect(screen.getByText("Quality")).toBeInTheDocument();
    expect(screen.getByText("QC runs and review.")).toBeInTheDocument();
    expect(screen.getByText("Foundation ready")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("omits optional regions when not provided", () => {
    render(<PageHeader title="Dashboard" />);
    expect(screen.queryByText("Quality")).not.toBeInTheDocument();
  });
});
