import { ArrowRight } from "lucide-react";
import { VoiceProfile } from "@/hooks/useVoiceProfile";
import SectionHead from "./SectionHead";

function deriveChanges(profile: VoiceProfile): string[] {
  const changes: string[] = [];
  const log = profile.analysis_log || [];

  if (log.length > 0) {
    const latest = log[log.length - 1] as any;
    if (latest?.words_added) changes.push(`${latest.words_added.toLocaleString()} new words read`);
    if (latest?.confidence_delta && latest.confidence_delta > 0) changes.push(`Confidence rose by ${latest.confidence_delta}%`);
  }

  const cc = profile.category_confidence || {} as any;
  if (cc.structural === "strong" || cc.structural === "deeply_verified") changes.push("Structural precision strengthened");
  if (cc.theological === "strong" || cc.theological === "deeply_verified") changes.push("Doctrinal handling reinforced");

  const pm = profile.preaching_mind || {} as any;
  if (pm.entry_pattern?.dominant_pattern) changes.push(`Entry pattern read as ${String(pm.entry_pattern.dominant_pattern).replace(/_/g, " ")}`);
  if (pm.revelation_development?.dominant_method) changes.push(`Revelation style confirmed as ${String(pm.revelation_development.dominant_method).replace(/_/g, " ")}`);

  return changes.slice(0, 5);
}

interface Props {
  profile: VoiceProfile;
}

export default function RecentChanges({ profile }: Props) {
  const changes = deriveChanges(profile);
  if (changes.length === 0) return null;

  return (
    <section>
      <SectionHead eyebrow="Last Reading" />
      <div className="mx-rcard mos-kb-flush">
        <ul className="mx-rlist">
          {changes.map((c, i) => (
            <li key={i}><ArrowRight /><span>{c}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
