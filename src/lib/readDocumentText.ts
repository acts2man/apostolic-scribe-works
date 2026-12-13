/**
 * Read plain text out of a dropped or picked document.
 *
 * Lifted verbatim from the Victory Knowledge Base page when that page's five
 * tabs were removed — the extraction itself was the only part worth keeping.
 */

async function extractTextFromDocx(file: File): Promise<string> {
  const JSZip = (await import("jszip")).default;
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const documentXml = await zip.file("word/document.xml")?.async("string");
  if (!documentXml) throw new Error("Invalid DOCX file");
  const paragraphs: string[] = [];
  const pMatches = documentXml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || [];
  for (const p of pMatches) {
    const texts = (p.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [])
      .map((t) => t.replace(/<[^>]+>/g, ""))
      .join("");
    if (texts.trim()) paragraphs.push(texts.trim());
  }
  return paragraphs.join("\n\n");
}

async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const rawText = new TextDecoder("latin1").decode(bytes);
  const textBlocks: string[] = [];
  const btEtRegex = /BT\s([\s\S]*?)ET/g;
  let match;
  while ((match = btEtRegex.exec(rawText)) !== null) {
    const block = match[1];
    const tjMatches = block.match(/\(([^)]*)\)\s*Tj/g) || [];
    const tdMatches = block.match(/\[([^\]]*)\]\s*TJ/g) || [];
    for (const tj of tjMatches) {
      const text = tj.match(/\(([^)]*)\)/)?.[1] || "";
      if (text.trim()) textBlocks.push(text);
    }
    for (const td of tdMatches) {
      const parts = (td.match(/\(([^)]*)\)/g) || []).map((x) => x.slice(1, -1)).join("");
      if (parts.trim()) textBlocks.push(parts);
    }
  }
  if (textBlocks.length === 0) {
    throw new Error("Could not extract text from this PDF. It may be scanned or image-based.");
  }
  return textBlocks.join(" ").replace(/\s{2,}/g, " ").trim();
}

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".txt,.doc,.docx,.pdf,.md";

/** Throws with a message meant to be shown to the person. */
export async function readDocumentText(file: File): Promise<string> {
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("File too large. Maximum 5MB.");
  const ext = file.name.split(".").pop()?.toLowerCase();
  let text = "";
  if (ext === "txt" || ext === "md") {
    text = await file.text();
  } else if (ext === "docx") {
    text = await extractTextFromDocx(file);
  } else if (ext === "pdf") {
    text = await extractTextFromPdf(file);
  } else {
    const raw = await file.text();
    // eslint-disable-next-line no-control-regex -- spotting binary files is the point
    const binaryChars = (raw.match(/[\x00-\x08\x0E-\x1F]/g) || []).length;
    if (binaryChars > raw.length * 0.05) {
      throw new Error("That file type isn't supported. Paste the text instead.");
    }
    text = raw;
  }
  if (!text.trim()) throw new Error("No readable text in that file. Paste the text instead.");
  return text;
}
