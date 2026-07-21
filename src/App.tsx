import { ThemeModeProvider } from "./theme-mode/ThemeModeProvider.js";
import { AppRouter } from "./app/router/AppRouter.js";

export function App() {
  return (
    <ThemeModeProvider>
      <AppRouter />
    </ThemeModeProvider>
  );
}
