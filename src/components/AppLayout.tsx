import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { useSubscription } from "@/hooks/useSubscription";
import flameLogo from "@/assets/flame-logo.webp";

export default function AppLayout() {
  const { plan } = useSubscription();

  const planLabel = plan === "minister_plus" ? "Minister+" : plan === "pro" ? "Pro" : "Free";
  const planColor = plan === "free" ? "bg-muted text-muted-foreground" : "bg-accent/15 text-accent";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border/60 px-4 bg-black sticky top-0 z-30">
            <SidebarTrigger className="mr-4 text-white" />
            <div className="flex items-center gap-2">
              <img src={flameLogo} alt="Apostolic Ministry Hub" className="h-5 w-5 object-contain" />
              <span className="text-sm font-medium text-white">Apostolic Ministry Hub</span>
              <span className="text-[10px] text-white/50 ml-1">Ministry Suite</span>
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
