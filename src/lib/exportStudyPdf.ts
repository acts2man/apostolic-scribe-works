// PDF export utility for Study Tools.
// Builds a clean, branded "Word Study Report" using jsPDF with no external deps.
// Pure layout — no business logic or AI calls.

import { jsPDF } from "jspdf";

// Brand palette pulled from the app's gold accent + dark navy theme.
const GOLD: [number, number, number] = [201, 149, 43];      // #c9952b
const NAVY: [number, number, number] = [26, 35, 50];        // #1a2332
const TEXT: [number, number, number] = [38, 38, 42];
const MUTED: [number, number, number] = [120, 120, 130];
const RULE: [number, number, number] = [220, 215, 200];

// ===== Public API =====

export interface StudyExportSection {
  /** Section heading shown in gold */
  heading: string;
  /** Optional sub-heading, shown muted */
  subheading?: string;
  /** Plain-text or lightly structured content blocks */
  blocks: ExportBlock[];
}

export type ExportBlock =
  | { type: "paragraph"; text: string }
  | { type: "verse"; reference: string; text: string }
  | { type: "label"; label: string; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "subheading"; text: string };

export interface StudyExportInput {
  verseReference: string;
  verseText: string;
  userName?: string | null;
  sections: StudyExportSection[];
}

export function exportStudyToPdf(input: StudyExportInput): void {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 56;
  const contentW = pageW - margin * 2;

  // ---------- COVER ----------
  drawCover(doc, pageW, pageH, input);

  // ---------- BODY ----------
  doc.addPage();
  let y = margin;

  // Body header — verse reference + KJV text
  y = drawBodyHeader(doc, margin, y, contentW, input.verseReference, input.verseText);
  y += 18;

  for (const section of input.sections) {
    y = ensureRoom(doc, y, pageH, margin, 80);
    y = drawSectionHeading(doc, margin, y, contentW, section.heading, section.subheading);

    for (const block of section.blocks) {
      y = drawBlock(doc, margin, y, contentW, pageH, block);
      y += 6;
    }
    y += 14;
  }

  // ---------- FOOTERS ON ALL PAGES (skip cover) ----------
  const total = doc.getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    drawFooter(doc, pageW, pageH, margin, i - 1, total - 1, input.verseReference);
  }

  const safeRef = input.verseReference.replace(/[^a-z0-9]+/gi, "");
  const date = new Date().toISOString().slice(0, 10);
  doc.save(`MinistryOS-Study-${safeRef}-${date}.pdf`);
}

// ===== Layout helpers =====

function drawCover(doc: jsPDF, pageW: number, pageH: number, input: StudyExportInput) {
  // Navy band at top
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 220, "F");

  // Gold accent rule
  doc.setFillColor(...GOLD);
  doc.rect(0, 220, pageW, 4, "F");

  // Wordmark
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("MINISTRY OS", pageW / 2, 96, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(201, 149, 43);
  doc.text("APOSTOLIC STUDY ENGINE", pageW / 2, 116, { align: "center" });

  // Title block (lower section)
  doc.setTextColor(...NAVY);
  doc.setFont("times", "italic");
  doc.setFontSize(14);
  doc.text("Word Study Report", pageW / 2, 320, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...NAVY);
  doc.text(input.verseReference, pageW / 2, 380, { align: "center" });

  // Verse text preview (wrapped, centered)
  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(...TEXT);
  const wrapped = doc.splitTextToSize(`"${input.verseText}"`, pageW - 160);
  doc.text(wrapped, pageW / 2, 420, { align: "center" });

  // Footer block
  const dateStr = new Date().toLocaleDateString(undefined, {
    year: "numeric", month: "long", day: "numeric",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(`Generated ${dateStr}`, pageW / 2, pageH - 90, { align: "center" });
  if (input.userName) {
    doc.text(`Prepared for ${input.userName}`, pageW / 2, pageH - 74, { align: "center" });
  }

  // Bottom gold rule
  doc.setFillColor(...GOLD);
  doc.rect(pageW / 2 - 30, pageH - 56, 60, 2, "F");
}

function drawBodyHeader(
  doc: jsPDF, x: number, y: number, w: number, ref: string, text: string,
): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...GOLD);
  doc.text(ref.toUpperCase(), x, y);
  y += 10;

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1.2);
  doc.line(x, y, x + 36, y);
  y += 18;

  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(...TEXT);
  const lines = doc.splitTextToSize(`"${text}"`, w);
  doc.text(lines, x, y);
  y += lines.length * 16;
  return y;
}

