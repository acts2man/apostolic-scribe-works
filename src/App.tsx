import { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import Landing from "./pages/Landing";
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
import RecoveryRedirect from "@/components/RecoveryRedirect";
const AppLayout = lazy(() => import("./components/AppLayout"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const BibleReader = lazy(() => import("./pages/BibleReader"));
const SermonBuilder = lazy(() => import("./pages/SermonBuilder"));
const StudyTools = lazy(() => import("./pages/StudyTools"));
const StudyEngine = lazy(() => import("./pages/StudyEngine"));
const KnowledgeBase = lazy(() => import("./pages/KnowledgeBase"));
const ApostolicLibrary = lazy(() => import("./pages/ApostolicLibrary"));
const TopicsIdeas = lazy(() => import("./pages/TopicsIdeas"));
const Illustrations = lazy(() => import("./pages/Illustrations"));
const NotesWorkspace = lazy(() => import("./pages/NotesWorkspace"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminGuard = lazy(() => import("./components/AdminGuard"));
const ChooseDestination = lazy(() => import("./pages/ChooseDestination"));
const AdminShell = lazy(() => import("./components/admin/AdminShell"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminUserDetail = lazy(() => import("./pages/admin/AdminUserDetail"));
const AdminCosts = lazy(() => import("./pages/admin/AdminCosts"));
const AdminApiKeys = lazy(() => import("./pages/admin/AdminApiKeys"));
const AdminErrors = lazy(() => import("./pages/admin/AdminErrors"));
const AdminViewAsLog = lazy(() => import("./pages/admin/AdminViewAsLog"));
const ClearViewAs = lazy(() => import("./components/viewas/ViewAs").then((m) => ({ default: m.ClearViewAs })));
const ViewAsRouteLogger = lazy(() => import("./components/viewas/ViewAs").then((m) => ({ default: m.ViewAsRouteLogger })));
const AreaTeachingsAdmin = lazy(() => import("./pages/AreaTeachingsAdmin"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const MyAccount = lazy(() => import("./pages/MyAccount"));
const HelpPage = lazy(() => import("./pages/HelpPage"));
const ReferralLanding = lazy(() => import("./pages/ReferralLanding"));
const ReferralsPage = lazy(() => import("./pages/ReferralsPage"));
const AdminReferrals = lazy(() => import("./pages/admin/AdminReferrals"));
const AdminSupport = lazy(() => import("./pages/admin/AdminSupport"));
const AdminSupportTicket = lazy(() => import("./pages/admin/AdminSupportTicket"));
const AdminAiDeveloper = lazy(() => import("./pages/admin/AdminAiDeveloper"));
const PlanPage = lazy(() => import("./pages/PlanPage"));
const VictoryToday = lazy(() => import("./pages/victory/VictoryToday"));
const VictoryWall = lazy(() => import("./pages/victory/VictoryWall"));
const VictoryArmory = lazy(() => import("./pages/victory/VictoryArmory"));
const VictoryRide = lazy(() => import("./pages/victory/VictoryRide"));
const VictoryAssembly = lazy(() => import("./pages/victory/VictoryAssembly"));
const VicShell = lazy(() => import("./components/victory/wall/VicShell"));
const MyWalk = lazy(() => import("./pages/MyWalk"));
const MyFoundation = lazy(() => import("./pages/MyFoundation"));
const VictoryGate = lazy(() => import("./components/victory/VictoryGate"));
const VictoryCompanionLayout = lazy(() => import("./components/victory/companion/VictoryCompanion"));
const VictoryGettingStarted = lazy(() => import("./pages/VictoryGettingStarted"));
const VictoryGuideAdmin = lazy(() => import("./pages/VictoryGuideAdmin"));
const MessageBuilderGettingStarted = lazy(() => import("./pages/MessageBuilderGettingStarted"));
const StudyGettingStarted = lazy(() => import("./pages/StudyGettingStarted"));
const MessageBuilderGuideAdmin = lazy(() => import("./pages/MessageBuilderGuideAdmin"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const FeaturesPage = lazy(() => import("./pages/FeaturesPage"));
const ForMinisters = lazy(() => import("./pages/ForMinisters"));
const ForBelievers = lazy(() => import("./pages/ForBelievers"));
const VictoryAssistantPage = lazy(() => import("./pages/VictoryAssistantPage"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Checkout = lazy(() => import("./pages/Checkout"));
const CheckoutComplete = lazy(() => import("./pages/CheckoutComplete"));
import ScrollToTop from "./components/ScrollToTop";

/** A moved page: send old links on, keeping any #section (e.g. /features#engine). */
function KeepHash({ to }: { to: string }) {
  const { hash } = useLocation();
  return <Navigate to={to + hash} replace />;
}
const SystemAuditDashboard = lazy(() => import("./pages/SystemAuditDashboard"));
const ManuscriptWorkspace = lazy(() => import("./pages/ManuscriptWorkspace"));
import PlanGuard from "./components/PlanGuard";
import { NavigationHistoryProvider } from "@/contexts/NavigationHistoryContext";

const queryClient = new QueryClient();

/** Shown for the moment a page's code is downloading (each page is its own file). */
function RouteLoading() {
  return <div aria-busy="true" style={{ minHeight: "60vh" }} />;
}

const App = () => {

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
          <Suspense fallback={null}><ViewAsRouteLogger /></Suspense>
          <NavigationHistoryProvider>
          <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/about" element={<Navigate to="/#purpose" replace />} />
            <Route path="/features" element={<KeepHash to="/how-it-works" />} />
            <Route path="/for-ministers" element={<ForMinisters />} />
            <Route path="/for-believers" element={<ForBelievers />} />
            <Route path="/victory-assistant" element={<VictoryAssistantPage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/how-it-works" element={<FeaturesPage />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/checkout/complete" element={<CheckoutComplete />} />
            <Route path="/checkout/:plan" element={<Checkout />} />
            <Route path="/r/:code" element={<ReferralLanding />} />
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
              <Route path="/study/getting-started" element={<StudyGettingStarted />} />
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
              <Route path="/help" element={<HelpPage />} />
              <Route path="/help/:ticketId" element={<HelpPage />} />
              <Route path="/account/plan" element={<PlanPage />} />
              <Route path="/account/referrals" element={<ReferralsPage />} />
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
                <Route path="/admin/referrals" element={<AdminReferrals />} />
                <Route path="/admin/support" element={<AdminSupport />} />
                <Route path="/admin/support/:ticketId" element={<AdminSupportTicket />} />
                <Route path="/admin/ai-developer" element={<AdminAiDeveloper />} />
                <Route path="/admin/view-as" element={<AdminViewAsLog />} />
                <Route path="/admin/audit" element={<SystemAuditDashboard />} />
                <Route path="/admin/content" element={<Admin />} />
                <Route path="/admin/area-teachings" element={<AreaTeachingsAdmin />} />
                <Route path="/admin/guide" element={<VictoryGuideAdmin />} />
                <Route path="/admin/message-guide" element={<MessageBuilderGuideAdmin />} />
              </Route>
            </Route>
            {/* Admin View As escape hatch: clears a stuck session and goes home. */}
            <Route path="/debug/clear-impersonation" element={<ClearViewAs />} />
            <Route path="/welcome" element={<ChooseDestination />} />
            <Route path="/manuscript" element={<PlanGuard><ManuscriptWorkspace /></PlanGuard>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </NavigationHistoryProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </AppErrorBoundary>
  </QueryClientProvider>
  );
};

export default App;
