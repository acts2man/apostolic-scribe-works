import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Loader2, Eye, Ear, MessageCircle, Brain, Users } from "lucide-react";
import { format, isToday } from "date-fns";
import type { WalkArea, AreaActivity } from "@/hooks/useVictoryWalk";

// The five gates of Ruling Your Spirit, from the authored teaching. This is a
// mirror, not a scoreboard — self-examination, never pass/fail.
const GATES = [
  { key: "eyes", label: "Eyes", prompt: "What you let yourself look at", icon: Eye },
  { key: "ears", label: "Ears", prompt: "What you gave your hearing to", icon: Ear },
  { key: "mouth", label: "Mouth", prompt: "What you spoke, and how", icon: MessageCircle },
  { key: "mind", label: "Mind", prompt: "What you dwelt on", icon: Brain },
  { key: "company", label: "Company & Places", prompt: "Who you kept, where you went", icon: Users },
] as const;

export type GateRating = "strong" | "mixed" | "struggled";

const RATINGS: { value: GateRating; label: string }[] = [
  { value: "strong", label: "Strong" },
  { value: "mixed", label: "Mixed" },
  { value: "struggled", label: "Struggled" },
];

// Grace-toned, never alarming — "struggled" is quieter, not red.
const RATING_ACTIVE: Record<GateRating, string> = {
  strong: "border-accent/50 bg-accent/15 text-accent",
  mixed: "border-warm-white/25 bg-warm-white/10 text-warm-white/90",
  struggled: "border-warm-white/15 bg-warm-white/5 text-warm-white/65",
};

export interface GateEntry {
  key: string;
  rating: GateRating | null;
  note?: string;
}
export interface FiveGatesDetail {
  kind: "five-gates";
  gates: GateEntry[];
  offGuard?: string;
}

/** Read an activity row's detail jsonb back into a five-gates reflection, if it is one. */
export function parseGates(detail: any): FiveGatesDetail | null {
  if (!detail || detail.kind !== "five-gates" || !Array.isArray(detail.gates)) return null;
  return detail as FiveGatesDetail;
}

function todaysReflectionDetail(activity: AreaActivity[], slug: string): FiveGatesDetail | null {
  const todays = activity.find(
    (e) => e.area_slug === slug && e.event_type === "practice" && isToday(new Date(e.created_at)),
  );
  return todays ? parseGates(todays.detail) : null;
}

// ── The capture form ─────────────────────────────────────────────────────────
export function FiveGatesForm({
  onSubmit,
  submitting,
}: {
  onSubmit: (detail: FiveGatesDetail) => void;
  submitting: boolean;
}) {
  const [ratings, setRatings] = useState<Record<string, GateRating | null>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [offGuard, setOffGuard] = useState("");

  const submit = () => {
    const gates: GateEntry[] = GATES.map((g) => ({
      key: g.key,
      rating: ratings[g.key] ?? null,
      note: notes[g.key]?.trim() || undefined,
    }));
    onSubmit({ kind: "five-gates", gates, offGuard: offGuard.trim() || undefined });
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-warm-white/55 italic leading-relaxed">
        A mirror, not a scoreboard. Walk back through the gates of your day — honestly, with grace.
        Completing the reflection keeps the watch, however the gates went.
      </p>

      {GATES.map((g) => (
        <GateRow
          key={g.key}
          gate={g}
          rating={ratings[g.key] ?? null}
          onRate={(r) => setRatings((s) => ({ ...s, [g.key]: r }))}
          note={notes[g.key] ?? ""}
          onNote={(v) => setNotes((s) => ({ ...s, [g.key]: v }))}
        />
      ))}

      <div className="space-y-2">
        <label className="text-xs font-medium text-warm-white/55">
          Anything today that caught you off guard?
        </label>
        <Textarea
          value={offGuard}
          onChange={(e) => setOffGuard(e.target.value)}
          rows={2}
          placeholder="The unexpected thing — a moment, a thought, a trigger you didn't see coming…"
          className="bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30"
        />
      </div>

      <Button
        onClick={submit}
        disabled={submitting}
        className="bg-accent text-charcoal-black hover:bg-accent/90"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Complete tonight's reflection"}
      </Button>
      <p className="text-[11px] text-warm-white/35">
        Your watch holds no matter how tonight went — a day of all "Struggled" still keeps the streak.
      </p>
    </div>
  );
}

