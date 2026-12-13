import { useRef, useState } from "react";
import { Loader2, Paperclip, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import HubHero from "@/components/victory/HubHero";
import { BackButton } from "@/components/shared/BackButton";
import LoadFailed from "@/components/LoadFailed";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useVictoryKnowledgeBase } from "@/hooks/useVictoryKnowledgeBase";
import { useVictoryProfile, type VictoryProfile } from "@/hooks/useVictoryProfile";
import { readDocumentText, DOCUMENT_ACCEPT } from "@/lib/readDocumentText";
import { displayError } from "@/lib/edgeFunctionError";

/**
 * My Foundation — what Michael reads before he answers you.
 *
 * This was three tabs (My Story, Spiritual Profile, Profile Depth), a separate
 * My Resources hub, and a Knowledge Base page with five tabs of its own. All of
 * it asked the same question in different words, and between them they held one
 * row.
 *
 * It is one list and one box now. Anything that used to be a form — battle
 * areas, strengths, disciplines, growth areas — is something you either tell
 * him here in your own words or say to him directly. He reads this either way.
 */
export default function MyFoundation() {
  const { entries, isLoading, error, refetch, addEntry, deleteEntry } =
    useVictoryKnowledgeBase();
  const [tab, setTab] = useState<"base" | "knows">("base");

  return (
    <div className="max-w-[880px] mx-auto space-y-7">
      <BackButton className="mb-2" />
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="My Foundation"
          subtitle="What Michael reads before he answers you. The more he knows, the less general his help is."
        />
      </div>

      {error ? (
        <LoadFailed what="your foundation" error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <AddBox addEntry={addEntry} />

          <div className="mos-ui-segment">
            <button type="button" data-on={tab === "base"} onClick={() => setTab("base")}>
              Knowledge base
            </button>
            <button type="button" data-on={tab === "knows"} onClick={() => setTab("knows")}>
              What he knows about you
            </button>
          </div>

          {tab === "base" ? (
            <section className="mos-vic-panel">
              <p className="mos-eyebrow">Everything you've given him</p>
              <h2>
                {isLoading
                  ? "Reading your foundation…"
                  : entries.length === 0
                    ? "Nothing yet"
                    : `${entries.length} thing${entries.length === 1 ? "" : "s"} you've told him`}
              </h2>

              {isLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-[#c0a169]" />
                </div>
              ) : entries.length === 0 ? (
                <p>
                  He's answering you from scripture alone. Tell him one true thing — where your
                  temper comes from, what you're believing God for, how you want to be spoken to.
                </p>
              ) : (
                <div className="mt-5">
                  {entries.map((e) => (
                    <div key={e.id} className="mos-vic-entry">
                      <div className="mos-vic-entry-body">
                        <strong>{e.title}</strong>
                        {e.content && <p className="line-clamp-2">{e.content}</p>}
                      </div>
                      <span className="mos-vic-entry-tag">
                        {format(new Date(e.created_at), "d MMM yyyy")}
                      </span>
                      <button
                        type="button"
                        className="mos-vic-entry-del"
                        aria-label={`Remove ${e.title}`}
                        onClick={() => {
                          if (window.confirm(`Remove "${e.title}" from your foundation?`)) {
                            deleteEntry.mutate(e.id);
                          }
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <WhatHeKnows />
          )}
        </>
      )}
    </div>
  );
}

/* ───── What he has actually taken from it ───── */

/**
 * Not a form you fill in. This is `victory_profiles` — what the profile builder
 * has drawn out of your entries and your conversations, read back to you, so
 * you can see whether he has you right and correct him if he doesn't.
 */
function WhatHeKnows() {
  const { profile, isLoading, error, refetch } = useVictoryProfile();

  if (error) {
    return <LoadFailed what="what Michael knows" error={error} onRetry={() => void refetch()} />;
  }
  if (isLoading) {
    return (
      <section className="mos-vic-panel">
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-[#c0a169]" />
        </div>
      </section>
    );
  }

  const prose: { label: string; value: string }[] = [
    { label: "Your background", value: profile?.background_summary ?? "" },
    { label: "Your walk with God", value: profile?.spiritual_journey ?? "" },
    { label: "The season you're in", value: profile?.current_season ?? "" },
  ].filter((x) => x.value.trim());

  const lists: { label: string; items: string[] }[] = [
    { label: "Where you're strong", items: asList(profile?.strengths) },
    { label: "Where you struggle", items: asList(profile?.weakness_areas) },
    { label: "What keeps coming up", items: asList(profile?.life_themes) },
  ].filter((x) => x.items.length > 0);

  const empty = prose.length === 0 && lists.length === 0;

  return (
    <section className="mos-vic-panel">
      <p className="mos-eyebrow">What he's taken from it</p>
      <h2>{empty ? "He hasn't drawn anything out yet" : "Here's how he reads you"}</h2>
      {empty ? (
        <p>
          He builds this from what you give him and what you say to him. Add to your knowledge
          base, or just talk to him, and it fills in. If anything here is ever wrong, tell him —
          he'll correct it.
        </p>
      ) : (
        <>
          <p>If any of this is wrong, tell him. He'll correct it.</p>
          <div className="mt-5">
            {prose.map((x) => (
              <div key={x.label} className="mos-vic-entry">
                <div className="mos-vic-entry-body">
                  <strong>{x.label}</strong>
                  <p>{x.value}</p>
                </div>
              </div>
            ))}
            {lists.map((x) => (
              <div key={x.label} className="mos-vic-entry">
                <div className="mos-vic-entry-body">
                  <strong>{x.label}</strong>
                  <div className="mos-ui-chips">
                    {x.items.map((item) => (
                      <span key={item} className="mos-ui-chip">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** The profile's list columns are jsonb, so they can be anything. */
function asList(value: VictoryProfile["strengths"]): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v)).filter((v) => v.trim());
}

/* ───── One box. Type it, or hand him a file. ───── */

function AddBox({
  addEntry,
}: {
  addEntry: ReturnType<typeof useVictoryKnowledgeBase>["addEntry"];
}) {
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
    addEntry.mutate(
      { title: title.trim(), content: content.trim() },
      {
        onSuccess: () => {
          setTitle("");
          setContent("");
        },
      },
    );
  };

  return (
    <section className="mos-vic-panel">
      <p className="mos-eyebrow">Tell him something</p>
      <h2>Say it plainly</h2>
      <p>He reads this before every answer. One thing at a time is enough.</p>

      <div className="mt-5 space-y-3">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="In a few words — e.g. Where my temper comes from"
          className="h-12"
        />
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="The whole of it, in your own words."
          rows={5}
          className="resize-none"
        />
        <div className="flex items-center gap-3">
          <Button
            onClick={submit}
            disabled={!title.trim() || addEntry.isPending}
            className="bg-[#232830] text-[#f4f3ee] hover:bg-[#2c323c]"
          >
            {addEntry.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Add to my foundation"
            )}
          </Button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={reading}
            className="inline-flex items-center gap-2 text-[13px] text-[#878d94] hover:text-[#4b5159] transition-colors disabled:opacity-60"
          >
            {reading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Paperclip className="h-3.5 w-3.5" />
            )}
            {reading ? "Reading…" : "Or hand him a file"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={DOCUMENT_ACCEPT}
            onChange={pickFile}
            className="hidden"
          />
        </div>
      </div>
    </section>
  );
}
