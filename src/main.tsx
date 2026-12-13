import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./styles/premium.css";
import "./styles/app/mx.css";
import { assertProductionProject } from "./integrations/supabase/assertProductionProject";

// Checked before the app mounts: a build pointed at the retired Lovable Cloud
// project works perfectly against the wrong rows, so it has to announce itself.
assertProductionProject();

createRoot(document.getElementById("root")!).render(<App />);
