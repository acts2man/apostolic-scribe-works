import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, Plus, X, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/hooks/useProfile";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";

// Ten messages teach the voice. This panel is where the preacher sees WHICH ten
// and changes them.
//
// Why a cap at all: every message in this set is written into the model's prompt
// cache on a cold build, and that write is almost the entire cost of a
// generation. Ten curated messages is both cheaper and a better voice signal
// than thirty arbitrary ones — the limit is in the database, not just here.
//
// Nothing outside the ten is deleted or altered. An unselected message stays in
// the Knowledge Base and is simply never sent.
const MAX_SELECTED = 10;

interface Row {
  id: string;
  title: string;
  chars: number;
  score: number | string;
  voice_rank: number | null;
}

function scoreLabel(score: number): { label: string; tone: string } {
  // Bands come from the observed spread on a real corpus: preached manuscripts
  // scored 3.6-5.1, mixed material 2.0-3.6, and study notes 0.6-1.7.
  if (score >= 3.5) return { label: "Strong voice", tone: "text-accent" };
  if (score >= 2.0) return { label: "Some voice", tone: "text-muted-foreground" };
  return { label: "Mostly notes", tone: "text-muted-foreground/60" };
}

/**
 * What the Message Builder actually reads when it writes.
 *
 * Deliberately NOT the voice profile's confidence percentage. Measured on
 * 2026-12-12: generate-direct reads knowledge_base_entries, phrasebook_v2,
 * voice_directions, voice_preferences and deliberately-saved corrections — and
 * never reads voice_profiles at all. Showing an 81% "confidence" next to the
 * messages would say the system is learning from something it does not read.
 * These four numbers are the real inputs.
 */
