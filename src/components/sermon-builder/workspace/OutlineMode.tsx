import { useCallback } from "react";
import { Plus, ChevronUp, ChevronDown, X } from "lucide-react";
import { toast } from "sonner";
import type { DraftSection } from "./DraftCanvas";

interface Props {
  title: string;
  anchorStatement?: string;
  sections: DraftSection[];
  onSectionsChange: (sections: DraftSection[]) => void;
}

const nn = (i: number) => String(i + 1).padStart(2, "0");

/** The message as a list of its sections: reorder them, drop one, bring one back. */
export default function OutlineMode({ title, anchorStatement, sections, onSectionsChange }: Props) {
  const visibleSections = sections.filter(s => s.visible && !s.suppressed);
  const hiddenSections = sections.filter(s => !s.visible || s.suppressed);

  const moveSection = useCallback((id: string, dir: -1 | 1) => {
    const idx = sections.findIndex(s => s.id === id);
    if (idx < 0) return;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= sections.length) return;
    const next = [...sections];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    onSectionsChange(next);
  }, [sections, onSectionsChange]);

  const suppressSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: false, suppressed: true, content: "" } : s));
    toast(`${section?.label || "Section"} removed`);
  }, [sections, onSectionsChange]);

  const restoreSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: true, suppressed: false } : s));
    toast.success(`${section?.label || "Section"} restored`);
  }, [sections, onSectionsChange]);

  const hasContent = sections.some(s => (s.contentHtml?.trim() || s.content?.trim() || "").length > 0);

  return (
    <article className="mx-bpage mos-builder-draft">
      <div className="mx-top">
        <p className="mx-label">Message outline</p>
        {visibleSections.length < sections.length && (
          <span className="mx-tagp mx-q">{visibleSections.length}/{sections.length} sections</span>
        )}
      </div>
      <h2 className="mx-btitle">{title || "Untitled Message"}</h2>
      {anchorStatement && <p className="mx-banchor">“{anchorStatement}”</p>}

      <div className="mx-bout">
        {!hasContent && (
          <p className="mx-vnote mos-builder-emptynote">No sections yet. Start with the Message Assistant to build your message structure.</p>
        )}

        {visibleSections.map((section, idx) => {
          // Format-aware: strip HTML for summary/word-count so rich formatting (bold, lists, headings)
          // doesn't show as raw markup or inflate the word count.
          const plain = section.contentHtml
            ? new DOMParser().parseFromString(section.contentHtml, "text/html").body.textContent?.trim() || ""
            : (section.content || "").trim();
          const wordCount = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
          const summary = plain
            ? plain.substring(0, 120).replace(/\s+/g, " ") + (plain.length > 120 ? "…" : "")
            : "";

          return (
            <div key={section.id} className="mx-bo-row">
              <span className="mx-n">{nn(idx)}</span>
              <div className="mx-t">
                <strong>
                  {section.label}
                  {wordCount > 0 && <span className="mos-builder-wc">{wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"}</span>}
                </strong>
                {summary
                  ? <small>{summary}</small>
                  : <small className="mx-e">Empty — build from the Message Assistant</small>}
              </div>
              <div className="mx-ctl">
                <button type="button" className="mx-bs-btn" onClick={() => moveSection(section.id, -1)} disabled={idx === 0} title="Move up" aria-label={`Move ${section.label} up`}>
                  <ChevronUp strokeWidth={2} />
                </button>
                <button type="button" className="mx-bs-btn" onClick={() => moveSection(section.id, 1)} disabled={idx === visibleSections.length - 1} title="Move down" aria-label={`Move ${section.label} down`}>
                  <ChevronDown strokeWidth={2} />
                </button>
                <button type="button" className="mx-bs-btn" onClick={() => suppressSection(section.id)} title="Remove" aria-label={`Remove ${section.label}`}>
                  <X strokeWidth={2} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hidden sections */}
      {hiddenSections.length > 0 && hasContent && (
        <div className="mx-bavail">
          <p className="mx-label">Available sections</p>
          <div className="mx-chips">
            {hiddenSections.map(s => (
              <button key={s.id} type="button" className="mx-chip mx-sm" onClick={() => restoreSection(s.id)}>
                <Plus strokeWidth={2} />{s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
