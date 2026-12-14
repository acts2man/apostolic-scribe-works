import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Loader2, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { displayError } from "@/lib/edgeFunctionError";
import { findRef } from "@/lib/scriptureRef";

/**
 * Guided study (2026-12-14): the person studies the passage themselves —
 * observe, interpret, apply — and each answer gets a response from study-engine's
 * "guide" action, which reads the passage's real text and cross-references and
 * runs through the doctrinal gate. It teaches them to study rather than handing
 * them a finished study.
 */
type Step = "observe" | "interpret" | "apply";
const QUESTIONS: { step: Step; title: string; items: string[] }[] = [
  { step: "observe", title: "Observe — what does it say?", items: [
    "What is happening here? Who is speaking, to whom, and where?",
    "Which words or phrases repeat, or stand out to you?",
    "What does this passage show you about God?",
  ] },
  { step: "interpret", title: "Interpret — what does it mean?", items: [
    "What did this mean to the people who first heard it?",
    "Which other scripture helps you understand it?",
    "In one sentence, what is the central truth here?",
  ] },
  { step: "apply", title: "Apply — what does it ask of you?", items: [
    "Where does this truth meet your life right now?",
    "What will you do differently because of it?",
  ] },
];
const ALL = QUESTIONS.flatMap((g) => g.items.map((q) => ({ step: g.step, q })));

export interface GuidedSaved { passage: string; answers: Record<number, string>; responses: Record<number, string>; summary?: string }

