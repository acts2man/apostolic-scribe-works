import { useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronUp, FileText, Loader2, PenLine, Trash2, Upload } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import LoadFailed from "@/components/LoadFailed";
import { useVictoryKnowledgeBase, type VictoryKBEntry } from "@/hooks/useVictoryKnowledgeBase";
import { useVictoryProfile } from "@/hooks/useVictoryProfile";
import { readDocumentText, DOCUMENT_ACCEPT } from "@/lib/readDocumentText";
import { displayError } from "@/lib/edgeFunctionError";
import { buildWalk } from "@/lib/victoryWalk";
import { buildAreas, type Area } from "@/lib/victoryKnows";
import { useWall } from "@/components/victory/wall/useWall";
import "@/styles/app/foundation.css";

/**
 * Your knowledge base · What Michael knows (owner, 2026-12-20).
 *
 * Two tabs that no longer overlap:
 * - What Michael knows: a breakdown of the member, read from what Michael is actually
 *   given before he answers (victory-teach): the profile the builder draws out
 *   (victory_profiles), their check-ins (victory_watches) and their knowledge base.
 *   One box to tell him something in plain words. No files here.
 * - Knowledge base: everything they have given him (victory_knowledge_base), files
 *   and written entries, to read, add to, upload and remove.
 * Both live behind the Walk in Victory PIN.
 */
type Tab = "knows" | "base";
const PATH = "/victory/foundation";

export default function MyFoundation() {
  const kb = useVictoryKnowledgeBase();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "base" ? "base" : "knows";
  const go = (t: Tab) => setParams((p) => { if (t === "base") p.set("tab", "base"); else p.delete("tab"); return p; }, { replace: true });

  return (
    <section className="vic-view vic-enter kb-page">
      <p className="vic-eyebrow">Your knowledge base</p>
      <h1 className="vic-v">What Michael knows</h1>
      <p className="vic-sub">Michael reads all of this before he answers you. The plainer you are with him, the less general his help becomes. If he ever has you wrong, tell him here.</p>

      <div className="vic-tabs" role="group" aria-label="Your knowledge base">
        <button type="button" aria-pressed={tab === "knows"} onClick={() => go("knows")}>What Michael knows</button>
        <button type="button" aria-pressed={tab === "base"} onClick={() => go("base")}>
          Knowledge base{kb.entries.length > 0 ? ` (${kb.entries.length})` : ""}
        </button>
      </div>

      {kb.error ? (
        <div style={{ marginTop: 22 }}><LoadFailed what="your knowledge base" error={kb.error} onRetry={() => void kb.refetch()} /></div>
      ) : tab === "knows" ? (
        <div className="vic-two kb-two">
          <div className="vic-panel"><WhatHeKnows entries={kb.entries} onOpenBase={() => go("base")} /></div>
          <TellHim addEntry={kb.addEntry} onView={() => go("base")} />
        </div>
      ) : (
        <div className="vic-two kb-two">
          <div className="vic-panel"><EntryList kb={kb} /></div>
          <UploadBox addEntry={kb.addEntry} onTell={() => go("knows")} />
        </div>
      )}
    </section>
  );
}

/* ───────────────────────── What Michael knows ───────────────────────── */

const hasAny = (a: Area) => a.prose.length + a.chips.length + a.record.length > 0;

