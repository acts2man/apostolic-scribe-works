import { GuidePage, type GuideFigure } from "@/components/resources/GuidePage";
import { useMessageBuilderGuide } from "@/hooks/useMessageBuilderGuide";
import { MESSAGE_GUIDE_SECTIONS } from "@/lib/messageBuilderGuideContent";

import builderOverview from "@/assets/mb-guide/builder-overview.png.asset.json";
import sevenMovements from "@/assets/mb-guide/seven-movements.png.asset.json";
import preachingStyles from "@/assets/mb-guide/preaching-styles.png.asset.json";
import manuscriptImg from "@/assets/mb-guide/manuscript.png.asset.json";
import pulpitMode from "@/assets/mb-guide/pulpit-mode.png.asset.json";
import mySermonsImg from "@/assets/mb-guide/my-sermons.png.asset.json";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

const SECTION_VISUALS: Record<string, GuideFigure[]> = {
  overview: [{ src: builderOverview.url, alt: "The Message Builder workspace — Assistant on the left, manuscript on the right" }],
  "seven-movements": [{ src: sevenMovements.url, alt: "The seven-section message outline" }],
  "six-styles": [{ src: preachingStyles.url, alt: "The preaching-style picker open in the Message Builder" }],
  "manuscript-pulpit": [
    { src: manuscriptImg.url, alt: "The Preach Editor — your message as one continuous document" },
    { src: pulpitMode.url, alt: "Pulpit Mode — full-screen teleprompter for the pulpit" },
  ],
  "where-it-goes": [{ src: mySermonsImg.url, alt: "The My Sermons list" }],
};

export default function MessageBuilderGettingStarted() {
  const { sections } = useMessageBuilderGuide();
  const byKey = new Map(sections.map((r) => [r.section_key, r]));

  // An admin's published, non-empty edit overrides the built-in default.
  const steps = MESSAGE_GUIDE_SECTIONS.map((sec) => {
    const row = byKey.get(sec.key);
    return {
      key: sec.key,
      title: row?.is_published && row?.title?.trim() ? row.title : sec.title,
      html: row?.is_published && hasHtml(row?.body_html) ? (row!.body_html as string) : sec.defaultHtml,
      figures: SECTION_VISUALS[sec.key],
    };
  });

  return (
    <GuidePage
      eyebrow="Message Builder"
      title={<>From the <em>burden</em> on your heart to the pulpit</>}
      lede="How the builder works, start to finish — what each step is for, and what it gives you back. Nothing here expires; come back whenever you want it."
      stats={[[MESSAGE_GUIDE_SECTIONS.length, "Steps"], ["7", "Message sections"], ["10", "Messages teaching you"]]}
      steps={steps}
      endLine="Ready when the burden is."
      endLabel="Open the Message Builder"
      endTo="/sermons"
    />
  );
}
