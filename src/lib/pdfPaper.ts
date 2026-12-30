import type { jsPDF as Pdf } from "jspdf";

/** What every printed paper needs: typefaces for the PDF, and the print window. */
const bytes = new Map<string, Promise<string>>();
export const fontData = (url: string) => {
  if (!bytes.has(url)) {
    const p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error("The typefaces for the paper could not be loaded. Check your connection and try again.");
      const b = new Uint8Array(await r.arrayBuffer());
      let s = "";
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
      return btoa(s);
    });
    p.catch(() => bytes.delete(url));
    bytes.set(url, p);
  }
  return bytes.get(url)!;
};

/**
 * Opens the print window on the finished papers. Phones and tablets cannot print from inside the page, so there
 * the papers open in a tab of their own (made at the moment of the tap, or the browser blocks it).
 */
export function openPrint(): { show: (pdf: Pdf) => void; cancel: () => void } {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const tab = touch ? window.open("", "_blank") : null;
  return {
    cancel: () => tab?.close(),
    show: (pdf) => {
      const url = URL.createObjectURL(pdf.output("blob"));
      window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
      if (tab) { tab.location.href = url; return; }
      document.getElementById("sb-print")?.remove();
      const f = document.createElement("iframe");
      f.id = "sb-print";
      f.title = "Papers to print";
      f.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
      f.onload = () => window.setTimeout(() => {
        try { f.contentWindow!.focus(); f.contentWindow!.print(); } catch { window.open(url, "_blank"); }
      }, 250);
      f.src = url;
      document.body.appendChild(f);
    },
  };
}

/** Hands the browser a finished file to keep. */
export function saveFile(blob: Blob, name: string): string {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
  return url;
}
