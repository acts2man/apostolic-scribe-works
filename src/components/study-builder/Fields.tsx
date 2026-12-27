import { useEffect, useLayoutEffect, useRef, useState, type TextareaHTMLAttributes } from "react";
import { Pencil } from "lucide-react";
import { keepBlanks, pieces, plain, toggleWord, words } from "@/lib/studyLesson";

type GrowProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & { value: string; onChange: (v: string) => void; label: string };

/** A text box that is exactly as tall as its words, so a page being edited still looks like the page. */
export function Grow({ value, onChange, label, className = "", ...rest }: GrowProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fit = () => {
    const t = ref.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  };
  useLayoutEffect(fit, [value]);
  // Turning a phone, or the typeface arriving, changes where the lines break.
  useEffect(() => {
    window.addEventListener("resize", fit);
    void document.fonts?.ready.then(fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return <textarea ref={ref} rows={1} aria-label={label} className={`sb-grow ${className}`} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

/** A line with answers in it, as the class or the teacher sees it. */
export function Marked({ line, how }: { line: string; how: "blank" | "answer" | "plain" }) {
  if (how === "plain") return <>{plain(line)}</>;
  return (
    <>
      {pieces(line).map((p, i) => (!p.blank ? <span key={i}>{p.text}</span>
        : how === "answer" ? <u key={i} className="sb-answer">{p.text}</u>
          : <span key={i} className="sb-blank" style={{ width: `${Math.min(13, Math.max(4.6, p.text.length * 0.72))}em` }}><span className="sr-only">blank</span></span>))}
    </>
  );
}

/** The same line while editing: tap a word to make it a blank, or reword the line. */
export function MarkedEdit({ line, onChange, label, fixed }: { line: string; onChange: (v: string) => void; label: string; /** Scripture: words can be blanks but not changed. */ fixed?: boolean }) {
  const [typing, setTyping] = useState(false);
  if (typing) {
    return (
      <div className="sb-reword">
        <Grow label={label} value={plain(line)} autoFocus onChange={(v) => onChange(keepBlanks(line, v))} onBlur={() => setTyping(false)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); setTyping(false); } }} />
      </div>
    );
  }
  return (
    <span className="sb-taps" role="group" aria-label={`${label}. Tap a word to make it a blank`}>
      {words(line).map((w, i) => (w.word
        ? <button key={i} type="button" aria-pressed={w.blank} onClick={() => onChange(toggleWord(line, i))}>{w.text}</button>
        : <span key={i}>{w.text}</span>))}
      {!fixed && <button type="button" className="sb-pen" onClick={() => setTyping(true)} aria-label={`Reword: ${label}`} title="Reword this line"><Pencil /></button>}
    </span>
  );
}
