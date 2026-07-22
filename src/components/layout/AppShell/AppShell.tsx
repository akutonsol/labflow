import * as React from "react";
import { Outlet } from "react-router-dom";
import { SidebarProvider } from "../../../app/shell/SidebarProvider.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { Sidebar } from "../Sidebar/Sidebar.js";
import { MobileNavigation } from "../MobileNavigation/MobileNavigation.js";
import { AppHeader } from "../AppHeader/AppHeader.js";
import { ContentFrame } from "../ContentFrame/ContentFrame.js";

/**
 * The application shell: skip link, desktop sidebar, mobile drawer, sticky
 * header, and the routed content region. Desktop collapse state (SidebarProvider)
 * is independent of the mobile drawer's open state (local to the shell).
 */
export function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  return (
    <SidebarProvider>
      <BreadcrumbProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-toast focus:rounded-control focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-fg focus:shadow-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>

        <div className="flex min-h-screen bg-canvas">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <AppHeader onOpenMobileNav={() => setMobileNavOpen(true)} />
            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 focus:outline-none"
            >
              <ContentFrame>
                <Outlet />
              </ContentFrame>
            </main>
          </div>
        </div>

        <MobileNavigation
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
        />
      </BreadcrumbProvider>
    </SidebarProvider>
  );
}
