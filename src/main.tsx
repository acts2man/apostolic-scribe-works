import { createRoot } from "react-dom/client";
// First: reads a password-recovery link before the Supabase client consumes it and
// before any page can render off the temporary recovery session.
import "./lib/passwordRecovery";
import App from "./App.tsx";
import "./index.css";
import "./styles/premium.css";
import "./styles/app/mx.css";
import { assertProductionProject } from "./integrations/supabase/assertProductionProject";
import { installErrorReporting } from "./lib/reportError";
import { installViewAsGuard } from "./lib/viewAs";
import { DEMO } from "./demo/config";

// Checked before the app mounts: a build pointed at the retired Lovable Cloud
// project works perfectly against the wrong rows, so it has to announce itself.
if (!DEMO) {
  assertProductionProject();
  installErrorReporting();
}
// Admin View As: read-only guard on every request to the backend (idle until a session starts).
installViewAsGuard();

// A page file from an older release is handled where pages load (lib/lazyPage.ts), not
// with a "vite:preloadError" listener: calling preventDefault() there makes Vite resolve
// the import with undefined, and React.lazy then crashes the page until the reload lands.

createRoot(document.getElementById("root")!).render(<App />);
