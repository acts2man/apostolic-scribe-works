import { Suspense } from "react";
import { lazyPage } from "@/lib/lazyPage";
import PageLoading from "@/components/PageLoading";

/** Everyday signed-in pages: their files are fetched in the background once the app is idle. */
const WARM = { warm: true };
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { DEMO } from "@/demo/config";
import type { ReactNode } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import Landing from "./pages/Landing";
const Auth = lazyPage(() => import("./pages/Auth"));
const ResetPassword = lazyPage(() => import("./pages/ResetPassword"));
import RecoveryRedirect from "@/components/RecoveryRedirect";
const AppLayout = lazyPage(() => import("./components/AppLayout"));
const Dashboard = lazyPage(() => import("./pages/Dashboard"), WARM);
const Onboarding = lazyPage(() => import("./pages/Onboarding"));
const BibleReader = lazyPage(() => import("./pages/BibleReader"), WARM);
const SermonBuilder = lazyPage(() => import("./pages/SermonBuilder"));
const StudyTools = lazyPage(() => import("./pages/StudyTools"), WARM);
const StudyEngine = lazyPage(() => import("./pages/StudyEngine"), WARM);
const StudyBuilder = lazyPage(() => import("./pages/StudyBuilder"));
const StudyBuilderStudy = lazyPage(() => import("./pages/StudyBuilderStudy"));
const StudyBuilderSample = lazyPage(() => import("./pages/StudyBuilderSample"));
const KnowledgeBase = lazyPage(() => import("./pages/KnowledgeBase"));
const ApostolicLibrary = lazyPage(() => import("./pages/ApostolicLibrary"));
const TopicsIdeas = lazyPage(() => import("./pages/TopicsIdeas"));
const Illustrations = lazyPage(() => import("./pages/Illustrations"));
const NotesWorkspace = lazyPage(() => import("./pages/NotesWorkspace"), WARM);
const Admin = lazyPage(() => import("./pages/Admin"));
const AdminGuard = lazyPage(() => import("./components/AdminGuard"));
const ChooseDestination = lazyPage(() => import("./pages/ChooseDestination"));
const AdminShell = lazyPage(() => import("./components/admin/AdminShell"));
const AdminOverview = lazyPage(() => import("./pages/admin/AdminOverview"));
const AdminAnalytics = lazyPage(() => import("./pages/admin/AdminAnalytics"));
const AdminUsers = lazyPage(() => import("./pages/admin/AdminUsers"));
const AdminUserDetail = lazyPage(() => import("./pages/admin/AdminUserDetail"));
const AdminCosts = lazyPage(() => import("./pages/admin/AdminCosts"));
const AdminApiKeys = lazyPage(() => import("./pages/admin/AdminApiKeys"));
const AdminErrors = lazyPage(() => import("./pages/admin/AdminErrors"));
const AdminViewAsLog = lazyPage(() => import("./pages/admin/AdminViewAsLog"));
const ClearViewAs = lazyPage(() => import("./components/viewas/ViewAs").then((m) => ({ default: m.ClearViewAs })));
const ViewAsRouteLogger = lazyPage(() => import("./components/viewas/ViewAs").then((m) => ({ default: m.ViewAsRouteLogger })));
const AreaTeachingsAdmin = lazyPage(() => import("./pages/AreaTeachingsAdmin"));
/** /account/plan → My account, Plan and billing tab, keeping ?plan= / ?checkout= etc. */
function PlanRedirect() {
  const { search } = useLocation();
  const rest = new URLSearchParams(search);
  rest.delete("tab");
  const q = rest.toString();
  return <Navigate to={`/account?tab=plan${q ? `&${q}` : ""}`} replace />;
}
const SettingsPage = lazyPage(() => import("./pages/SettingsPage"), WARM);
const MyAccount = lazyPage(() => import("./pages/MyAccount"), WARM);
const HelpPage = lazyPage(() => import("./pages/HelpPage"), WARM);
const ReferralLanding = lazyPage(() => import("./pages/ReferralLanding"));
const ReferralsPage = lazyPage(() => import("./pages/ReferralsPage"), WARM);
const AffiliatesPublic = lazyPage(() => import("./pages/AffiliatesPublic"));
const AffiliateAgreementPage = lazyPage(() => import("./pages/AffiliateAgreementPage"));
const AdminReferrals = lazyPage(() => import("./pages/admin/AdminReferrals"));
const AdminFounders = lazyPage(() => import("./pages/admin/AdminFounders"));
const AdminSkool = lazyPage(() => import("./pages/admin/AdminSkool"));
const AdminSupport = lazyPage(() => import("./pages/admin/AdminSupport"));
const AdminSupportTicket = lazyPage(() => import("./pages/admin/AdminSupportTicket"));
const AdminAiDeveloper = lazyPage(() => import("./pages/admin/AdminAiDeveloper"));
const VictoryToday = lazyPage(() => import("./pages/victory/VictoryToday"));
const VictoryWall = lazyPage(() => import("./pages/victory/VictoryWall"));
const VictoryArmory = lazyPage(() => import("./pages/victory/VictoryArmory"));
const VictoryProgress = lazyPage(() => import("./pages/victory/VictoryProgress"));
const VictoryGatePage = lazyPage(() => import("./pages/victory/VictoryGatePage"));
const VicShell = lazyPage(() => import("./components/victory/wall/VicShell"));
const MyFoundation = lazyPage(() => import("./pages/MyFoundation"));
const VictoryGate = lazyPage(() => import("./components/victory/VictoryGate"));
const VictoryCompanionLayout = lazyPage(() => import("./components/victory/companion/VictoryCompanion"));
const VictoryGettingStarted = lazyPage(() => import("./pages/VictoryGettingStarted"));
const VictoryGuideAdmin = lazyPage(() => import("./pages/VictoryGuideAdmin"));
const MessageBuilderGettingStarted = lazyPage(() => import("./pages/MessageBuilderGettingStarted"));
const StudyGettingStarted = lazyPage(() => import("./pages/StudyGettingStarted"));
const MessageBuilderGuideAdmin = lazyPage(() => import("./pages/MessageBuilderGuideAdmin"));
const Privacy = lazyPage(() => import("./pages/Privacy"));
const Terms = lazyPage(() => import("./pages/Terms"));
const FeaturesPage = lazyPage(() => import("./pages/FeaturesPage"));
const ForMinisters = lazyPage(() => import("./pages/ForMinisters"));
const ForBelievers = lazyPage(() => import("./pages/ForBelievers"));
const VictoryAssistantPage = lazyPage(() => import("./pages/VictoryAssistantPage"));
const Contact = lazyPage(() => import("./pages/Contact"));
const NotFound = lazyPage(() => import("./pages/NotFound"));
const Pricing = lazyPage(() => import("./pages/Pricing"));
const Checkout = lazyPage(() => import("./pages/Checkout"));
const CheckoutComplete = lazyPage(() => import("./pages/CheckoutComplete"));
const FounderInvite = lazyPage(() => import("./pages/FounderInvite"));
const SkoolOffer = lazyPage(() => import("./pages/SkoolOffer"));
import ScrollToTop from "./components/ScrollToTop";

