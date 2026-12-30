import type { KeyboardEventHandler, ReactNode, Ref } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BookOpen, Check, Clock, Compass, FileText, List, Loader2, MoreHorizontal, Plus, ScrollText, Trash2, X,
} from "lucide-react";
import type { SermonRow } from "@/hooks/useSermons";
import type { DraftSection } from "./workspace/DraftCanvas";
import { SHARE_ITEMS, canSendFiles, shareManuscript, type ShareSource } from "@/components/manuscript/ShareMenu";
import BuilderSheet from "./BuilderSheet";
import SermonProgress from "./SermonProgress";

/* ── Small shared pieces of the Message Builder, drawn the same on a phone and on a desk ── */

/** A message's status, drawn in form rather than colour. Statuses the list does not know read as a draft. */
const STATUS: Record<string, [string, string]> = {
  idea: ["idea", "Idea"], draft: ["draft", "Draft"], in_progress: ["progress", "In progress"],
  ready: ["complete", "Ready to preach"], complete: ["complete", "Finished"], archived: ["idea", "Archived"],
};
export function MessageStatus({ value }: { value: string | null | undefined }) {
  const [s, label] = STATUS[value ?? ""] ?? STATUS.draft;
  return <span className="mx-status" data-s={s}><i />{label}</span>;
}

