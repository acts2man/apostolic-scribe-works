import { GuidePage } from "@/components/resources/GuidePage";
import { useVictoryGuide } from "@/hooks/useVictoryGuide";
import { GUIDE_SECTIONS } from "@/lib/victoryGuideContent";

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
    };
  });

  return (
    <GuidePage
      eyebrow="Walk in Victory"
      title="Getting Started"
      lede="Your map of how everything here works — and how to begin. Come back anytime."
      // Counted from the guide itself: its steps, the three screens it describes and the five areas of the walk.
      stats={[[GUIDE_SECTIONS.length, "Steps"], ["3", "Screens"], ["5", "Areas of your walk"]]}
      steps={steps}
      endLine="Everything else grows from here."
      endLabel="Open Walk in Victory"
      endTo="/victory"
    />
  );
}
