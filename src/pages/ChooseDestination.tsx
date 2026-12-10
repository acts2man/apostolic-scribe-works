import { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LayoutDashboard, ArrowRight, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Shown straight after an admin signs in: go to the app, or to the admin
 * dashboard. Non-admins never see this — they are forwarded to /dashboard.
 */
export default function ChooseDestination() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin, isLoading, error } = useIsAdmin();

  useEffect(() => {
    // On an error we cannot tell whether they are an admin, so send them to
    // the app rather than stranding them here. Admin stays in the sidebar.
    if (!isLoading && (error || !isAdmin)) navigate("/dashboard", { replace: true });
  }, [isLoading, isAdmin, error, navigate]);

  if (isLoading || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
      </div>
    );
  }

  const options = [
    {
      to: "/dashboard",
      title: "Proceed to the app",
      note: "Study, build messages, and walk in victory — the normal workspace.",
      icon: ArrowRight,
    },
    {
      to: "/admin",
      title: "Admin dashboard",
      note: "Users, analytics, API costs and provider keys.",
      icon: LayoutDashboard,
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl text-accent">Welcome back</h1>
          <p className="text-sm text-muted-foreground mt-2">
            {user?.email ? `Signed in as ${user.email}. ` : ""}Where would you like to go?
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {options.map(({ to, title, note, icon: Icon }) => (
            <Link key={to} to={to} replace>
              <Card className="p-6 h-full transition-colors hover:border-accent/50 group">
                <Icon className="h-6 w-6 text-accent mb-3" />
                <h2 className="font-serif text-lg mb-1 group-hover:text-accent transition-colors">
                  {title}
                </h2>
                <p className="text-sm text-muted-foreground">{note}</p>
              </Card>
            </Link>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          You can switch at any time — Admin sits at the top of the sidebar inside the app.
        </p>
      </div>
    </div>
  );
}
