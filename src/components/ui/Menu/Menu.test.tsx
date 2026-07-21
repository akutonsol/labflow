import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Bell } from "lucide-react";
import { Menu, MenuItem } from "./Menu.js";
import { IconButton } from "../IconButton/IconButton.js";

function Fixture() {
  return (
    <Menu
      label="Notifications"
      trigger={<IconButton icon={Bell} label="Notifications" />}
    >
      {(close) => <MenuItem onClick={close}>Mark all read</MenuItem>}
    </Menu>
  );
}

describe("Menu", () => {
  it("is closed until the trigger is activated", () => {
    render(<Fixture />);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("opens on trigger click and moves focus into the menu", async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole("button", { name: "Notifications" }));
    const menu = screen.getByRole("menu", { name: "Notifications" });
    expect(menu).toBeInTheDocument();
    expect(menu).toHaveFocus();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    const trigger = screen.getByRole("button", { name: "Notifications" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes when an item invokes the close callback", async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole("button", { name: "Notifications" }));
    await user.click(screen.getByRole("menuitem", { name: "Mark all read" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
