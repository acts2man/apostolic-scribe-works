import { useState } from "react";
import { Mic2 } from "lucide-react";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import VoiceProfileTab from "@/components/voice/VoiceProfileTab";

export default function VoiceProfilePage() {
  const { entries } = useKnowledgeBase();
  const {
    profile, isLoading, isAnalyzing, analyzeVoice,
    previewText, previewProvenance, isPreviewing, previewVoice,
  } = useVoiceProfile();
  const [previewTopic, setPreviewTopic] = useState("");

  const handleAnalyze = async () => { await analyzeVoice(); };
  const handlePreview = async () => {
    if (!previewTopic.trim()) return;
    await previewVoice(previewTopic.trim());
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <Mic2 className="h-5 w-5 text-accent" />
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Voice Profile
          </h1>
        </div>
        <p className="text-muted-foreground text-sm max-w-xl">
          Your preaching identity — how you think, build, and deliver truth. This profile shapes every output the system generates for you.
        </p>
      </div>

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
    </div>
  );
}
