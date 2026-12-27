import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";

const SECTION_HEADINGS: Record<string, string> = {
  scripture: "Scripture",
  context: "Context",
  tension: "Tension",
  revelation: "Revelation",
  application: "Application",
  propheticBuild: "Prophetic Build",
  altarCall: "Altar Call",
  apostolicInsight: "Apostolic Insight",
  extraNotes: "Notes",
};

/** Convert sections to a single HTML document for the TipTap editor.
 *  Prefers the durable per-section `contentHtml`; falls back to plain `content`. */
export function sectionsToHTML(sections: DraftSection[], title: string, anchorStatement: string): string {
  let html = "";
  if (title) html += `<h1>${escapeHtml(title)}</h1>`;
  if (anchorStatement) html += `<p><em>"${escapeHtml(anchorStatement)}"</em></p><hr/>`;

  const visible = sections.filter(s => s.visible && !s.suppressed && (s.contentHtml?.trim() || s.content?.trim()));
  for (const section of visible) {
    const heading = SECTION_HEADINGS[section.id] || section.label;
    html += `<h2>${escapeHtml(heading)}</h2>`;
    if (section.contentHtml && section.contentHtml.trim()) {
      // Use the durable rich content as-is — keeps bold/italic/lists/highlight intact.
      html += section.contentHtml;
    } else {
      const paragraphs = (section.content || "").split(/\n\n+/).filter(Boolean);
      for (const p of paragraphs) {
        const lines = p.split(/\n/).map(escapeHtml).join("<br/>");
        html += `<p>${lines}</p>`;
      }
    }
  }
  return html;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Read the editor's single document back onto the sections, inline formatting included. */
export function sectionsFromHTML(
  html: string, sections: DraftSection[], title: string, anchorStatement: string,
): { newTitle: string; newAnchor: string; newSections: DraftSection[] } | null {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstChild as HTMLElement | null;
  if (!root) return null;

  // Build a label → id map (case/space insensitive)
  const labelToId: Record<string, string> = {};
  Object.entries(SECTION_HEADINGS).forEach(([id, label]) => {
    labelToId[label.toLowerCase().trim()] = id;
  });
  sections.forEach(s => {
    labelToId[(s.label || "").toLowerCase().trim()] = s.id;
  });

  let extractedTitle = title;
  let extractedAnchor = anchorStatement;
  // For each section we collect a list of HTML element strings (preserving inline formatting).
  const sectionHtml: Record<string, string[]> = {};
  let currentSectionId: string | null = null;
  let sawTitle = false;
  let sawAnchor = false;
  let sawSection = false;

  Array.from(root.children).forEach(child => {
    const tag = child.tagName.toLowerCase();
    if (tag === "h1" && !sawTitle) {
      extractedTitle = (child.textContent || "").trim() || title;
      sawTitle = true;
      return;
    }
    // The anchor statement sits above the first section heading. Without that check a message with no
    // anchor lost its first line with italics in it (a quoted scripture, usually) on every save.
    if (!sawAnchor && !sawSection && tag === "p" && child.querySelector("em")) {
      const t = (child.textContent || "").trim().replace(/^["']|["']$/g, "");
      if (t) extractedAnchor = t;
      sawAnchor = true;
      return;
    }
    if (tag === "hr") return;
    if (tag === "h2") {
      sawSection = true;
      const label = (child.textContent || "").toLowerCase().trim();
      currentSectionId = labelToId[label] || null;
      if (currentSectionId && !sectionHtml[currentSectionId]) {
        sectionHtml[currentSectionId] = [];
      }
      return;
    }
    if (currentSectionId) {
      // Preserve the full outerHTML of this child (with <strong>, <em>, <u>, <mark>, <ul>, <li>, …)
      const outer = (child as HTMLElement).outerHTML?.trim();
      if (outer) sectionHtml[currentSectionId].push(outer);
    }
  });

  // Determine the order in which sections appear in the editor (so reorders persist).
  const editorOrder: string[] = [];
  Array.from(root.children).forEach(child => {
    if (child.tagName.toLowerCase() === "h2") {
      const id = labelToId[(child.textContent || "").toLowerCase().trim()];
      if (id && !editorOrder.includes(id)) editorOrder.push(id);
    }
  });

  const updated = sections.map(s => {
    const blocks = sectionHtml[s.id];
    if (blocks === undefined) {
      // Section header is no longer present in the editor → user removed it. Suppress it
      // so it stays removed across modes (Draft / Outline / Preach).
      return { ...s, visible: false, suppressed: true, content: "", contentHtml: "" };
    }
    const joinedHtml = blocks.join("");
    const plainDoc = new DOMParser().parseFromString(`<div>${joinedHtml}</div>`, "text/html");
    const plainRoot = plainDoc.body.firstChild as HTMLElement | null;
    if (plainRoot) {
      plainRoot.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
      Array.from(plainRoot.children).forEach((c, i) => {
        if (i > 0) c.before(plainDoc.createTextNode("\n\n"));
      });
    }
    const plain = (plainRoot?.textContent || "").trim();
    return {
      ...s,
      content: plain,
      contentHtml: joinedHtml,
      visible: true,
      suppressed: false,
    };
  });

  // Reorder: sections present in the editor follow the editor order; suppressed/missing
  // ones keep their relative order at the end so restoring them preserves intent.
  const inEditor = editorOrder
    .map(id => updated.find(s => s.id === id))
    .filter(Boolean) as DraftSection[];
  const notInEditor = updated.filter(s => !editorOrder.includes(s.id));
  const newSections = [...inEditor, ...notInEditor];

  return { newTitle: extractedTitle, newAnchor: extractedAnchor, newSections };
}