/** A moved page: send old links on, keeping any #section (e.g. /features#engine). */
function KeepHash({ to }: { to: string }) {
  const { hash } = useLocation();
  return <Navigate to={to + hash} replace />;
}
const SystemAuditDashboard = lazyPage(() => import("./pages/SystemAuditDashboard"));
const ManuscriptWorkspace = lazyPage(() => import("./pages/ManuscriptWorkspace"));
import PlanGuard from "./components/PlanGuard";
import { NavigationHistoryProvider } from "@/contexts/NavigationHistoryContext";

const queryClient = new QueryClient();

// The standalone demo runs inside a page that cannot change its own address, so it keeps
// its route in memory and opens on the Overview.
const DemoBanner = lazyPage(() => import("./demo/DemoBanner"));
// A plain #name in the link opens that screen first (e.g. …#bible, #victory).
const DEMO_START: Record<string, string> = {
  overview: "/dashboard", bible: "/bible", study: "/study-engine", sermons: "/sermons?view=drafts", builder: "/message-builder",
  knowledge: "/knowledge", voice: "/voice-profile", notes: "/notes", victory: "/victory", wall: "/victory/wall",
  "study-builder": "/study-builder", progress: "/victory/progress", account: "/account", help: "/help",
};
// A query after the name is kept (e.g. #bible?ref=John%2015:4 opens that verse in the Reader).
const demoStart = () => {
  if (typeof location === "undefined") return "/dashboard";
  const [name, query] = location.hash.slice(1).split("?");
  const path = DEMO_START[name];
  return path ? path + (query ? (path.includes("?") ? "&" : "?") + query : "") : "/dashboard";
};
function Router({ children }: { children: ReactNode }) {
  if (DEMO) return <MemoryRouter initialEntries={[demoStart()]}>{children}<Suspense fallback={null}><DemoBanner /></Suspense></MemoryRouter>;
  return <BrowserRouter>{children}</BrowserRouter>;
}

