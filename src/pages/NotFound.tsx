import { useNavigate } from "react-router-dom";
import { PageHeader } from "../components/layout/index.js";
import { Button } from "../components/ui/index.js";
import { DEFAULT_PATH } from "../app/navigation/navigation.js";

/** Not-found page. Renders inside the shell so navigation stays available. */
export function NotFound() {
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        eyebrow="Error 404"
        title="Page not found"
        description="The page you’re looking for doesn’t exist or may have moved."
      />
      <div className="rounded-panel border border-border bg-surface px-6 py-12 text-center">
        <p className="mb-4 text-sm text-fg-muted">
          Check the address, or head back to the dashboard.
        </p>
        <Button onClick={() => navigate(DEFAULT_PATH)}>Go to Dashboard</Button>
      </div>
    </>
  );
}