function BuildInputs() {
  const [n, setN] = useState<{ messages: number; phrases: number; rules: number } | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth?.user?.id;
      if (!uid) return;
      // Written out rather than looped: the client's table names are a typed
      // union, so a generic helper taking `string` does not type-check.
      const head = { count: "exact" as const, head: true };
      const [messages, phrases, prefs, corrections] = await Promise.all([
        supabase.from("knowledge_base_entries").select("*", head)
          .eq("user_id", uid).not("voice_rank", "is", null),
        supabase.from("phrasebook_v2").select("*", head).eq("user_id", uid),
        supabase.from("voice_preferences").select("*", head).eq("user_id", uid),
        supabase.from("correction_memory").select("*", head)
          .eq("user_id", uid).eq("active", true).neq("correction_type", "conversational"),
      ]);

      if (alive) {
        setN({
          messages: messages.count ?? 0,
          phrases: phrases.count ?? 0,
          rules: (prefs.count ?? 0) + (corrections.count ?? 0),
        });
      }
    })();
    return () => { alive = false; };
  }, []);

  if (!n) return null;
  const items = [
    { v: n.messages, label: n.messages === 1 ? "message teaching your voice" : "messages teaching your voice" },
    { v: n.phrases, label: n.phrases === 1 ? "phrase of your own" : "phrases of your own" },
    { v: n.rules, label: n.rules === 1 ? "standing rule" : "standing rules" },
  ];
  return (
    <div className="rounded-lg border border-border/40 bg-card/40 px-4 py-3">
      <p className="text-xs font-semibold text-foreground mb-2">
        What the builder reads when it writes
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        {items.map((i) => (
          <span key={i.label} className="text-xs text-muted-foreground">
            <span className="text-accent font-semibold tabular-nums">{i.v}</span> {i.label}
          </span>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground/60 mt-2">
        Your messages carry the voice. Phrases are pulled from them. Rules are
        instructions you saved deliberately, and they override both.
      </p>
    </div>
  );
}

export default function VoiceTrainingPanel() {
  const { profile } = useProfile();
  const { deleteEntry } = useKnowledgeBase();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const { data, error } = await supabase.rpc("voice_corpus_overview" as never);
    if (error) {
      setError(error.message);
      setRows([]);
      return;
    }
    setRows((data ?? []) as unknown as Row[]);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const chooseForMe = useCallback(async () => {
    setChoosing(true);
    try {
      const { data, error } = await supabase.rpc("rank_voice_corpus" as never);
      if (error) throw error;
      const picked = (data ?? []) as unknown as Row[];
      await load();
      toast.success(
        picked.length === 1
          ? "Selected 1 message for voice training"
          : `Selected ${picked.length} messages for voice training`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not choose your messages");
    } finally {
      setChoosing(false);
    }
  }, [load]);

  const add = useCallback(async (id: string) => {
    setBusyId(id);
    try {
      const { data, error } = await supabase.rpc("add_to_voice_training" as never, { p_entry_id: id } as never);
      if (error) throw error;
      if (data === null) {
        toast.error(`All ${MAX_SELECTED} slots are full — remove one first.`);
        return;
      }
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add this message");
    } finally {
      setBusyId(null);
    }
  }, [load]);

  // Permanently delete a message from the library. Only offered for entries that
  // are NOT selected for voice training, so one click can never destroy part of
  // the curated ten, and always behind a confirm — this is the preacher's own
  // preaching, and there is no undo.
  const destroy = useCallback(async (id: string, title: string) => {
    if (!window.confirm(
      `Delete "${title}" from your Knowledge Base?\n\nThis permanently removes the message. It cannot be undone.`
    )) return;
    setBusyId(id);
    try {
      await deleteEntry.mutateAsync(id);
      await load();
    } catch {
      // deleteEntry surfaces its own error toast.
    } finally {
      setBusyId(null);
    }
  }, [deleteEntry, load]);

  const remove = useCallback(async (id: string) => {
    setBusyId(id);
    try {
      const { error } = await supabase.rpc("remove_from_voice_training" as never, { p_entry_id: id } as never);
      if (error) throw error;
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove this message");
    } finally {
      setBusyId(null);
    }
  }, [load]);

  if (rows === null) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
        <Loader2 className="h-4 w-4 animate-spin" /> Reading your messages…
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-6 border-destructive/40">
        <p className="text-sm text-foreground mb-1">Could not read your messages.</p>
        <p className="text-xs text-muted-foreground mb-4">{error}</p>
        <Button size="sm" variant="outline" onClick={() => void load()}>Try again</Button>
      </Card>
    );
  }

  if (rows.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-sm text-foreground mb-1">No messages yet.</p>
        <p className="text-xs text-muted-foreground">
          Add messages in your Knowledge Base and they will show up here.
        </p>
      </Card>
    );
  }

  const selected = rows.filter((r) => r.voice_rank != null)
    .sort((a, b) => (a.voice_rank ?? 0) - (b.voice_rank ?? 0));
  const rest = rows.filter((r) => r.voice_rank == null);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold text-foreground mb-1">
            Which messages teach your voice
          </h2>
          <p className="text-sm text-muted-foreground">
            Ten of your messages are read before every message you build. Choose them
            yourself, or have them chosen by how much of your own preaching voice each
            one carries — your own phrases, your breath pauses, how you address the
            congregation, how you declare rather than suggest.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
        <Button onClick={() => void chooseForMe()} disabled={choosing} className="gap-2">
          {choosing
            ? <><Loader2 className="h-4 w-4 animate-spin" /> Choosing…</>
            : <><Sparkles className="h-4 w-4" /> Choose for me</>}
        </Button>
        {/* Where this account stands against its upload limit. Absent for a
            grandfathered account (kb_entry_limit null = unlimited). */}
        {profile?.kb_entry_limit != null && (
          <span className="text-[11px] text-muted-foreground/70">
            {rows.length} of {profile.kb_entry_limit} messages uploaded
          </span>
        )}
        </div>
      </div>

      <BuildInputs />

      <section>
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-sm font-semibold text-foreground">Teaching your voice</h3>
          <Badge variant="outline" className="text-[11px]">
            {selected.length} of {MAX_SELECTED}
          </Badge>
        </div>
        {selected.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            None selected yet — press <span className="text-foreground">Choose for me</span>.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {selected.map((r) => {
              const s = scoreLabel(Number(r.score));
              return (
                <li key={r.id} className="flex items-center gap-3 rounded-md border border-border/40 bg-card/40 px-3 py-2">
                  <span className="w-6 shrink-0 text-xs text-muted-foreground/70 tabular-nums">
                    {r.voice_rank}
                  </span>
                  <span className="flex-1 min-w-0 truncate text-sm text-foreground">{r.title}</span>
                  <span className={`shrink-0 text-[11px] ${s.tone}`}>{s.label}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground/60 tabular-nums">
                    {Math.round(r.chars / 1000)}k
                  </span>
                  <Button
                    size="sm" variant="ghost"
                    className="shrink-0 h-7 px-2 text-muted-foreground hover:text-destructive"
                    disabled={busyId === r.id}
                    onClick={() => void remove(r.id)}
                    title="Stop using this message for voice training"
                  >
                    {busyId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {rest.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-foreground mb-1">Not used for voice training</h3>
          <p className="text-xs text-muted-foreground mb-3">
            These stay in your Knowledge Base and are never sent when you build a
            message, so there is no need to delete them. Delete one only if you
            actually want it gone — it cannot be undone.
          </p>
          <ul className="space-y-1.5">
            {rest.map((r) => {
              const s = scoreLabel(Number(r.score));
              return (
                <li key={r.id} className="flex items-center gap-3 rounded-md border border-border/25 px-3 py-2">
                  <span className="flex-1 min-w-0 truncate text-sm text-muted-foreground">{r.title}</span>
                  <span className={`shrink-0 text-[11px] ${s.tone}`}>{s.label}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground/60 tabular-nums">
                    {Math.round(r.chars / 1000)}k
                  </span>
                  <Button
                    size="sm" variant="ghost"
                    className="shrink-0 h-7 px-2 text-muted-foreground hover:text-accent"
                    disabled={busyId === r.id || selected.length >= MAX_SELECTED}
                    onClick={() => void add(r.id)}
                    title={selected.length >= MAX_SELECTED
                      ? `All ${MAX_SELECTED} slots are full — remove one first`
                      : "Use this message for voice training"}
                  >
                    {busyId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  </Button>
                  <Button
                    size="sm" variant="ghost"
                    className="shrink-0 h-7 px-2 text-muted-foreground/60 hover:text-destructive"
                    disabled={busyId === r.id}
                    onClick={() => void destroy(r.id, r.title)}
                    title="Delete this message from your Knowledge Base permanently"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
