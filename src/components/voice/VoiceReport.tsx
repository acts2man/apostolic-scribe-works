import { useState } from "react";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useAuth } from "@/contexts/AuthContext";
import VoiceProfileTab from "@/components/voice/VoiceProfileTab";
import LoadFailed from "@/components/LoadFailed";
import { Skeleton } from "@/components/ui/skeleton";

// The voice report, lifted out of the old Voice Profile page so it can live in
// the Knowledge Base beside the messages it describes.
//
// Self-contained on purpose: it owns the state the report needs (useVoiceProfile
// plus the preview topic) so the host page does not have to thread a dozen props
// through. The old page did that threading, which is why the report could not be
// moved without a refactor.
//
// VoiceStudio is deliberately NOT carried over. It was a third tab for
// conversational voice work that duplicated what the Message Builder's coach
// already does.
export default function VoiceReport() {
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
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-border/40 bg-card/50 p-8 space-y-4">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-80" />
          <Skeleton className="h-4 w-full max-w-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/40 bg-card/30 p-6 space-y-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Checked before the "build your profile" prompt renders: a failed load used to
  // look exactly like having no profile, which told people to redo analysis they
  // had already done.
  if (loadError) {
    return (
      <LoadFailed
        what="your voice report"
        error={loadError}
        onRetry={() => loadProfile()}
      />
    );
  }

  return (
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
      onUpload={() => {
        // Upload lives in this same page now, so this is a tab switch rather
        // than a navigation away.
        const url = new URL(window.location.href);
        url.searchParams.set("tab", "upload-new");
        window.history.replaceState({}, "", url);
        window.dispatchEvent(new CustomEvent("kb:go-upload"));
      }}
    />
  );
}
