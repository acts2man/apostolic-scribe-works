import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./styles/premium.css";
import "./styles/app/mx.css";
import { assertProductionProject } from "./integrations/supabase/assertProductionProject";
import { installErrorReporting } from "./lib/reportError";
import { reloadForNewVersion } from "./lib/chunkReload";

// Checked before the app mounts: a build pointed at the retired Lovable Cloud
// project works perfectly against the wrong rows, so it has to announce itself.
assertProductionProject();
installErrorReporting();

// Vite raises this when a page file from an older release can no longer be loaded.
window.addEventListener("vite:preloadError", (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

createRoot(document.getElementById("root")!).render(<App />);