/** Shown for the moment a page's code is downloading (each page is its own file). */
function RouteLoading() {
  return <PageLoading />;
}

const App = () => {

  return (
  <QueryClientProvider client={queryClient}>
    <AppErrorBoundary>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Router>
          <ScrollToTop />
          <Suspense fallback={null}><ViewAsRouteLogger /></Suspense>
          <NavigationHistoryProvider>
          <RecoveryRedirect>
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
            <Route path="/founder/:code" element={<FounderInvite />} />
            <Route path="/skool/:code" element={<SkoolOffer />} />
            <Route path="/r/:code" element={<ReferralLanding />} />
            <Route path="/affiliates" element={<AffiliatesPublic />} />
            <Route path="/affiliate-agreement" element={<AffiliateAgreementPage />} />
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
              <Route path="/study-builder" element={<StudyBuilder />} />
              <Route path="/study-builder/sample/:slug" element={<StudyBuilderSample />} />
              <Route path="/study-builder/:id" element={<StudyBuilderStudy />} />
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
              {/* "Your plan" is now the Plan and billing tab of My account (2026-12-20). Old links,
                  Stripe Checkout and the billing portal still return here, query and all. */}
              <Route path="/account/plan" element={<PlanRedirect />} />
              <Route path="/account/referrals" element={<ReferralsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* Victory section — entire section behind a single in-memory PIN gate */}
              <Route element={<VictoryGate />}>
                {/* Persistent right-hand Companion (Michael) wraps all Victory sections, inside the gate */}
                <Route element={<VictoryCompanionLayout />}>
                  <Route path="/victory/getting-started" element={<VictoryGettingStarted />} />
                  {/* The redesign (2026-12-18): Today, My Wall (and each gate), Progress, with
                      Michael over every page; field manuals and "What Michael knows" from More.
                      The Night Ride, the Assembly and My Walk folded into Progress. */}
                  <Route element={<VicShell />}>
                    <Route path="/victory" element={<VictoryToday />} />
                    <Route path="/victory/wall" element={<VictoryWall />} />
                    <Route path="/victory/wall/:gate" element={<VictoryGatePage />} />
                    <Route path="/victory/progress" element={<VictoryProgress />} />
                    <Route path="/victory/armory" element={<VictoryArmory />} />
                    <Route path="/victory/foundation" element={<MyFoundation />} />
                    <Route path="/victory/ride" element={<Navigate to="/victory/progress" replace />} />
                    <Route path="/victory/assembly" element={<Navigate to="/victory/progress" replace />} />
                    <Route path="/victory/walk" element={<Navigate to="/victory/progress" replace />} />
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
                <Route path="/admin/founders" element={<AdminFounders />} />
                <Route path="/admin/skool" element={<AdminSkool />} />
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
          </RecoveryRedirect>
          </NavigationHistoryProvider>
        </Router>
      </TooltipProvider>
    </AuthProvider>
    </AppErrorBoundary>
  </QueryClientProvider>
  );
};

export default App;
