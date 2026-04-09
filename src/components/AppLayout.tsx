import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { BookOpen } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";

export default function AppLayout() {
  const { plan } = useSubscription();

  const planLabel = plan === "minister_plus" ? "Minister+" : plan === "pro" ? "Pro" : "Free";
  const planColor = plan === "free" ? "bg-muted text-muted-foreground" : "bg-accent/15 text-accent";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border/60 px-4 bg-background/80 backdrop-blur-md sticky top-0 z-30">
            <SidebarTrigger className="mr-4" />
            <div className="flex items-center gap-2 text-muted-foreground">
              <BookOpen className="h-4 w-4" />
              <span className="text-sm font-medium">Ministry Suite</span>
            </div>
            <div className="flex-1" />
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${planColor}`}>
              {planLabel}
            </span>
          </header>
          <main className="flex-1 overflow-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