function drawSectionHeading(
  doc: jsPDF, x: number, y: number, w: number, heading: string, subheading?: string,
): number {
  // Gold rule
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.8);
  doc.line(x, y, x + w, y);
  y += 14;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...GOLD);
  doc.text(heading.toUpperCase(), x, y);
  y += 4;

  if (subheading) {
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(subheading, x, y);
  }
  y += 12;
  return y;
}

function drawBlock(
  doc: jsPDF, x: number, y: number, w: number, pageH: number, block: ExportBlock,
): number {
  switch (block.type) {
    case "paragraph": {
      doc.setFont("times", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...TEXT);
      const lines = doc.splitTextToSize(block.text, w);
      for (const line of lines) {
        y = ensureRoom(doc, y, pageH, 56, 18);
        doc.text(line, x, y);
        y += 15;
      }
      return y;
    }
    case "subheading": {
      y = ensureRoom(doc, y, pageH, 56, 28);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...NAVY);
      doc.text(block.text, x, y);
      y += 16;
      return y;
    }
    case "label": {
      y = ensureRoom(doc, y, pageH, 56, 30);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...GOLD);
      doc.text(block.label.toUpperCase(), x, y);
      y += 12;
      doc.setFont("times", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...TEXT);
      const lines = doc.splitTextToSize(block.text, w);
      for (const line of lines) {
        y = ensureRoom(doc, y, pageH, 56, 18);
        doc.text(line, x, y);
        y += 15;
      }
      return y;
    }
    case "verse": {
      y = ensureRoom(doc, y, pageH, 56, 60);
      // Subtle background bar
      const bgPad = 8;
      const lines = doc.splitTextToSize(`"${block.text}"`, w - 24);
      const blockH = 18 + lines.length * 14 + 8;
      doc.setFillColor(248, 244, 232);
      doc.rect(x, y - 12, w, blockH, "F");
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(2);
      doc.line(x, y - 12, x, y - 12 + blockH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...GOLD);
      doc.text(block.reference.toUpperCase(), x + 12, y);
      y += 14;

      doc.setFont("times", "italic");
      doc.setFontSize(10.5);
      doc.setTextColor(...TEXT);
      for (const line of lines) {
        doc.text(line, x + 12, y);
        y += 14;
      }
      y += bgPad;
      return y;
    }
    case "list": {
      doc.setFont("times", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...TEXT);
      block.items.forEach((item, i) => {
        const bullet = block.ordered ? `${i + 1}.` : "•";
        const lines = doc.splitTextToSize(item, w - 22);
        lines.forEach((line: string, j: number) => {
          y = ensureRoom(doc, y, pageH, 56, 18);
          if (j === 0) {
            doc.setTextColor(...GOLD);
            doc.setFont("helvetica", "bold");
            doc.text(bullet, x, y);
            doc.setFont("times", "normal");
            doc.setTextColor(...TEXT);
          }
          doc.text(line, x + 18, y);
          y += 15;
        });
        y += 2;
      });
      return y;
    }
  }
}

function drawFooter(
  doc: jsPDF, pageW: number, pageH: number, margin: number,
  pageNum: number, total: number, ref: string,
) {
  const y = pageH - 36;
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageW - margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(`Ministry OS · ${ref}`, margin, y + 14);
  doc.text(`Page ${pageNum} of ${total}`, pageW - margin, y + 14, { align: "right" });
}

function ensureRoom(
  doc: jsPDF, y: number, pageH: number, margin: number, needed: number,
): number {
  if (y + needed > pageH - 60) {
    doc.addPage();
    return margin;
  }
  return y;
}
