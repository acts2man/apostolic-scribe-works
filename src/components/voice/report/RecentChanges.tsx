import { Clock } from "lucide-react";
import { VoiceProfile } from "@/hooks/useVoiceProfile";

function deriveChanges(profile: VoiceProfile): string[] {
  const changes: string[] = [];
  const log = profile.analysis_log || [];

  if (log.length > 0) {
    const latest = log[log.length - 1] as any;
    if (latest?.words_added) changes.push(`${latest.words_added.toLocaleString()} new words analyzed`);
    if (latest?.confidence_delta && latest.confidence_delta > 0) changes.push(`Confidence increased by ${latest.confidence_delta}%`);
  }

  const cc = profile.category_confidence || {} as any;
  if (cc.structural === "strong" || cc.structural === "deeply_verified") changes.push("Structural precision profile strengthened");
  if (cc.theological === "strong" || cc.theological === "deeply_verified") changes.push("Doctrinal handling pattern reinforced");

  const pm = profile.preaching_mind || {} as any;
  if (pm.entry_pattern?.dominant_pattern) changes.push(`Entry pattern detected: ${String(pm.entry_pattern.dominant_pattern).replace(/_/g, " ")}`);
  if (pm.revelation_development?.dominant_method) changes.push(`Revelation style confirmed: ${String(pm.revelation_development.dominant_method).replace(/_/g, " ")}`);

  return changes.slice(0, 5);
}

interface Props {
  profile: VoiceProfile;
}

export default function RecentChanges({ profile }: Props) {
  const changes = deriveChanges(profile);
  if (changes.length === 0) return null;

  return (
    <section className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <Clock className="h-4 w-4 text-accent" />
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Recent Profile Updates
        </h3>
      </div>
      <ul className="space-y-2">
        {changes.map((c, i) => (
          <li key={i} className="text-sm text-foreground/75 flex items-start gap-2.5">
            <span className="text-accent text-xs mt-1 shrink-0">→</span>
            {c}
          </li>
        ))}
      </ul>
    </section>
  );
}
