import type { Block, Run } from "@/lib/manuscriptDoc";

/**
 * The manuscript as a Word file. Bold, highlight, italics, headings and lists are Word's own, so the preacher can go on
 * editing there or in Google Docs. Written by hand: it is six small XML parts in a zip.
 */
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const FONT = "Georgia";
const STYLE: Partial<Record<Block["kind"], string>> = { h1: "Title", h2: "Heading1", h3: "Heading2", quote: "Quote" };

// eslint-disable-next-line no-control-regex -- these characters make an XML file unreadable
const esc = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function run(r: Run): string {
  // In this order: Word is strict about it.
  const props = [
    r.bold && "<w:b/><w:bCs/>", r.italic && "<w:i/><w:iCs/>", r.strike && "<w:strike/>",
    r.highlight === "yellow" && '<w:highlight w:val="yellow"/>', r.underline && '<w:u w:val="single"/>',
    r.highlight && r.highlight !== "yellow" && `<w:shd w:val="clear" w:color="auto" w:fill="${r.highlight.toUpperCase()}"/>`,
  ].filter(Boolean).join("");
  const body = r.text.split("\n").map((t) => (t ? `<w:t xml:space="preserve">${esc(t)}</w:t>` : "")).join("<w:br/>");
  return body ? `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${body}</w:r>` : "";
}

function paragraph(b: Block, nums: Map<number, number>, newPage: boolean): string {
  // The paragraph after it starts the page; a break in a line of its own can spill and leave a blank page.
  if (b.kind === "page") return "";
  if (b.kind === "rule") return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CFC6B0"/></w:pBdr></w:pPr></w:p>';
  const style = STYLE[b.kind] ?? (b.list ? "ListParagraph" : "");
  const props = [
    style && `<w:pStyle w:val="${style}"/>`,
    newPage && "<w:pageBreakBefore/>",
    b.list?.marker && `<w:numPr><w:ilvl w:val="${Math.min(b.list.level, 8)}"/><w:numId w:val="${nums.get(b.list.id)}"/></w:numPr>`,
    b.list && !b.list.marker && `<w:ind w:left="${720 * (Math.min(b.list.level, 8) + 1)}"/>`,
    b.align && `<w:jc w:val="${b.align === "justify" ? "both" : b.align}"/>`,
  ].filter(Boolean).join("");
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${b.runs.map(run).join("")}</w:p>`;
}

const styles = `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:eastAsia="${FONT}" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="180" w:line="324" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:after="240" w:line="264" w:lineRule="auto"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="400" w:after="140" w:line="264" w:lineRule="auto"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:caps/><w:color w:val="7A602D"/><w:spacing w:val="20"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:pBdr><w:left w:val="single" w:sz="12" w:space="12" w:color="A2844A"/></w:pBdr><w:ind w:left="300"/></w:pPr><w:rPr><w:i/><w:iCs/><w:color w:val="555C66"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="80"/></w:pPr></w:style>
</w:styles>`;

const levels = (ordered: boolean) => Array.from({ length: 9 }, (_, l) => `<w:lvl w:ilvl="${l}"><w:start w:val="1"/><w:numFmt w:val="${ordered ? "decimal" : "bullet"}"/><w:lvlText w:val="${ordered ? `%${l + 1}.` : "•"}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (l + 1)}" w:hanging="360"/></w:pPr></w:lvl>`).join("");

/** The parts of the file by path. Kept apart from the zipping so a test can read them. */
export function wordParts(title: string, blocks: Block[]): Record<string, string> {
  // Each list gets its own number, or the second numbered list would carry on from the first.
  const nums = new Map<number, number>();
  const entries: string[] = [];
  for (const { list } of blocks) {
    if (!list?.marker || nums.has(list.id)) continue;
    const id = nums.size + 1, lvl = Math.min(list.level, 8);
    nums.set(list.id, id);
    entries.push(`<w:num w:numId="${id}"><w:abstractNumId w:val="${list.ordered ? 1 : 0}"/>${list.ordered ? `<w:lvlOverride w:ilvl="${lvl}"><w:startOverride w:val="${list.n}"/></w:lvlOverride>` : ""}</w:num>`);
  }
  const type = "application/vnd.openxmlformats-officedocument.wordprocessingml", rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  return {
    "[Content_Types].xml": `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${type}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${type}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${type}.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="${type}.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    "word/_rels/document.xml.rels": `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${rel}/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="${rel}/footer" Target="footer1.xml"/></Relationships>`,
    "docProps/core.xml": `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title></cp:coreProperties>`,
    "word/styles.xml": styles,
    "word/numbering.xml": `${HEAD}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${levels(false)}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${levels(true)}</w:abstractNum>${entries.join("")}</w:numbering>`,
    "word/footer1.xml": `${HEAD}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`,
    "word/document.xml": `${HEAD}<w:document ${NS}><w:body>${blocks.map((b, i) => paragraph(b, nums, blocks[i - 1]?.kind === "page")).join("")}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
}

export const WORD_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export async function wordFile(title: string, blocks: Block[]): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  for (const [path, xml] of Object.entries(wordParts(title, blocks))) zip.file(path, xml, { createFolders: false });
  return zip.generateAsync({ type: "blob", mimeType: WORD_TYPE, compression: "DEFLATE" });
}
