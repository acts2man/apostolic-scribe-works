import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useVoiceTraining } from "@/hooks/useVoiceTraining";
import { useAuth } from "@/contexts/AuthContext";
import VoiceProfileTab from "@/components/voice/VoiceProfileTab";
import LoadFailed from "@/components/LoadFailed";
import { Skeleton } from "@/components/ui/skeleton";

// The voice report, lifted out of the old Voice Profile page so it can live in
// the Knowledge Base beside the messages it describes.
//
// Self-contained on purpose: it owns the state the report needs so the host page
// does not have to thread a dozen props through. The old page did that threading,
// which is why the report could not be moved without a refactor.
//
// Two things were deliberately NOT carried over:
//  - VoiceStudio — a third tab of conversational voice work that duplicated the
//    Message Builder's coach.
//  - "Preview My Voice" — it generated a sample paragraph on a separate code
//    path from the one that writes real messages, so a good preview did not mean
//    a good message and a bad one did not mean a bad message. Removed rather
//    than left to imply a guarantee it could not make.
export default function VoiceReport() {
  const { loading: authLoading } = useAuth();
  const { entries, isLoading: entriesLoading } = useKnowledgeBase();
  const { selectedCount } = useVoiceTraining();
  const { profile, isLoading, loadError, isAnalyzing, analyzeVoice, loadProfile } = useVoiceProfile();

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

  // Checked before the "build your report" prompt renders: a failed load used to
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
      selectedCount={selectedCount}
      isAnalyzing={isAnalyzing}
      onAnalyze={() => { void analyzeVoice(); }}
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