function WhatHeKnows({ entries, onOpenBase }: { entries: VictoryKBEntry[]; onOpenBase: () => void }) {
  const P = useVictoryProfile();
  const W = useWall();
  const walk = useMemo(() => buildWalk(W.watches, W.today), [W.watches, W.today]);
  const areas = useMemo(() => buildAreas(P.profile, walk, W.watches, W.today), [P.profile, walk, W.watches, W.today]);

  if (P.error || W.error) return <LoadFailed what="what Michael knows" error={P.error ?? W.error} onRetry={() => { void P.refetch(); void W.refetch(); }} />;
  if (P.isLoading || W.isLoading) return <div className="mos-wall-spin"><Loader2 className="animate-spin" /></div>;

  const filled = areas.filter(hasAny).length;
  return (
    <>
      <p className="vic-label">A breakdown of you</p>
      <h3>{filled === 0 ? "He is only beginning to know you." : `He knows something in ${filled} of ${areas.length} areas.`}</h3>
      <p className="vic-hint">Drawn from what you tell him, what you talk about with him, and your check-ins. If any of it is wrong, tell him and he will correct it.</p>

      <div className="kb-areas">
        {areas.map((a) => (
          <div key={a.key} className="kb-area" data-empty={!hasAny(a) || undefined}>
            <strong className="kb-area-t">{a.title}</strong>
            {!hasAny(a) ? <p className="kb-empty">{a.empty}</p> : (
              <>
                {a.prose.map((x) => <div key={x.label || "p"} className="kb-prose">{x.label && <small>{x.label}</small>}<p>{x.text}</p></div>)}
                {a.chips.length > 0 && <div className="kb-chips">{a.chips.map((c) => <span key={c}>{c}</span>)}</div>}
                {a.record.length > 0 && <ul className="kb-record">{a.record.map((r) => <li key={r}>{r}</li>)}</ul>}
              </>
            )}
          </div>
        ))}
        <div className="kb-area">
          <strong className="kb-area-t">What you’ve given him</strong>
          {entries.length === 0 ? <p className="kb-empty">Nothing in your knowledge base yet.</p> : (
            <>
              <p className="kb-given">{entries.length} {entries.length === 1 ? "thing" : "things"} in your knowledge base, newest: {entries.slice(0, 3).map((e) => e.title).join(" · ")}</p>
            </>
          )}
          <button type="button" className="vic-link" onClick={onOpenBase}>Open your knowledge base</button>
        </div>
      </div>
    </>
  );
}

/* ───────────────────────── Tell him something (words only) ───────────────────────── */

type AddEntry = ReturnType<typeof useVictoryKnowledgeBase>["addEntry"];

