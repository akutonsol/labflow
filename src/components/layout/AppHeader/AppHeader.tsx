import { Bell, Menu as MenuIcon, Search, UserRound } from "lucide-react";
import {
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  Separator,
} from "../../ui/index.js";
import { ThemeMenu } from "../../../theme-mode/ThemeMenu.js";
import { Breadcrumbs } from "../Breadcrumbs/Breadcrumbs.js";
import { cn } from "../../../lib/cn.js";

/** Fictional identity used for the profile affordance (no real person). */
const PROFILE = { name: "Dr. Maya Chen", title: "Laboratory Director" };

/** Search: a presentation-only trigger. It never pretends search is working. */
function SearchAffordance() {
  return (
    <Menu
      label="Search"
      align="start"
      trigger={
        <button
          type="button"
          aria-label="Search interface — planned"
          title="Search interface — planned"
          className={cn(
            "flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-2.5 text-sm text-fg-subtle",
            "transition-colors duration-fast ease-standard motion-reduce:transition-none hover:border-border-strong hover:bg-hover",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
            "md:w-56 md:justify-start",
          )}
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Search</span>
        </button>
      }
    >
      {() => (
        <p className="max-w-[15rem] px-2 py-1.5 text-sm text-fg-muted">
          Search interface — planned for a future release.
        </p>
      )}
    </Menu>
  );
}

function NotificationsAffordance() {
  return (
    <Menu
      label="Notifications"
      trigger={<IconButton icon={Bell} label="Notifications" />}
    >
      {() => (
        <div className="px-2 py-6 text-center">
          <p className="text-sm font-medium text-fg">No new notifications.</p>
        </div>
      )}
    </Menu>
  );
}

function ProfileAffordance() {
  return (
    <Menu
      label="Account"
      trigger={
        <button
          type="button"
          aria-label={`Account: ${PROFILE.name}, ${PROFILE.title}`}
          className={cn(
            "flex items-center gap-2 rounded-pill p-0.5 pr-2",
            "transition-colors duration-fast ease-standard motion-reduce:transition-none hover:bg-hover",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          )}
        >
          <Avatar name={PROFILE.name} />
          <span className="hidden flex-col text-left leading-tight sm:flex">
            <span className="text-sm font-medium text-fg">{PROFILE.name}</span>
            <span className="text-xs text-fg-subtle">{PROFILE.title}</span>
          </span>
        </button>
      }
    >
      {() => (
        <div className="flex flex-col">
          <div className="px-2.5 py-2">
            <p className="text-sm font-medium text-fg">{PROFILE.name}</p>
            <p className="text-xs text-fg-subtle">{PROFILE.title}</p>
          </div>
          <Separator className="my-1" />
          {/* Presentation-only: no account system in this template. */}
          <MenuItem disabled>
            <UserRound className="size-4 shrink-0" aria-hidden="true" />
            Profile
          </MenuItem>
          <MenuItem disabled>Preferences</MenuItem>
          <MenuItem disabled>Sign out</MenuItem>
          <p className="px-2.5 pb-1 pt-1.5 text-xs text-fg-subtle">
            Presentation only — no account system.
          </p>
        </div>
      )}
    </Menu>
  );
}

export interface AppHeaderProps {
  onOpenMobileNav: () => void;
}

/**
 * Sticky application header. Left: mobile nav trigger + breadcrumbs. Right:
 * (presentation-only) search, notifications, the theme control, and a fictional
 * profile menu. Every control has an accessible name and visible focus.
 */
export function AppHeader({ onOpenMobileNav }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-sticky flex h-16 items-center gap-2 border-b border-border bg-surface px-4 sm:gap-3 sm:px-6">
      <IconButton
        icon={MenuIcon}
        label="Open navigation"
        onClick={onOpenMobileNav}
        className="lg:hidden"
      />
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <SearchAffordance />
        <NotificationsAffordance />
        <ThemeMenu />
        <ProfileAffordance />
      </div>
    </header>
  );
}
