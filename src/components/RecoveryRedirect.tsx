import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

/**
 * Pre-auth recovery gate: when Supabase returns the user from a password
 * recovery email, route them to /reset-password BEFORE any authenticated
 * screen can render off the temporary recovery session.
 */
export default function RecoveryRedirect() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const hash = window.location.hash || "";
    const isRecoveryHash = hash.includes("type=recovery");

    if (isRecoveryHash && location.pathname !== "/reset-password") {
      navigate("/reset-password" + hash, { replace: true });
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && window.location.pathname !== "/reset-password") {
        navigate("/reset-password" + (window.location.hash || ""), { replace: true });
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
