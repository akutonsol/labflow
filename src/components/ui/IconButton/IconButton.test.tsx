import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Bell } from "lucide-react";
import { IconButton } from "./IconButton.js";

describe("IconButton", () => {
  it("uses the label as its accessible name (not title alone)", () => {
    render(<IconButton icon={Bell} label="Notifications" />);
    // Queryable by accessible name derived from aria-label.
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
  });

  it("defaults to type=button and honors disabled", () => {
    render(<IconButton icon={Bell} label="Notifications" disabled />);
    const btn = screen.getByRole("button", { name: "Notifications" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn).toBeDisabled();
  });
});
