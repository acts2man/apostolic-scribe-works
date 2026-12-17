import { useSyncExternalStore, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isRecoveryActive, subscribeRecovery, RESET_PATH } from "@/lib/passwordRecovery";

export function useRecoveryActive(): boolean {
  return useSyncExternalStore(subscribeRecovery, isRecoveryActive, () => false);
}

/**
 * Pre-auth recovery gate. While a password recovery is in progress (lib/passwordRecovery.ts),
 * every route other than /reset-password renders a redirect INSTEAD of its page, so the
 * temporary recovery session can never show the dashboard, onboarding or any other screen.
 */
export default function RecoveryRedirect({ children }: { children: ReactNode }) {
  const active = useRecoveryActive();
  const { pathname } = useLocation();
  if (active && pathname !== RESET_PATH) {
    return <Navigate to={RESET_PATH + (window.location.hash || "")} replace />;
  }
  return <>{children}</>;
}
