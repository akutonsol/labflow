import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Avatar } from "./Avatar.js";
import { initialsFrom } from "./initials.js";

describe("initialsFrom", () => {
  it("takes first and last initials", () => {
    expect(initialsFrom("Maya Chen")).toBe("MC");
    expect(initialsFrom("Dr. Maya Chen")).toBe("DC");
  });
  it("handles single names and empties", () => {
    expect(initialsFrom("Maya")).toBe("M");
    expect(initialsFrom("   ")).toBe("?");
  });
});

describe("Avatar", () => {
  it("exposes the name as an accessible image label", () => {
    render(<Avatar name="Maya Chen" />);
    expect(screen.getByRole("img", { name: "Maya Chen" })).toBeInTheDocument();
  });
});
