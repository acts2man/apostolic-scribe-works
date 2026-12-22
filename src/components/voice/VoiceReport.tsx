import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useVoiceTraining } from "@/hooks/useVoiceTraining";
import { useAuth } from "@/contexts/AuthContext";
import VoiceProfileTab from "@/components/voice/VoiceProfileTab";
import { displayError } from "@/lib/edgeFunctionError";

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
      <div className="mos-kb-rwait" role="status" aria-busy="true" aria-label="Loading your voice report">
        <div className="mx-skel" /><div className="mx-skel" /><div className="mx-skel" />
      </div>
    );
  }

  // Checked before the "build your report" prompt renders: a failed load used to
  // look exactly like having no profile, which told people to redo analysis they
  // had already done.
  if (loadError) {
    const detail = displayError(loadError, "");
    return (
      <div className="mx-nempty" role="alert">
        <div className="mx-em mos-kb-bang">!</div>
        <h3>Couldn’t load your voice report</h3>
        <p>Nothing has been lost. The report could not be fetched just now.{detail ? ` (${detail})` : ""}</p>
        <div className="mx-row"><button type="button" className="mx-btn mx-ghost" onClick={() => loadProfile()}>Try again</button></div>
      </div>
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
