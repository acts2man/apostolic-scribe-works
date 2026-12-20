import { GuidePage } from "@/components/resources/GuidePage";
import { useVictoryGuide } from "@/hooks/useVictoryGuide";
import { GUIDE_SECTIONS } from "@/lib/victoryGuideContent";
import { VICTORY_GUIDE_FIGURES } from "@/lib/guideFigures";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

const VIDEO = { src: "/video/walk-in-victory.mp4", poster: "/video/walk-in-victory-poster.jpg", captions: "/video/walk-in-victory.vtt",
  title: "Walk in Victory: how to use it", note: "Walk in Victory, start to finish · 9 minutes" };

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
      // The walkthrough video (2026-12-20, owner: it is this page's tutorial video) takes the first section's
      // place for pictures: the goal, then every screen in use.
      figures: sec.key === "why" ? undefined : VICTORY_GUIDE_FIGURES[sec.key],
      video: sec.key === "why" ? VIDEO : undefined,
    };
  });

  return (
    <GuidePage
      eyebrow="Walk in Victory"
      title={<>Rule over yourself, <em>one day at a time</em></>}
      lede="How Walk in Victory works, start to finish: the goal, your strength for the day, the check-in, the wall it builds, Michael, and your progress. Watch the video first, then come back to any part whenever you want it."
      // The daily walk's own numbers (redesign, 2026-12-18): five gates, three strengths, a one-minute check-in.
      stats={[["5", "Gates"], ["3", "Strengths: prayer, the Word, fasting"], ["1", "Minute to check in"]]}
      steps={steps}
      endLine="Today is a good day to start."
      endLabel="Open Walk in Victory"
      endTo="/victory"
    />
  );
}
