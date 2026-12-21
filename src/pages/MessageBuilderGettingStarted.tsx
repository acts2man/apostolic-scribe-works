import { GuidePage } from "@/components/resources/GuidePage";
import { useMessageBuilderGuide } from "@/hooks/useMessageBuilderGuide";
import { MESSAGE_GUIDE_SECTIONS } from "@/lib/messageBuilderGuideContent";

import { MESSAGE_GUIDE_FIGURES } from "@/lib/guideFigures";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

const VIDEO = { src: "/video/how-preach-app.mp4", poster: "/video/how-preach-app-poster.jpg", captions: "/video/how-preach-app.vtt",
  title: "How Preach works", note: "How Preach works, start to finish · 6 minutes" };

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
      // The walkthrough video (2026-12-21) takes the first section's picture: the whole builder, the research step
      // included. It is the in-app cut of "How Preach works" (no "AI"; "check every story and every fact").
      figures: sec.key === "overview" ? undefined : MESSAGE_GUIDE_FIGURES[sec.key],
      video: sec.key === "overview" ? VIDEO : undefined,
    };
  });

  return (
    <GuidePage
      eyebrow="Message Builder"
      title={<>From the <em>burden</em> on your heart to the pulpit</>}
      lede="How the builder works, start to finish: what each step is for, and what it gives you back. Watch the video first, then come back to any part whenever you want it."
      stats={[[MESSAGE_GUIDE_SECTIONS.length, "Steps"], ["7", "Message sections"], ["10", "Messages teaching you"]]}
      steps={steps}
      endLine="Ready when the burden is."
      endLabel="Open the Message Builder"
      endTo="/sermons"
    />
  );
}
