import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ThemeModeProvider } from "./theme-mode/ThemeModeProvider.js";
import { FoundationPreview } from "./preview/FoundationPreview.js";

// A single foundation-preview route. Application/dashboard routes are out of
// scope for this phase and are intentionally not defined here.
const router = createBrowserRouter([
  { path: "/", element: <FoundationPreview /> },
]);

export function App() {
  return (
    <ThemeModeProvider>
      <RouterProvider router={router} />
    </ThemeModeProvider>
  );
}
