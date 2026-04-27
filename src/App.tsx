import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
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
import SettingsPage from "./pages/SettingsPage";
import VictoryDashboard from "./pages/VictoryDashboard";
import VictoryCheckin from "./pages/VictoryCheckin";
import VictoryBattles from "./pages/VictoryBattles";
import VictoryScripture from "./pages/VictoryScripture";
import VictoryPrayerBuilder from "./pages/VictoryPrayerBuilder";
import VictoryJournal from "./pages/VictoryJournal";
import SpiritualProfile from "./pages/SpiritualProfile";
import PatternInsights from "./pages/PatternInsights";
import VictoryPathways from "./pages/VictoryPathways";
import IdentityBuilder from "./pages/IdentityBuilder";
import BreakthroughTimeline from "./pages/BreakthroughTimeline";
import VictoryKnowledgeBase from "./pages/VictoryKnowledgeBase";
import MyWalk from "./pages/MyWalk";
import MyBattles from "./pages/MyBattles";
import MyFoundation from "./pages/MyFoundation";
import MyResources from "./pages/MyResources";
import About from "./pages/About";
import FeaturesPage from "./pages/FeaturesPage";
import ForMinisters from "./pages/ForMinisters";
import ForBelievers from "./pages/ForBelievers";
import VictoryAssistantPage from "./pages/VictoryAssistantPage";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import HowItWorksPage from "./pages/HowItWorksPage";
import ScrollToTop from "./components/ScrollToTop";
import SpiritualJourneyMap from "./pages/SpiritualJourneyMap";
import VoiceProfilePage from "./pages/VoiceProfilePage";
import SystemAuditDashboard from "./pages/SystemAuditDashboard";
import ManuscriptWorkspace from "./pages/ManuscriptWorkspace";
import { NavigationHistoryProvider } from "@/contexts/NavigationHistoryContext";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <NavigationHistoryProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/about" element={<About />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/for-ministers" element={<ForMinisters />} />
            <Route path="/for-believers" element={<ForBelievers />} />
            <Route path="/victory-assistant" element={<VictoryAssistantPage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/journey" element={<SpiritualJourneyMap />} />
              <Route path="/bible" element={<BibleReader />} />
              <Route path="/sermons" element={<SermonBuilder />} />
              <Route path="/message-builder" element={<SermonBuilder />} />
              <Route path="/sermon-builder" element={<SermonBuilder />} />
              <Route path="/messages" element={<SermonBuilder />} />
              <Route path="/study" element={<StudyTools />} />
              <Route path="/study-engine" element={<StudyEngine />} />
              <Route path="/knowledge" element={<KnowledgeBase />} />
              <Route path="/voice-profile" element={<VoiceProfilePage />} />
              <Route path="/library" element={<ApostolicLibrary />} />
              <Route path="/topics" element={<TopicsIdeas />} />
              <Route path="/illustrations" element={<Illustrations />} />
              <Route path="/notes" element={<NotesWorkspace />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/audit" element={<SystemAuditDashboard />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/victory" element={<VictoryDashboard />} />
              {/* New 4-hub structure */}
              <Route path="/victory/walk" element={<MyWalk />} />
              <Route path="/victory/battles" element={<MyBattles />} />
              <Route path="/victory/foundation" element={<MyFoundation />} />
              <Route path="/victory/resources" element={<MyResources />} />
              {/* Legacy routes — kept so deep links still resolve */}
              <Route path="/victory/checkin" element={<VictoryCheckin />} />
              <Route path="/victory/scripture" element={<VictoryScripture />} />
              <Route path="/victory/prayer" element={<VictoryPrayerBuilder />} />
              <Route path="/victory/journal" element={<VictoryJournal />} />
              <Route path="/victory/profile" element={<SpiritualProfile />} />
              <Route path="/victory/insights" element={<PatternInsights />} />
              <Route path="/victory/pathways" element={<VictoryPathways />} />
              <Route path="/victory/identity" element={<IdentityBuilder />} />
              <Route path="/victory/timeline" element={<BreakthroughTimeline />} />
              <Route path="/victory/knowledge" element={<VictoryKnowledgeBase />} />
            </Route>
            <Route path="/manuscript" element={<ManuscriptWorkspace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </NavigationHistoryProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
