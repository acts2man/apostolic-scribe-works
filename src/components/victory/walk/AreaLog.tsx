import { useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { WalkArea } from "@/hooks/useVictoryWalk";

/**
 * Logging an area.
 *
 * Every area used to end at a bare button — "Log prayer", "Complete reflection"
 * — under five blocks of reading, with nowhere to say what actually happened.
 * Prayer had no notes at all, and Submission's three steps were printed as
 * prose to read rather than asked as questions to answer.
 *
 * So one shape, everywhere: name the thing, answer what this area asks, say a
 * word about it. The questions are the area's own progression steps, which is
 * why they no longer need printing twice.
 */

export interface AreaLogDetail {
  kind: "area-log";
  name?: string;
  minutes?: number;
  answers?: { key: string; title: string; text: string }[];
  note?: string;
}

interface Props {
  area: WalkArea;
  submitting: boolean;
  onLog: (detail: AreaLogDetail) => void;
  /** Hands the whole thing to Michael instead of the form. */
  onTellMichael: (opener: string) => void;
}

export default function AreaLog({ area, submitting, onLog, onTellMichael }: Props) {
  const copy = COPY[area.teaching.slug] ?? DEFAULT_COPY;
  // A reflection area asks its own progression steps; everything else keeps the
  // form to a name and a note.
  const steps = area.archetype === "reflection" ? area.rungs : [];

  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  const wantsMinutes = area.archetype === "ladder" && area.escalating;

  const submit = () => {
    const detail: AreaLogDetail = { kind: "area-log" };
    if (name.trim()) detail.name = name.trim();
    const mins = Number(minutes);
    if (wantsMinutes && Number.isFinite(mins) && mins > 0) detail.minutes = mins;
    const filled = steps
      .map((s, i) => ({
        key: s.key || String(i),
        title: s.title || `Step ${i + 1}`,
        text: (answers[s.key || String(i)] ?? "").trim(),
      }))
      .filter((a) => a.text);
    if (filled.length) detail.answers = filled;
    if (note.trim()) detail.note = note.trim();
    onLog(detail);
    setName("");
    setMinutes("");
    setAnswers({});
    setNote("");
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={copy.namePlaceholder}
          className="h-11"
        />
        {wantsMinutes && (
          <Input
            value={minutes}
            onChange={(e) => setMinutes(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="mins"
            inputMode="numeric"
            className="h-11 w-24 shrink-0 text-center"
          />
        )}
      </div>

      {steps.map((s, i) => {
        const key = s.key || String(i);
        return (
          <div key={key}>
            <label className="mos-vic-log-label" htmlFor={`area-log-${key}`}>
              {s.title || `Step ${i + 1}`}
            </label>
            <Textarea
              id={`area-log-${key}`}
              value={answers[key] ?? ""}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [key]: e.target.value }))}
              placeholder={stripHtml(s.detail_html) || "Honestly — how is this one?"}
              rows={2}
              className="resize-none"
            />
          </div>
        );
      })}

      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={copy.notePlaceholder}
        rows={3}
        className="resize-none"
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={submit}
          disabled={submitting}
          className="bg-accent text-charcoal-black hover:bg-accent/90"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : copy.action}
        </Button>
        <button
          type="button"
          onClick={() => onTellMichael(copy.michaelOpener)}
          className="mos-vic-log-alt"
        >
          <MessageCircle /> Say it to Michael instead
        </button>
      </div>
      <p className="mos-vic-log-hint">
        Everything here is optional except showing up. A blank log still counts.
      </p>
    </div>
  );
}

/* ───── What each area asks for, in its own words ───── */

interface Copy {
  namePlaceholder: string;
  notePlaceholder: string;
  action: string;
  michaelOpener: string;
}

const DEFAULT_COPY: Copy = {
  namePlaceholder: "Name it — what was this one about?",
  notePlaceholder: "Anything worth keeping.",
  action: "Log it",
  michaelOpener: "I want to log something for this area.",
};

const COPY: Record<string, Copy> = {
  prayer: {
    namePlaceholder: "What did you bring to Him?",
    notePlaceholder: "What did you pray about, and what did He say back?",
    action: "Log today's prayer",
    michaelOpener: "I prayed today. Let me tell you what I brought to Him.",
  },
  submission: {
    namePlaceholder: "Who or what did this involve?",
    notePlaceholder: "Where it cost you something, and where it didn't.",
    action: "Log this week's reflection",
    michaelOpener: "I want to be honest about submission this week.",
  },
  ministry: {
    namePlaceholder: "What are you serving in?",
    notePlaceholder: "What happened, and who it was for.",
    action: "Log it",
    michaelOpener: "I want to tell you where I'm serving right now.",
  },
};

/** Progression detail is authored HTML; as a placeholder it needs the text. */
function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}
