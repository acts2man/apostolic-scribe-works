import { useState } from "react";
import { Mic2 } from "lucide-react";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import LoadFailed from "@/components/LoadFailed";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useAuth } from "@/contexts/AuthContext";
import VoiceProfileTab from "@/components/voice/VoiceProfileTab";
import VoiceStudio from "@/components/voice/VoiceStudio";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import VoiceTrainingPanel from "@/components/voice/VoiceTrainingPanel";
import { BackButton } from "@/components/shared/BackButton";

function VoiceProfileSkeleton() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-5 w-5 rounded-full" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-4 w-80" />
      </div>

      {/* Hero card */}
      <div className="rounded-2xl border border-border/40 bg-card/50 p-8 space-y-5">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
        <Skeleton className="h-4 w-full max-w-lg" />
        <Skeleton className="h-4 w-full max-w-md" />
        <div className="flex gap-3 pt-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      </div>

      {/* Analysis grid */}
      <div className="space-y-4">
        <Skeleton className="h-3 w-28" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/40 bg-card/30 p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-28" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
              <div className="flex gap-1.5 pt-1">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strengths */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border/40 bg-card/30 p-6 space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function VoiceProfilePage() {
  const { loading: authLoading } = useAuth();
  const { entries, isLoading: entriesLoading } = useKnowledgeBase();
  const {
    profile, isLoading, loadError, isAnalyzing, analyzeVoice,
    previewText, previewProvenance, isPreviewing, previewVoice, loadProfile,
  } = useVoiceProfile();
  const [previewTopic, setPreviewTopic] = useState("");

  const handleAnalyze = async () => { await analyzeVoice(); };
  const handlePreview = async () => {
    if (!previewTopic.trim()) return;
    await previewVoice(previewTopic.trim());
  };

  if (authLoading || isLoading || entriesLoading) {
    return <VoiceProfileSkeleton />;
  }

  // Checked before the page renders its "build your profile" prompt: a failed
  // load used to look exactly like having no profile, which told people to
  // record messages they had already recorded.
  if (loadError) {
    return (
      <div className="mos-voice-workspace max-w-[1200px] mx-auto space-y-8">
        <BackButton className="mb-2" />
        <LoadFailed
          what="your voice profile"
          error={loadError}
          onRetry={() => loadProfile()}
        />
      </div>
    );
  }

  return (
    <div className="mos-voice-workspace max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="mos-page-heading">
        <div>
        <p className="mos-eyebrow">Your preaching identity</p>
        <div className="flex items-center gap-2.5 mb-1">
          <Mic2 className="h-5 w-5 text-accent" />
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Voice Profile
          </h1>
        </div>
        <p className="text-muted-foreground text-sm max-w-xl">
          How you think, build, and deliver truth. Help your workspace understand what makes your voice yours.
        </p>
        </div>
      </div>

      <Tabs defaultValue="studio" className="w-full">
        <TabsList className="bg-card/50 border border-border/40">
          <TabsTrigger value="studio" className="gap-1.5 data-[state=active]:bg-accent/10 data-[state=active]:text-accent">
            <Mic2 className="h-3.5 w-3.5" /> Voice Studio
          </TabsTrigger>
          <TabsTrigger value="training" className="gap-1.5 data-[state=active]:bg-accent/10 data-[state=active]:text-accent">
            Voice Training
          </TabsTrigger>
          <TabsTrigger value="report" className="gap-1.5 data-[state=active]:bg-accent/10 data-[state=active]:text-accent">
            Report
          </TabsTrigger>
        </TabsList>

        <TabsContent value="studio" className="mt-6">
          <VoiceStudio />
        </TabsContent>

        <TabsContent value="training" className="mt-6">
          <VoiceTrainingPanel />
        </TabsContent>

        <TabsContent value="report" className="mt-6">
          <VoiceProfileTab
            profile={profile}
            entries={entries}
            isAnalyzing={isAnalyzing}
            isPreviewing={isPreviewing}
            previewText={previewText}
            previewProvenance={previewProvenance}
            previewTopic={previewTopic}
            setPreviewTopic={setPreviewTopic}
            onAnalyze={handleAnalyze}
            onPreview={handlePreview}
            onUpload={() => window.location.href = "/knowledge"}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