function TellHim({ addEntry, onView }: { addEntry: AddEntry; onView: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const submit = () => {
    if (!title.trim()) return;
    addEntry.mutate({ title: title.trim(), content: content.trim() }, {
      onSuccess: () => {
        setTitle(""); setContent("");
        toast.success("Michael has it", { description: "Saved to your knowledge base. What he knows updates in a moment.", duration: 6000, action: { label: "View", onClick: onView } });
      },
    });
  };

  return (
    <div className="vic-panel kb-side">
      <p className="vic-label">Tell him something</p>
      <h3>Say it plainly.</h3>
      <p className="vic-hint">One true thing at a time: where your temper comes from, what you’re believing God for, how you want to be spoken to.</p>
      <label className="vic-f-label" htmlFor="kb1">In a few words</label>
      <input id="kb1" className="vic-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What happens right before the temper goes" />
      <label className="vic-f-label" htmlFor="kb2">The whole of it</label>
      <textarea id="kb2" className="vic-field" rows={5} value={content} onChange={(e) => setContent(e.target.value)} placeholder="In your own words." />
      <div className="vic-row">
        <button type="button" className="vic-btn" onClick={submit} disabled={!title.trim() || addEntry.isPending}>
          {addEntry.isPending ? <Loader2 className="animate-spin" /> : "Tell him"}
        </button>
      </div>
      <p className="vic-hint">Have a document instead? Upload it in your <button type="button" className="kb-inline" onClick={onView}>knowledge base</button>.</p>
    </div>
  );
}

/* ───────────────────────── The knowledge base ───────────────────────── */

const isFile = (e: VictoryKBEntry) => (e.tags ?? []).includes("file");

function EntryList({ kb }: { kb: ReturnType<typeof useVictoryKnowledgeBase> }) {
  const { entries, isLoading } = kb;
  const files = entries.filter(isFile).length;
  return (
    <>
      <p className="vic-label">Everything you’ve given him</p>
      <h3>{isLoading ? "Reading your knowledge base…" : entries.length === 0 ? "Nothing yet." : `${entries.length} ${entries.length === 1 ? "entry" : "entries"}${files ? `, ${files} from ${files === 1 ? "a file" : "files"}` : ""}.`}</h3>
      {isLoading ? (
        <div className="mos-wall-spin"><Loader2 className="animate-spin" /></div>
      ) : entries.length === 0 ? (
        <p className="vic-hint">Upload a document, or tell him something on What Michael knows. Until then he answers you from scripture alone.</p>
      ) : (
        <div style={{ marginTop: 10 }}>
          {entries.map((e) => <Entry key={e.id} e={e} kb={kb} />)}
        </div>
      )}
    </>
  );
}

function Entry({ e, kb }: { e: VictoryKBEntry; kb: ReturnType<typeof useVictoryKnowledgeBase> }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(e.title);
  const [content, setContent] = useState(e.content ?? "");

  const save = () => {
    if (!title.trim()) return;
    kb.updateEntry.mutate({ id: e.id, title: title.trim(), content: content.trim() }, {
      onSuccess: () => { setEditing(false); toast.success("Saved", { description: "In your knowledge base. Michael reads the new version from now on." }); },
    });
  };

  return (
    <div className="vic-entry kb-entry">
      <span className="kb-kind" aria-hidden>{isFile(e) ? <FileText /> : <PenLine />}</span>
      <div>
        {editing ? (
          <>
            <label className="vic-f-label" htmlFor={`t-${e.id}`}>In a few words</label>
            <input id={`t-${e.id}`} className="vic-field" value={title} onChange={(x) => setTitle(x.target.value)} />
            <label className="vic-f-label" htmlFor={`c-${e.id}`}>The whole of it</label>
            <textarea id={`c-${e.id}`} className="vic-field" rows={8} value={content} onChange={(x) => setContent(x.target.value)} />
            <div className="vic-row">
              <button type="button" className="vic-btn" onClick={save} disabled={!title.trim() || kb.updateEntry.isPending}>
                {kb.updateEntry.isPending ? <Loader2 className="animate-spin" /> : "Save"}
              </button>
              <button type="button" className="vic-btn vic-ghost" onClick={() => { setEditing(false); setTitle(e.title); setContent(e.content ?? ""); }}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <button type="button" className="kb-open" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
              <strong>{e.title}</strong>
              {open ? <ChevronUp /> : <ChevronDown />}
            </button>
            {e.content && <p className={open ? "kb-full" : "line-clamp-2"}>{e.content}</p>}
            {open && (
              <div className="vic-row" style={{ marginTop: 8 }}>
                <button type="button" className="vic-link" onClick={() => { setEditing(true); setOpen(false); }}><PenLine />Edit or add to it</button>
              </div>
            )}
          </>
        )}
      </div>
      <small>{format(new Date(e.created_at), "d MMM")}</small>
      <button type="button" className="mos-wall-del" aria-label={`Remove ${e.title}`}
        onClick={() => { if (window.confirm(`Remove "${e.title}" from your knowledge base? Michael will no longer read it.`)) kb.deleteEntry.mutate(e.id, { onSuccess: () => toast.success("Removed from your knowledge base") }); }}>
        <Trash2 />
      </button>
    </div>
  );
}

function UploadBox({ addEntry, onTell }: { addEntry: AddEntry; onTell: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const pick = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(ev.target.files ?? []);
    ev.target.value = "";
    if (!files.length) return;
    let added = 0;
    const failed: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setBusy(files.length > 1 ? `Reading ${i + 1} of ${files.length}…` : "Reading…");
      try {
        const text = (await readDocumentText(f)).trim();
        if (!text) throw new Error("No text in it");
        await addEntry.mutateAsync({ title: f.name.replace(/\.[^.]+$/, ""), content: text, category: "life_context", tags: ["file", f.name] });
        added++;
      } catch (err) {
        failed.push(`${f.name} (${displayError(err, "couldn’t read it")})`);
      }
    }
    setBusy(null);
    if (added) toast.success(`${added} ${added === 1 ? "file" : "files"} added`, { description: "In your knowledge base. Michael reads them before he answers you.", duration: 6000, action: { label: "View", onClick: () => navigate(`${PATH}?tab=base`) } });
    if (failed.length) toast.error(`Couldn’t add ${failed.length === 1 ? "a file" : `${failed.length} files`}`, { description: failed.join(", ") });
  };

  return (
    <div className="vic-panel kb-side">
      <p className="vic-label">Upload</p>
      <h3>Give him your documents.</h3>
      <p className="vic-hint">Your testimony, notes from your pastor, a journal, anything that helps him know you. Word, PDF or text files. Each one is read and kept here, and you can open, add to or remove it any time.</p>
      <div className="vic-row">
        <button type="button" className="vic-btn" onClick={() => fileRef.current?.click()} disabled={!!busy}>
          {busy ? <><Loader2 className="animate-spin" />{busy}</> : <><Upload />Upload files</>}
        </button>
        <input ref={fileRef} type="file" multiple accept={DOCUMENT_ACCEPT} onChange={pick} className="hidden" />
      </div>
      <p className="vic-hint">Want to just say something? <button type="button" className="kb-inline" onClick={onTell}>Tell him on What Michael knows</button>.</p>
    </div>
  );
}
