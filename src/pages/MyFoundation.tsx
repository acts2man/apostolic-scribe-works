import { useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from "lucide-react";
import HubHero from "@/components/victory/HubHero";
import { BackButton } from "@/components/shared/BackButton";
import TeachingsList from "@/components/victory/TeachingsList";
import LoadFailed from "@/components/LoadFailed";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useVictoryKnowledgeBase, CATEGORIES } from "@/hooks/useVictoryKnowledgeBase";
import VictoryKnowledgeBase from "./VictoryKnowledgeBase";
import SpiritualProfile from "./SpiritualProfile";

const LABELS = new Map(CATEGORIES.map((c) => [c.value, c.label]));

/**
 * My Foundation — what Michael reads before he answers you.
 *
 * This was three tabs (My Story, Spiritual Profile, Profile Depth) plus a
 * separate My Resources hub, all answering the same question in different
 * words. It holds one row in the live database, and nothing on the page ever
 * said what it was for.
 *
 * The page is now the list itself: what you have told him, and one box to tell
 * him the next thing. Everything else — the uploader, the recorder, the
 * structured profile, the teaching he has given you — folds in underneath,
 * closed until it is wanted.
 */
export default function MyFoundation() {
  const { entries, isLoading, error, refetch, addEntry, deleteEntry } =
    useVictoryKnowledgeBase();
  const [adding, setAdding] = useState(false);

  return (
    <div className="max-w-[900px] mx-auto space-y-8">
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
          <section className="rounded-2xl border border-accent/20 bg-charcoal-black overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-warm-white/5">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
                  What he reads before he answers
                </p>
                <p className="mt-1.5 text-[13px] text-warm-white/55">
                  {isLoading
                    ? "Reading your foundation…"
                    : entries.length === 0
                      ? "Nothing yet. He is answering you from scripture alone."
                      : `${entries.length} thing${entries.length === 1 ? "" : "s"} you've told him.`}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setAdding((v) => !v)}
                className="bg-accent text-charcoal-black hover:bg-accent/90 shrink-0"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Add
              </Button>
            </div>

            {adding && <AddForm onDone={() => setAdding(false)} addEntry={addEntry} />}

            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-accent/60" />
              </div>
            ) : entries.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-warm-white/55">
                Tell him one true thing — where your temper comes from, what you're believing God
                for, how you want to be spoken to. He will read it every time you talk.
              </p>
            ) : (
              <div className="divide-y divide-warm-white/5">
                {entries.map((e) => (
                  <div key={e.id} className="group flex items-start gap-4 px-6 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-warm-white leading-snug">
                        {e.title}
                      </p>
                      {e.content && (
                        <p className="mt-1 text-[13px] text-warm-white/55 line-clamp-2">
                          {e.content}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 mt-0.5 text-[11px] uppercase tracking-[0.1em] text-accent/70">
                      {LABELS.get(e.category) ?? "Your story"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove "${e.title}" from your foundation?`)) {
                          deleteEntry.mutate(e.id);
                        }
                      }}
                      aria-label={`Remove ${e.title}`}
                      className="shrink-0 mt-0.5 p-1 text-warm-white/25 hover:text-warm-white/70 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <Fold
            title="More ways to add"
            hint="Upload a document, record your voice, see which areas he still knows nothing about, or test what he's understood."
          >
            <VictoryKnowledgeBase />
          </Fold>

          <Fold
            title="Your spiritual profile"
            hint="The short version — what you're governing, where you're strong, which disciplines you keep."
          >
            <SpiritualProfile />
          </Fold>

          <Fold
            title="Teaching you've received"
            hint="Everything Michael has taught you, with the scripture it stood on."
          >
            <TeachingsList />
          </Fold>
        </>
      )}
    </div>
  );
}

/* ───── Add one thing ───── */

function AddForm({
  onDone,
  addEntry,
}: {
  onDone: () => void;
  addEntry: ReturnType<typeof useVictoryKnowledgeBase>["addEntry"];
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("life_context");

  const submit = () => {
    if (!title.trim()) return;
    addEntry.mutate(
      { title: title.trim(), content: content.trim(), category },
      {
        onSuccess: () => {
          setTitle("");
          setContent("");
          onDone();
        },
      },
    );
  };

  return (
    <div className="px-6 py-5 border-b border-warm-white/5 space-y-3 bg-warm-white/[0.02]">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="In a few words — e.g. Where my temper comes from"
        className="bg-warm-white/5 border-warm-white/15 text-warm-white placeholder:text-warm-white/35"
      />
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Say it plainly. He reads this before he answers you."
        rows={4}
        className="resize-none bg-warm-white/5 border-warm-white/15 text-warm-white placeholder:text-warm-white/35"
      />
      <div className="flex items-center gap-3">
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[220px] bg-warm-white/5 border-warm-white/15 text-warm-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          onClick={submit}
          disabled={!title.trim() || addEntry.isPending}
          className="bg-accent text-charcoal-black hover:bg-accent/90"
        >
          {addEntry.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add to foundation"}
        </Button>
        <button
          type="button"
          onClick={onDone}
          className="text-[13px] text-warm-white/50 hover:text-warm-white/80"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

/** A closed section. Open it when you want it; it isn't a door you have to pass. */
function Fold({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-accent/15 bg-charcoal-black overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-4 px-6 py-5 text-left transition-colors hover:bg-warm-white/[0.03]"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
            {title}
          </p>
          <p className="mt-1.5 text-[13px] text-warm-white/55">{hint}</p>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-accent/70 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-accent/70 shrink-0" />
        )}
      </button>
      {open && <div className="border-t border-warm-white/5 px-6 py-6">{children}</div>}
    </section>
  );
}
