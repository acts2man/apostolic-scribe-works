import { GuidePage } from "@/components/resources/GuidePage";
import { useVictoryGuide } from "@/hooks/useVictoryGuide";
import { GUIDE_SECTIONS } from "@/lib/victoryGuideContent";
import { VICTORY_GUIDE_FIGURES } from "@/lib/guideFigures";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

export default function VictoryGettingStarted() {
  const { sections } = useVictoryGuide();
  const byKey = new Map(sections.map((r) => [r.section_key, r]));

  // An admin's published, non-empty edit overrides the built-in default.
  const steps = GUIDE_SECTIONS.map((sec) => {
    const row = byKey.get(sec.key);
    return {
      key: sec.key,
      title: row?.is_published && row?.title?.trim() ? row.title : sec.title,
      html: row?.is_published && hasHtml(row?.body_html) ? (row!.body_html as string) : sec.defaultHtml,
      figures: VICTORY_GUIDE_FIGURES[sec.key],
    };
  });

  return (
    <GuidePage
      eyebrow="Walk in Victory"
      title={<>Rebuild the <em>wall</em>, one night at a time</>}
      lede="How Victory works, start to finish — the watch you keep at night, the wall it builds, and what each part is for. Nothing here expires; come back whenever you want it."
      // The wall's own numbers: five gates, a tower of fifty-two watches, a two-minute watch.
      stats={[["5", "Gates"], ["52", "Nights in the tower"], ["2", "Minutes a night"]]}
      steps={steps}
      endLine="Tonight is a good night to start."
      endLabel="Open Walk in Victory"
      endTo="/victory"
    />
  );
}