/** When something was last touched, in the words a person would use. */
export function whenTouched(iso: string) {
  const d = new Date(iso), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

/** The sections that are on the page and have something in them — what gets copied, shared and preached. */
export const writtenSections = (sections: DraftSection[]) =>
  sections.filter((s) => s.visible && !s.suppressed && (s.content || s.contentHtml));

/* ── Start screen ── */

export function StartIntro({ children }: { children?: ReactNode }) {
  return (
    <div>
      <p className="mx-eyebrow">Preach · Message Builder</p>
      <h1 className="mx-v">Bring the burden. <em>Find the thread.</em></h1>
      <p className="mx-lede mos-builder-lede">
        Say what is on your heart, in your own words. The message is built around it in your voice, and you shape it from there.
      </p>
      {children}
    </div>
  );
}

/** "Pre-loaded from your study of …" — shown when a study handed its findings to the builder. */
export function HandoffBanner({ scripture, onDismiss }: { scripture: string; onDismiss: () => void }) {
  return (
    <div className="mx-bbanner">
      <BookOpen />
      <span>Pre-loaded from your study of <em>{scripture || "scripture"}</em></span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss"><X strokeWidth={2} /></button>
    </div>
  );
}

interface BurdenCardProps {
  burden: string;
  onBurdenChange: (value: string) => void;
  scripture: string;
  onScriptureChange: (value: string) => void;
  onSubmit: () => void;
  /** The Speak control. Each surface brings its own (the two capture speech differently). */
  mic: ReactNode;
  listening?: boolean;
  /** True once a build was refused because the period's limit is used up. */
  limitHit?: boolean;
  busy?: boolean;
  onBurdenKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>;
  burdenRef?: Ref<HTMLTextAreaElement>;
  /** Credits this draft will use at the current settings, shown on the button before it is pressed. */
  creditCost?: number;
}

/** The dark card on the start screen: the burden, a scripture, Speak and Generate. */
export function BurdenCard({
  burden, onBurdenChange, scripture, onScriptureChange, onSubmit, mic, listening = false, limitHit = false, busy = false, onBurdenKeyDown, burdenRef, creditCost,
}: BurdenCardProps) {
  return (
    <form className="mx-askp mx-bform" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <p className="mx-label">Your burden</p>
      <textarea
        ref={burdenRef}
        rows={4}
        value={burden}
        onChange={(e) => onBurdenChange(e.target.value)}
        onKeyDown={onBurdenKeyDown}
        disabled={listening}
        placeholder={listening ? "Listening…" : "What’s on your heart? Speak or type your burden…"}
        aria-label="Your burden"
      />
      <div className="mx-scr">
        <BookOpen />
        <input
          value={scripture}
          onChange={(e) => onScriptureChange(e.target.value)}
          placeholder="Scripture (e.g. John 3:16)"
          autoComplete="off"
          aria-label="Scripture"
        />
      </div>
      {limitHit && (
        <div className="mx-bnotice" role="alert">
          <Clock /><span>You’ve reached your generation limit for this period.</span>
        </div>
      )}
      <div className="mx-acts">
        {mic}
        <button className="mx-btn mx-lamp" type="submit" disabled={busy}>
          {busy ? <><Loader2 className="mos-builder-spin" /> Generating…</> : <>Generate message{typeof creditCost === "number" && <span className="mos-builder-cost"> · {creditCost} credits</span>} <ArrowRight strokeWidth={2} /></>}
        </button>
      </div>
    </form>
  );
}

export function RecentMessages({ sermons, onOpen, limit = 4 }: { sermons: SermonRow[]; onOpen: (row: SermonRow) => void; limit?: number }) {
  const recent = sermons.slice(0, limit);
  return (
    <section>
      <div className="mx-sechead">
        <h2 className="mx-sec">Recent messages</h2>
        <Link className="mx-link" to="/sermons?view=drafts">My sermons <ArrowRight strokeWidth={2} /></Link>
      </div>
      {recent.length === 0 ? (
        <p className="mos-builder-none">Your saved messages will appear here.</p>
      ) : (
        <div className="mx-rows">
          {recent.map((row) => (
            <button key={row.id} type="button" className="mx-mrow" onClick={() => onOpen(row)}>
              <strong>{row.title || "Untitled"}</strong>
              <MessageStatus value={row.status || "idea"} />
              <small>{row.scripture ? <><b>{row.scripture}</b> · </> : null}{whenTouched(row.updated_at)}</small>
            </button>
          ))}
        </div>
      )}
      <p className="mx-vnote">New to this? <Link to="/sermons/getting-started">See how a message comes together</Link></p>
    </section>
  );
}

/* ── Building ── */

/** What each of the seven steps is doing, in a sentence. */
const BUILD_PHASES = [
  "Hearing the burden", "Finding the structure", "Looking for the governing truth", "Writing the draft",
  "Setting it in your voice", "Checking it against scripture and doctrine", "Laying out the manuscript",
];

interface BuildCardProps {
  step: number;
  labels: string[];
  complete: boolean;
  error: boolean;
  /** The generation hook's own line, used when it says something the steps do not (reconnecting to a build already under way). */
  phase?: string;
  onRetry?: () => void;
  onBack?: () => void;
  backLabel?: string;
}

/** The build, step by step — and what is left on screen when one does not finish. */
export function BuildCard({ step, labels, complete, error, phase, onRetry, onBack, backLabel = "Back to your burden" }: BuildCardProps) {
  const line = error ? "Please try again" : complete ? "Finishing up" : phase && /reconnect/i.test(phase) ? phase : BUILD_PHASES[step] || "Starting";
  return (
    <div className="mx-ecol mos-builder-buildcol">
      <div className={`mx-bbuild${error ? " mx-fail" : complete ? " mx-done" : ""}`} role={error ? "alert" : "status"}>
        <div className="mx-ring">
          {error ? <span className="mx-bang">!</span> : complete ? <Check strokeWidth={2} /> : <ScrollText strokeWidth={2} />}
        </div>
        <h2>{error ? "Generation failed" : complete ? "Message ready" : "Building your message…"}</h2>
        <p className="mx-ph">{line}</p>
        <SermonProgress currentStep={step} labels={labels} complete={complete} error={error} />
        {error && (
          <div className="mx-acts">
            {onRetry && <button type="button" className="mx-btn mx-lamp" onClick={onRetry}>Try again</button>}
            {onBack && <button type="button" className="mx-btn mx-onink" onClick={onBack}>{backLabel}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── The "more" menu and the delete confirmation ── */

interface MoreSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** True once the message has a row of its own, so the button says Update. */
  saved: boolean;
  isSaving: boolean;
  /** "Saved 10:42", or nothing if it has not been saved yet. */
  savedNote?: string | null;
  saveError?: boolean;
  onSave: () => void;
  onPreach: () => void;
  /** Read the message one section at a time. */
  onRead?: () => void;
  shareSource: () => ShareSource;
  onGuide: () => void;
  onNew: () => void;
  onDelete?: () => void;
  /** Phones reach Outline and Manuscript from here; wider screens have them in the bar. */
  mode?: "outline" | "manuscript";
  onMode?: (mode: "outline" | "manuscript") => void;
}

export function MoreSheet({
  open, onClose, title, saved, isSaving, savedNote, saveError, onSave, onPreach, onRead, shareSource, onGuide, onNew, onDelete, mode, onMode,
}: MoreSheetProps) {
  const run = (fn: () => void) => () => { onClose(); fn(); };
  return (
    <BuilderSheet open={open} onClose={onClose} label="More" eyebrow="Message" title={title || "Untitled Message"}>
      <div className="mos-builder-opts">
        {onMode && mode && (
          <button type="button" className="mx-mi" onClick={run(() => onMode(mode === "outline" ? "manuscript" : "outline"))}>
            {mode === "outline" ? <FileText /> : <List />}{mode === "outline" ? "Manuscript view" : "Outline view"}
          </button>
        )}
        <button type="button" className="mx-mi" onClick={run(onSave)} disabled={isSaving}>
          <Check strokeWidth={2} />{isSaving ? "Saving…" : saved ? "Update message" : "Save message"}
          {saveError ? <small className="mos-builder-bad">Not saved</small> : savedNote ? <small>{savedNote}</small> : null}
        </button>
        <button type="button" className="mx-mi" onClick={run(onPreach)}><BookOpen />Open in Preach</button>
        {onRead && <button type="button" className="mx-mi" onClick={run(onRead)}><ScrollText />Read section by section</button>}
        {SHARE_ITEMS.filter((i) => i.how !== "send" || canSendFiles()).map(({ how, label, icon: Icon }) => (
          <button key={how} type="button" className="mx-mi" onClick={run(() => void shareManuscript(how, shareSource))}><Icon />{label}</button>
        ))}
        <button type="button" className="mx-mi" onClick={run(onGuide)}><Compass />Getting started</button>
        <button type="button" className="mx-mi" onClick={run(onNew)}><Plus strokeWidth={2} />New message</button>
        {onDelete && <button type="button" className="mx-mi mx-danger" onClick={run(onDelete)}><Trash2 />Delete</button>}
      </div>
    </BuilderSheet>
  );
}

export function DeleteMessageSheet({ open, title, onCancel, onConfirm }: { open: boolean; title: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <BuilderSheet open={open} onClose={onCancel} label="Delete message" eyebrow="Delete message" title={`Delete “${title || "Untitled Message"}”?`}>
      <p className="mx-lede">This removes the message for good. It cannot be undone.</p>
      <div className="mx-two">
        <button type="button" className="mx-btn mx-ghost" onClick={onCancel}>Keep it</button>
        <button type="button" className="mx-btn mx-danger" onClick={onConfirm}>Delete</button>
      </div>
    </BuilderSheet>
  );
}

/** The icon the bar and the phone's ask row use for "more". */
export const MoreIcon = MoreHorizontal;
