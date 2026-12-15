import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import RecoveryRedirect from "@/components/RecoveryRedirect";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import Onboarding from "./pages/Onboarding";
import BibleReader from "./pages/BibleReader";
import SermonBuilder from "./pages/SermonBuilder";
import StudyTools from "./pages/StudyTools";
import StudyEngine from "./pages/StudyEngine";
import KnowledgeBase from "./pages/KnowledgeBase";
import ApostolicLibrary from "./pages/ApostolicLibrary";
import TopicsIdeas from "./pages/TopicsIdeas";
import Illustrations from "./pages/Illustrations";
import NotesWorkspace from "./pages/NotesWorkspace";
import Admin from "./pages/Admin";
import AdminGuard from "./components/AdminGuard";
import ChooseDestination from "./pages/ChooseDestination";
import AdminShell from "./components/admin/AdminShell";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserDetail from "./pages/admin/AdminUserDetail";
import AdminCosts from "./pages/admin/AdminCosts";
import AdminApiKeys from "./pages/admin/AdminApiKeys";
import AdminErrors from "./pages/admin/AdminErrors";
import AreaTeachingsAdmin from "./pages/AreaTeachingsAdmin";
import SettingsPage from "./pages/SettingsPage";
import MyAccount from "./pages/MyAccount";
import VictoryToday from "./pages/victory/VictoryToday";
import VictoryWall from "./pages/victory/VictoryWall";
import VictoryArmory from "./pages/victory/VictoryArmory";
import VictoryRide from "./pages/victory/VictoryRide";
import VictoryAssembly from "./pages/victory/VictoryAssembly";
import VicShell from "./components/victory/wall/VicShell";
import MyWalk from "./pages/MyWalk";
import MyFoundation from "./pages/MyFoundation";
import VictoryGate from "./components/victory/VictoryGate";
import VictoryCompanionLayout from "./components/victory/companion/VictoryCompanion";
import VictoryGettingStarted from "./pages/VictoryGettingStarted";
import VictoryGuideAdmin from "./pages/VictoryGuideAdmin";
import MessageBuilderGettingStarted from "./pages/MessageBuilderGettingStarted";
import MessageBuilderGuideAdmin from "./pages/MessageBuilderGuideAdmin";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import FeaturesPage from "./pages/FeaturesPage";
import ForMinisters from "./pages/ForMinisters";
import ForBelievers from "./pages/ForBelievers";
import VictoryAssistantPage from "./pages/VictoryAssistantPage";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import HowItWorksPage from "./pages/HowItWorksPage";
import Pricing from "./pages/Pricing";
import ScrollToTop from "./components/ScrollToTop";
import SystemAuditDashboard from "./pages/SystemAuditDashboard";
import ManuscriptWorkspace from "./pages/ManuscriptWorkspace";
import PlanGuard from "./components/PlanGuard";
import { NavigationHistoryProvider } from "@/contexts/NavigationHistoryContext";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    // One-shot: ensure the KJV Strong's dataset is loaded.
    (async () => {
      try {
        const { count, error } = await supabase
          .from("kjv_strongs")
          .select("*", { count: "exact", head: true });
        if (error) {
          console.warn("[strongs-bootstrap] count check failed:", error.message);
          return;
        }
        if ((count ?? 0) > 0) return;
        console.log("[strongs-bootstrap] table empty, triggering import…");
        const { data, error: invokeErr } = await invokeEdgeFunction<any>(
          "import-strongs-data",
          {},
          TIMEOUT.GENERATION,
        );
        if (invokeErr) {
          console.warn("[strongs-bootstrap] import failed:", invokeErr.message);
          return;
        }
        console.log(
          `[strongs-bootstrap] import complete — ${data?.totalVersesUpserted ?? 0} verses loaded`,
        );
      } catch (e) {
        console.warn("[strongs-bootstrap] unexpected error", e);
      }
    })();
  }, []);

  return (
  <QueryClientProvider client={queryClient}>
    <AppErrorBoundary>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <RecoveryRedirect />
          <NavigationHistoryProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/about" element={<Navigate to="/#purpose" replace />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/for-ministers" element={<ForMinisters />} />
            <Route path="/for-believers" element={<ForBelievers />} />
            <Route path="/victory-assistant" element={<VictoryAssistantPage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/bible" element={<BibleReader />} />
              <Route path="/sermons" element={<SermonBuilder />} />
              <Route path="/message-builder" element={<SermonBuilder />} />
              <Route path="/sermons/getting-started" element={<MessageBuilderGettingStarted />} />
              <Route path="/study" element={<StudyTools />} />
              <Route path="/study-engine" element={<StudyEngine />} />
              <Route path="/knowledge" element={<KnowledgeBase />} />
              {/* Voice Profile was folded into the Knowledge Base on 2026-12-12.
                  My Library IS the voice training, and the confidence report is a
                  tab beside it. Kept as a redirect so old links and bookmarks work. */}
              <Route path="/voice-profile" element={<Navigate to="/knowledge?tab=report" replace />} />
              <Route path="/library" element={<ApostolicLibrary />} />
              <Route path="/topics" element={<TopicsIdeas />} />
              <Route path="/illustrations" element={<Illustrations />} />
              <Route path="/notes" element={<NotesWorkspace />} />
              <Route path="/account" element={<MyAccount />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* Victory section — entire section behind a single in-memory PIN gate */}
              <Route element={<VictoryGate />}>
                {/* Persistent right-hand Companion (Michael) wraps all Victory sections, inside the gate */}
                <Route element={<VictoryCompanionLayout />}>
                  <Route path="/victory/getting-started" element={<VictoryGettingStarted />} />
                  {/* "Rebuild the Wall": Today, the Wall, the Armory, the Night Ride, the
                      Foundation and the Assembly share the section's own header (VicShell).
                      My Walk (the five areas) stays, reachable from More and the Assembly. */}
                  <Route element={<VicShell />}>
                    <Route path="/victory" element={<VictoryToday />} />
                    <Route path="/victory/wall" element={<VictoryWall />} />
                    <Route path="/victory/armory" element={<VictoryArmory />} />
                    <Route path="/victory/ride" element={<VictoryRide />} />
                    <Route path="/victory/foundation" element={<MyFoundation />} />
                    <Route path="/victory/assembly" element={<VictoryAssembly />} />
                    <Route path="/victory/walk" element={<MyWalk />} />
                  </Route>
                </Route>
              </Route>
            </Route>
            {/* Admin dashboard — own sidebar chrome, so it sits outside AppLayout.
                Still gated by has_role(auth.uid(),'admin'); non-admins redirected. */}
            <Route element={<AdminGuard />}>
              <Route element={<AdminShell />}>
                <Route path="/admin" element={<AdminOverview />} />
                <Route path="/admin/analytics" element={<AdminAnalytics />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/users/:userId" element={<AdminUserDetail />} />
                <Route path="/admin/costs" element={<AdminCosts />} />
                <Route path="/admin/keys" element={<AdminApiKeys />} />
                <Route path="/admin/errors" element={<AdminErrors />} />
                <Route path="/admin/audit" element={<SystemAuditDashboard />} />
                <Route path="/admin/content" element={<Admin />} />
                <Route path="/admin/area-teachings" element={<AreaTeachingsAdmin />} />
                <Route path="/admin/guide" element={<VictoryGuideAdmin />} />
                <Route path="/admin/message-guide" element={<MessageBuilderGuideAdmin />} />
              </Route>
            </Route>
            <Route path="/welcome" element={<ChooseDestination />} />
            <Route path="/manuscript" element={<PlanGuard><ManuscriptWorkspace /></PlanGuard>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </NavigationHistoryProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </AppErrorBoundary>
  </QueryClientProvider>
  );
};

export default App;
