import { Outlet, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import LoadFailed from "@/components/LoadFailed";
import { useAuth } from "@/contexts/AuthContext";
import { ViewOnlyNotice } from "@/components/viewas/ViewAs";

// Layout-route guard for /admin/*. Non-admins are redirected to the dashboard.
export default function AdminGuard() {
  const { isAdmin, isLoading, error, refetch } = useIsAdmin();
  const { isViewingAs } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
      </div>
    );
  }

  // A failed role check is not proof that the user is not an admin. Falling
  // through to the redirect would bounce a real admin to the dashboard on a
  // transient network error, with nothing said about why.
  if (error) {
    return (
      <div className="max-w-xl mx-auto py-16 px-5">
        <LoadFailed
          what="your permissions"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  // The gate reads the real login, so an admin is never locked out. The admin pages
  // themselves work on the admin's own account, so they wait until View As is closed.
  if (isViewingAs) return <ViewOnlyNotice what="Admin is paused while you view as a member">Exit View As to use the admin pages again.</ViewOnlyNotice>;
  return <Outlet />;
}
