import { useRef, useState } from "react";
import { Loader2, Paperclip, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import LoadFailed from "@/components/LoadFailed";
import { useVictoryKnowledgeBase } from "@/hooks/useVictoryKnowledgeBase";
import { useVictoryProfile, type VictoryProfile } from "@/hooks/useVictoryProfile";
import { readDocumentText, DOCUMENT_ACCEPT } from "@/lib/readDocumentText";
import { displayError } from "@/lib/edgeFunctionError";

/**
 * My Foundation — what Michael reads before he answers you. 1 Corinthians 3:11.
 *
 * Same data and behaviour as before (victory_knowledge_base through
 * useVictoryKnowledgeBase, victory_profiles through useVictoryProfile): one list,
 * one box, and what the profile builder has drawn out of it. Drawn now in the
 * Wall's design language, inside the Victory header.
 */
export default function MyFoundation() {
  const { entries, isLoading, error, refetch, addEntry, deleteEntry } = useVictoryKnowledgeBase();
  const [tab, setTab] = useState<"knows" | "base">("knows");

  return (
    <section className="vic-view vic-enter">
      <p className="vic-eyebrow">The foundation · 1 Corinthians 3:11</p>
      <h1 className="vic-v">Other foundation can no man lay than that is laid, which is Jesus Christ.</h1>
      <p className="vic-sub">What Michael reads before he answers you. The more plainly you tell him, the less general his help becomes — and if he ever has you wrong, this is where you correct him.</p>

      {error ? (
        <div style={{ marginTop: 22 }}><LoadFailed what="your foundation" error={error} onRetry={() => void refetch()} /></div>
      ) : (
        <>
          <div className="vic-tabs" role="group" aria-label="Foundation">
            <button type="button" aria-pressed={tab === "knows"} onClick={() => setTab("knows")}>What he knows</button>
            <button type="button" aria-pressed={tab === "base"} onClick={() => setTab("base")}>Knowledge base</button>
          </div>
          <div className="vic-two">
            <div className="vic-panel">
              {tab === "knows" ? <WhatHeKnows /> : (
                <>
                  <p className="vic-label">Everything you’ve given him</p>
                  <h3>{isLoading ? "Reading your foundation…" : entries.length === 0 ? "Nothing yet." : `${entries.length} ${entries.length === 1 ? "thing" : "things"}, in your own words.`}</h3>
                  {isLoading ? (
                    <div className="mos-wall-spin"><Loader2 className="animate-spin" /></div>
                  ) : entries.length === 0 ? (
                    <p className="vic-hint">He’s answering you from scripture alone. Tell him one true thing — where your temper comes from, what you’re believing God for, how you want to be spoken to.</p>
                  ) : (
                    <div style={{ marginTop: 10 }}>
                      {entries.map((e) => (
                        <div key={e.id} className="vic-entry">
                          <div><strong>{e.title}</strong>{e.content && <p className="line-clamp-2">{e.content}</p>}</div>
                          <small>{format(new Date(e.created_at), "d MMM")}</small>
                          <button type="button" className="mos-wall-del" aria-label={`Remove ${e.title}`}
                            onClick={() => { if (window.confirm(`Remove "${e.title}" from your foundation?`)) deleteEntry.mutate(e.id); }}>
                            <Trash2 />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <AddBox addEntry={addEntry} />
          </div>
        </>
      )}
    </section>
  );
}

/* ───── What he has actually taken from it ───── */

/** victory_profiles — what the profile builder has drawn out of your entries and conversations, read back so you can correct it. */
function WhatHeKnows() {
  const { profile, isLoading, error, refetch } = useVictoryProfile();
  if (error) return <LoadFailed what="what Michael knows" error={error} onRetry={() => void refetch()} />;
  if (isLoading) return <div className="mos-wall-spin"><Loader2 className="animate-spin" /></div>;

  const prose = [
    { label: "Your background", value: profile?.background_summary ?? "" },
    { label: "Your walk with God", value: profile?.spiritual_journey ?? "" },
    { label: "The season you’re in", value: profile?.current_season ?? "" },
  ].filter((x) => x.value.trim());
  const lists = [
    { label: "Where you’re strong", items: asList(profile?.strengths) },
    { label: "Where you struggle", items: asList(profile?.weakness_areas) },
    { label: "What keeps coming up", items: asList(profile?.life_themes) },
  ].filter((x) => x.items.length > 0);
  const empty = prose.length === 0 && lists.length === 0;

  return (
    <>
      <p className="vic-label">How he reads you</p>
      <h3>{empty ? "He hasn’t drawn anything out yet." : "If any of this is wrong, tell him."}</h3>
      {empty ? (
        <p className="vic-hint">He builds this from what you give him and what you say to him. Add to your knowledge base, or just talk to him, and it fills in. If anything here is ever wrong, tell him — he’ll correct it.</p>
      ) : (
        <div className="vic-known" style={{ marginTop: 10 }}>
          {prose.map((x) => <div key={x.label}><strong>{x.label}</strong><p>{x.value}</p></div>)}
          {lists.map((x) => <div key={x.label}><strong>{x.label}</strong><p>{x.items.join(" · ")}</p></div>)}
        </div>
      )}
    </>
  );
}

/** The profile's list columns are jsonb, so they can be anything. */
function asList(value: VictoryProfile["strengths"]): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v)).filter((v) => v.trim());
}

/* ───── One box. Type it, or hand him a file. ───── */

function AddBox({ addEntry }: { addEntry: ReturnType<typeof useVictoryKnowledgeBase>["addEntry"] }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReading(true);
    try {
      const text = await readDocumentText(file);
      setContent(text);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      toast.success("Read it — look it over, then add it.");
    } catch (err) {
      toast.error(displayError(err, "Couldn't read that file."));
    } finally {
      setReading(false);
    }
  };

  const submit = () => {
    if (!title.trim()) return;
    addEntry.mutate({ title: title.trim(), content: content.trim() }, { onSuccess: () => { setTitle(""); setContent(""); } });
  };

  return (
    <div className="vic-panel">
      <p className="vic-label">Tell him something</p>
      <h3>Say it plainly.</h3>
      <p className="vic-hint">One true thing at a time. Or hand him a document, or just say it at the watch.</p>
      <label className="vic-f-label" htmlFor="kb1">In a few words</label>
      <input id="kb1" className="vic-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What happens right before the temper goes" />
      <label className="vic-f-label" htmlFor="kb2">The whole of it</label>
      <textarea id="kb2" className="vic-field" rows={5} value={content} onChange={(e) => setContent(e.target.value)} placeholder="In your own words." />
      <div className="vic-row">
        <button type="button" className="vic-btn" onClick={submit} disabled={!title.trim() || addEntry.isPending}>
          {addEntry.isPending ? <Loader2 className="animate-spin" /> : "Add to my foundation"}
        </button>
        <button type="button" className="vic-link" onClick={() => fileRef.current?.click()} disabled={reading}>
          {reading ? <Loader2 className="animate-spin" /> : <Paperclip />}
          {reading ? "Reading…" : "Or hand him a file"}
        </button>
        <input ref={fileRef} type="file" accept={DOCUMENT_ACCEPT} onChange={pickFile} className="hidden" />
      </div>
    </div>
  );
}
