import { useState } from "react";
import { Copy, FileDown, FileText, Loader2, Printer, Send, Share2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { displayError } from "@/lib/edgeFunctionError";
import { inlineMarks } from "@/lib/emphasis";
import { safeHtml } from "@/lib/safeHtml";
import { fileName, hasWords, manuscriptText, readManuscript } from "@/lib/manuscriptDoc";
import { drawManuscript } from "@/lib/manuscriptPdf";
import { wordFile } from "@/lib/manuscriptWord";
import { openPrint, saveFile } from "@/lib/pdfPaper";
import "@/styles/app/share.css";

export interface ShareSource { title: string; html: string }
export type ShareHow = "pdf" | "word" | "print" | "copy" | "send";

export const SHARE_ITEMS: Array<{ how: ShareHow; label: string; note: string; icon: LucideIcon }> = [
  { how: "pdf", label: "Download PDF", note: "Looks the same everywhere", icon: FileDown },
  { how: "word", label: "Download Word", note: "Keep editing in Word or Google Docs", icon: FileText },
  { how: "print", label: "Print", note: "Letter-size pages", icon: Printer },
  { how: "copy", label: "Copy text", note: "With its bold and highlight", icon: Copy },
  { how: "send", label: "Send the PDF", note: "Messages, email and your other apps", icon: Send },
];

/** Phones, tablets and some computers can hand a file straight to another app. */
export const canSendFiles = () => {
  try { return !!navigator.canShare?.({ files: [new File(["x"], "x.pdf", { type: "application/pdf" })] }); } catch { return false; }
};

/** The words exactly as they are on the page at this moment, saved or not, as the file or copy that was asked for. */
export async function shareManuscript(how: ShareHow, source: () => ShareSource): Promise<void> {
  const { title, html } = source();
  const blocks = readManuscript(html);
  if (!hasWords(blocks)) { toast.info("There is nothing written here to share yet."); return; }
  // At once, inside the tap: a phone's browser refuses a tab opened any later.
  const win = how === "print" ? openPrint() : null;
  try {
    if (how === "copy") { await copy(html, manuscriptText(blocks)); toast.success("Message copied", { description: "Paste it anywhere. The bold and highlight come along." }); return; }
    if (how === "word") {
      const name = fileName(title, "docx");
      saveFile(await wordFile(title, blocks), name);
      toast.success("Saved to your downloads", { description: name });
      return;
    }
    const { pdf, missing } = await drawManuscript(title, blocks);
    const name = fileName(title, "pdf");
    if (win) win.show(pdf);
    else {
      const blob = pdf.output("blob");
      if (!(how === "send" && await send(new File([blob], name, { type: "application/pdf" })))) {
        const url = saveFile(blob, name);
        toast.success("Saved to your downloads", { description: name, action: { label: "Open", onClick: () => window.open(url, "_blank") } });
      }
    }
    if (missing.length) toast.warning(`The PDF has no letter shape for ${missing.slice(0, 6).join(" ")}`, { description: "Everything else is there. Download Word keeps those characters." });
  } catch (e) {
    win?.cancel();
    console.error("[Share]", e);
    toast.error(displayError(e, how === "copy" ? "The message could not be copied. Please try again." : "The file could not be made. Please try again."));
  }
}

/** True when it was sent, or the member closed the sheet. False when this device would not take it. */
async function send(file: File): Promise<boolean> {
  try { await navigator.share({ files: [file] }); return true; } catch (e) { return (e as Error)?.name === "AbortError"; }
}

async function copy(html: string, text: string) {
  try {
    await navigator.clipboard.write([new ClipboardItem({
      "text/html": new Blob([inlineMarks(safeHtml(html))], { type: "text/html" }),
      "text/plain": new Blob([text], { type: "text/plain" }),
    })]);
  } catch {
    // A browser that cannot copy formatting still copies the words.
    await navigator.clipboard.writeText(text);
  }
}

export function ShareMenu({ source, className }: { source: () => ShareSource; className?: string }) {
  const [busy, setBusy] = useState(false);
  const run = async (how: ShareHow) => { if (busy) return; setBusy(true); try { await shareManuscript(how, source); } finally { setBusy(false); } };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={className} title="Share, download or print" aria-label="Share" aria-busy={busy || undefined}>
          {busy ? <Loader2 className="animate-spin" /> : <Share2 />}<span>Share</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} collisionPadding={10} className="mx mos-share">
        {SHARE_ITEMS.filter((i) => i.how !== "send" || canSendFiles()).map(({ how, label, note, icon: Icon }) => (
          <DropdownMenuItem key={how} className="mos-share-it" onSelect={() => void run(how)}>
            <Icon /><span><b>{label}</b><small>{note}</small></span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