function GateRow({
  gate,
  rating,
  onRate,
  note,
  onNote,
}: {
  gate: (typeof GATES)[number];
  rating: GateRating | null;
  onRate: (r: GateRating | null) => void;
  note: string;
  onNote: (v: string) => void;
}) {
  const Icon = gate.icon;
  const [showNote, setShowNote] = useState(!!note);
  return (
    <div className="rounded-xl border border-accent/15 bg-charcoal-black/40 p-4">
      <div className="flex items-center gap-2.5 mb-3">
        <div className="h-8 w-8 rounded-lg bg-accent/12 text-accent flex items-center justify-center shrink-0">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="font-medium text-warm-white leading-tight">{gate.label}</p>
          <p className="text-[11px] text-warm-white/45">{gate.prompt}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {RATINGS.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => onRate(rating === r.value ? null : r.value)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
              rating === r.value
                ? RATING_ACTIVE[r.value]
                : "border-warm-white/10 text-warm-white/50 hover:border-accent/25 hover:text-warm-white/75",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>
      {!showNote ? (
        <button
          type="button"
          onClick={() => setShowNote(true)}
          className="mt-3 text-[11px] text-accent/70 hover:text-accent"
        >
          + add a note
        </button>
      ) : (
        <Textarea
          value={note}
          onChange={(e) => onNote(e.target.value)}
          rows={2}
          placeholder="A success, a slip, or something you didn't expect…"
          className="mt-3 bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30 text-sm"
        />
      )}
    </div>
  );
}

// ── Read-only views ──────────────────────────────────────────────────────────
function RatingPill({ rating }: { rating: GateRating }) {
  const label = RATINGS.find((r) => r.value === rating)?.label ?? rating;
  return (
    <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", RATING_ACTIVE[rating])}>
      {label}
    </span>
  );
}

export function ReflectionReadout({ detail }: { detail: FiveGatesDetail }) {
  const byKey = new Map(detail.gates.map((g) => [g.key, g]));
  return (
    <div className="space-y-2.5">
      {GATES.map((g) => {
        const entry = byKey.get(g.key);
        const Icon = g.icon;
        return (
          <div key={g.key} className="flex items-start gap-2.5">
            <div className="h-6 w-6 rounded-md bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0.5">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[13px] text-warm-white/85">{g.label}</span>
                {entry?.rating ? (
                  <RatingPill rating={entry.rating} />
                ) : (
                  <span className="text-[10px] text-warm-white/30">not noted</span>
                )}
              </div>
              {entry?.note && (
                <p className="text-[12px] text-warm-white/55 mt-0.5 leading-snug">{entry.note}</p>
              )}
            </div>
          </div>
        );
      })}
      {detail.offGuard && (
        <div className="pt-2 mt-1 border-t border-warm-white/10">
          <p className="text-[10px] uppercase tracking-wider text-accent/60 mb-1">Caught off guard</p>
          <p className="text-[12px] text-warm-white/70 leading-snug">{detail.offGuard}</p>
        </div>
      )}
    </div>
  );
}

// Action surface for the area detail view: tonight's form, or today's reflection
// read-only once it's done.
export function RulingReflectionPanel({
  area,
  activity,
  submitting,
  onSubmit,
}: {
  area: WalkArea;
  activity: AreaActivity[];
  submitting: boolean;
  onSubmit: (detail: FiveGatesDetail) => void;
}) {
  const doneToday = area.practicedThisPeriod;
  const todays = doneToday ? todaysReflectionDetail(activity, area.teaching.slug) : null;

  if (doneToday) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-accent/90">Tonight's reflection is done — the watch holds. Rest well.</p>
        {todays && <ReflectionReadout detail={todays} />}
      </div>
    );
  }
  return <FiveGatesForm submitting={submitting} onSubmit={onSubmit} />;
}

// A warm, journal-style history of past reflections (not a stats panel).
export function ReflectionJournal({ activity, slug }: { activity: AreaActivity[]; slug: string }) {
  const entries = activity
    .filter((e) => e.area_slug === slug && e.event_type === "practice")
    .map((e) => ({ id: e.id, at: e.created_at, detail: parseGates(e.detail) }))
    .filter((e): e is { id: string; at: string; detail: FiveGatesDetail } => !!e.detail)
    .slice(0, 7);

  if (entries.length === 0) return null;

  return (
    <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5">
      <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-accent/80 mb-4">
        Your watch, evening by evening
      </h3>
      <div className="space-y-5">
        {entries.map((e) => (
          <div key={e.id} className="border-l-2 border-accent/20 pl-4">
            <p className="text-[11px] text-warm-white/40 mb-2">{format(new Date(e.at), "EEEE, MMM d")}</p>
            <ReflectionReadout detail={e.detail} />
          </div>
        ))}
      </div>
    </div>
  );
}
