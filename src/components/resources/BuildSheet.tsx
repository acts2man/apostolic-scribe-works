import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Sheet } from "@/components/resources/Sheet";
import "@/styles/app/resources.css";

/** What a topic or an illustration hands to the Message Builder. */
export type Handoff = { name: string; burden: string; scripture: string };

/**
 * The step between "Build this message" / "Use in sermon" and the Message Builder.
 *
 * The builder has one way to receive a burden from another screen: the same
 * hand-off Notes uses (`location.state.fromNotes` — a title, scripture
 * references and the text). The builder does not wait with it: it starts
 * building as soon as it opens. That is a real generation, so this sheet shows
 * exactly what will be sent and lets the person say yes first.
 */
export function BuildSheet({ handoff, eyebrow, onClose }: { handoff: Handoff | null; eyebrow: string; onClose: () => void }) {
  const navigate = useNavigate();
  const build = () => {
    if (!handoff) return;
    navigate("/sermons", { state: { fromNotes: { title: handoff.name, scripture_refs: [handoff.scripture], content: handoff.burden } } });
  };

  return (
    <Sheet open={!!handoff} onClose={onClose} label={eyebrow} eyebrow={eyebrow} title={handoff?.name ?? ""}>
      {handoff && (
        <>
          <div className="mos-pages-give">
            <p className="mx-f-label">Scripture</p>
            <p className="mos-pages-give-ref">{handoff.scripture}</p>
            <p className="mx-f-label">Your burden</p>
            <p className="mos-pages-give-text">{handoff.burden}</p>
          </div>
          <p className="mos-pages-give-note">
            The Message Builder opens with this and starts building straight away, as a new message. It counts toward your plan like any other message you build.
          </p>
          <div className="mx-two">
            <button type="button" className="mx-btn mx-ghost" onClick={onClose}>Not now</button>
            <button type="button" className="mx-btn" onClick={build}>Build it now <ArrowRight /></button>
          </div>
        </>
      )}
    </Sheet>
  );
}