export function GuidedStudy({ passage, saved, onExit }: { passage: string; saved?: GuidedSaved | null; onExit: () => void }) {
  const { user } = useAuth();
  const ref = useMemo(() => findRef(passage), [passage]);
  const [verses, setVerses] = useState<{ verse: number; text: string }[]>([]);
  const [loadingText, setLoadingText] = useState(true);
  const [answers, setAnswers] = useState<Record<number, string>>(saved?.answers ?? {});
  const [responses, setResponses] = useState<Record<number, string>>(saved?.responses ?? {});
  const [busy, setBusy] = useState<number | "summary" | null>(null);
  const [summary, setSummary] = useState<string>(saved?.summary ?? "");
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setLoadingText(true);
    void (async () => {
      if (!ref) { setLoadingText(false); return; }
      let q = supabase.from("verses").select("verse, text_kjv").eq("book", ref.book).eq("chapter", ref.chapter);
      if (ref.from !== null) q = q.gte("verse", ref.from).lte("verse", ref.to ?? ref.from);
      const { data } = await q.order("verse", { ascending: true }).limit(60);
      if (live) { setVerses((data ?? []).map((r: { verse: number; text_kjv: string }) => ({ verse: r.verse, text: r.text_kjv }))); setLoadingText(false); }
    })();
    return () => { live = false; };
  }, [ref]);

  const label = ref?.label ?? passage;
  const earlier = (upTo: number) => ALL.slice(0, upTo).map((x, i) => ({ question: x.q, answer: answers[i] ?? "" })).filter((x) => x.answer.trim());

  const check = async (i: number) => {
    const answer = (answers[i] ?? "").trim();
    if (!answer) return;
    setBusy(i);
    try {
      const { data, error } = await invokeEdgeFunction<{ response?: string; error?: string }>("study-engine", {
        action: "guide", passage: label, step: ALL[i].step, question: ALL[i].q, answer, earlier: earlier(i),
      }, 90_000);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResponses((r) => ({ ...r, [i]: String(data?.response ?? "").trim() }));
    } catch (e) {
      toast.error(displayError(e, "Could not respond to that just now. Try again."));
    } finally { setBusy(null); }
  };

  const pullTogether = async () => {
    setBusy("summary");
    try {
      const { data, error } = await invokeEdgeFunction<{ response?: string; error?: string }>("study-engine", {
        action: "guide", passage: label, step: "summary", question: "", answer: "", earlier: earlier(ALL.length),
      }, 90_000);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setSummary(String(data?.response ?? "").trim());
    } catch (e) {
      toast.error(displayError(e, "Could not pull your study together just now. Try again."));
    } finally { setBusy(null); }
  };

  const save = async () => {
    if (!user) { toast.error("Sign in to save studies"); return; }
    const results = { title: `Guided study · ${label}`, guided: { passage: label, answers, responses, summary } satisfies GuidedSaved };
    const { data, error } = await supabase.from("study_entries" as never).insert({
      user_id: user.id, study_mode: "guided", output_style: "guided", input_text: label,
      title: `Guided study · ${label}`, results, scripture_refs: [label],
    } as never).select("id").single();
    if (error) { toast.error(displayError(error, "Could not save this study. Please try again.")); return; }
    setSavedId((data as { id: string } | null)?.id ?? "saved");
    toast.success("Study saved");
  };

  const answered = ALL.filter((_, i) => (answers[i] ?? "").trim()).length;

  return (
    <div className="mos-guided">
      <button type="button" className="mx-backl" onClick={onExit}><ArrowLeft /> Back</button>
      <p className="mx-eyebrow">Guided study</p>
      <h1 className="mx-etitle">{label}</h1>
      <p className="mx-lede">Read it slowly, then answer in your own words. Each answer gets a response that points you back into the text. Skip any question you like.</p>

      <div className="mos-guided-grid">
        <aside className="mos-guided-text" aria-label={`${label}, King James Version`}>
          <p className="mx-label">The text · KJV</p>
          {loadingText ? <p className="mos-guided-wait"><Loader2 className="animate-spin" /> Opening the passage…</p>
            : verses.length === 0 ? <p className="mos-guided-wait">That passage could not be found. Go back and enter a reference like Psalm 23 or John 15:1-8.</p>
            : <div className="mos-guided-verses">{verses.map((v) => <p key={v.verse}><sup>{v.verse}</sup> {v.text}</p>)}</div>}
        </aside>

        <div className="mos-guided-qs">
          {QUESTIONS.map((g) => (
            <section key={g.step}>
              <h2 className="mos-guided-step">{g.title}</h2>
              {g.items.map((q) => {
                const i = ALL.findIndex((x) => x.q === q);
                return (
                  <div key={q} className="mos-guided-q">
                    <label htmlFor={`gq-${i}`}><span>{i + 1}</span>{q}</label>
                    <textarea id={`gq-${i}`} className="mx-field" rows={3} value={answers[i] ?? ""} placeholder="In your own words…"
                      onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} />
                    <div className="mos-guided-row">
                      <button type="button" className="mx-btn mx-ghost mx-sm" disabled={!(answers[i] ?? "").trim() || busy !== null} onClick={() => void check(i)}>
                        {busy === i ? <Loader2 className="animate-spin" /> : <Check />} {responses[i] ? "Respond again" : "Check my answer"}
                      </button>
                    </div>
                    {responses[i] && <div className="mos-guided-resp" role="status">{responses[i]}</div>}
                  </div>
                );
              })}
            </section>
          ))}

          <div className="mos-guided-end">
            {summary ? (
              <>
                <p className="mx-label">Your study, pulled together</p>
                <div className="mos-guided-summary">{summary}</div>
              </>
            ) : (
              <p className="mos-guided-wait">{answered === 0 ? "Answer a question or two, then pull your study together." : `${answered} of ${ALL.length} answered.`}</p>
            )}
            <div className="mos-guided-row">
              <button type="button" className="mx-btn" disabled={answered === 0 || busy !== null} onClick={() => void pullTogether()}>
                {busy === "summary" ? <Loader2 className="animate-spin" /> : <Sparkles />} {summary ? "Pull it together again" : "Pull it together"}
              </button>
              <button type="button" className="mx-btn mx-lamp" disabled={answered === 0 || !!savedId} onClick={() => void save()}>
                <Save /> {savedId ? "Saved" : "Save this study"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
