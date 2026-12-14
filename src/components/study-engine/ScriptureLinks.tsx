import { useEffect, useState, type RefObject } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { findRef, refsIn } from "@/lib/scriptureRef";
import { ReaderSheet } from "@/components/bible/ReaderSheet";
import "@/styles/app/reader.css";

/**
 * Turns every Scripture reference in a study into a link (2026-12-14). The study
 * is drawn from model text and HTML, so this works on the rendered page: it walks
 * the study's HTML-set text (never nodes React renders itself), wraps each reference
 * in a button, and keeps doing so as sections arrive. A tap opens the verse in a sheet, with a way into the Reader.
 */
export function useScriptureLinks(root: RefObject<HTMLElement>, onOpen: (label: string) => void, enabled = true) {
  useEffect(() => {
    const el = root.current;
    if (!el || !enabled) return;
    const SKIP = new Set(["BUTTON", "A", "TEXTAREA", "INPUT", "SCRIPT", "STYLE"]);
    let busy = false;
    const linkify = () => {
      if (busy) return;
      busy = true;
      try {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
          acceptNode: (n) => {
            const p = n.parentElement;
            if (!p || SKIP.has(p.tagName) || p.closest(".mos-refl, [contenteditable='true'], .mos-noref")) return NodeFilter.FILTER_REJECT;
            // Only inside study text that is set as HTML (MarkdownProse / HtmlProse): React
            // does not track nodes there, so wrapping them cannot upset its next render.
            if (!p.closest(".mos-study-prose, .mos-study-html")) return NodeFilter.FILTER_REJECT;
            return /\d/.test(n.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          },
        });
        const nodes: Text[] = [];
        while (walker.nextNode()) nodes.push(walker.currentNode as Text);
        for (const node of nodes) {
          const text = node.nodeValue ?? "";
          const hits = refsIn(text);
          if (!hits.length) continue;
          const frag = document.createDocumentFragment();
          let at = 0;
          for (const h of hits) {
            if (h.start > at) frag.appendChild(document.createTextNode(text.slice(at, h.start)));
            const b = document.createElement("button");
            b.type = "button";
            b.className = "mos-refl";
            b.dataset.ref = h.label;
            b.textContent = text.slice(h.start, h.end);
            frag.appendChild(b);
            at = h.end;
          }
          if (at < text.length) frag.appendChild(document.createTextNode(text.slice(at)));
          node.parentNode?.replaceChild(frag, node);
        }
      } finally { busy = false; }
    };
    linkify();
    const mo = new MutationObserver(() => { mo.disconnect(); linkify(); mo.observe(el, { childList: true, subtree: true }); });
    mo.observe(el, { childList: true, subtree: true });
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement | null)?.closest?.(".mos-refl") as HTMLElement | null;
      if (!b?.dataset.ref) return;
      e.preventDefault();
      e.stopPropagation();
      onOpen(b.dataset.ref);
    };
    el.addEventListener("click", onClick);
    return () => { mo.disconnect(); el.removeEventListener("click", onClick); };
  }, [root, onOpen, enabled]);
}

/** The verse a link points to, in the KJV, with a way into the Reader. */
export function ScripturePreview({ label, onClose, beforeLeave }: { label: string | null; onClose: () => void; beforeLeave?: () => void }) {
  const navigate = useNavigate();
  const [verses, setVerses] = useState<{ verse: number; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const ref = label ? findRef(label) : null;
  useEffect(() => {
    if (!ref) return;
    let live = true;
    setBusy(true); setVerses([]);
    let q = supabase.from("verses").select("verse, text_kjv").eq("book", ref.book).eq("chapter", ref.chapter);
    if (ref.from !== null) q = q.gte("verse", ref.from).lte("verse", Math.min(ref.to ?? ref.from, ref.from + 14));
    q.order("verse", { ascending: true }).limit(15).then(({ data }) => {
      if (live) { setVerses((data ?? []).map((r: { verse: number; text_kjv: string }) => ({ verse: r.verse, text: r.text_kjv }))); setBusy(false); }
    });
    return () => { live = false; };
  }, [label]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ReaderSheet open={!!label} onOpenChange={(o) => !o && onClose()} label={label ?? "Scripture"} eyebrow="KJV" title={label ?? ""} className="mos-tool-sheet">
      {busy ? <div className="mos-tool-state"><Loader2 className="mos-reader-spin" /> Looking it up…</div>
        : verses.length === 0 ? <div className="mos-tool-state">That reference could not be found.</div>
        : <div className="mos-refprev">{verses.map((v) => <p key={v.verse}><sup>{v.verse}</sup> {v.text}</p>)}</div>}
      <div className="mx-row" style={{ marginTop: 14 }}>
        <button type="button" className="mx-btn" disabled={!ref} onClick={() => { beforeLeave?.(); onClose(); navigate(`/bible?ref=${encodeURIComponent(ref!.label)}`); }}>
          <BookOpen /> Open in Reader
        </button>
      </div>
    </ReaderSheet>
  );
}
