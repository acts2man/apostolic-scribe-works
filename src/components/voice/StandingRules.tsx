import LoadFailed from "@/components/LoadFailed";
import { useLayoutEffect, useRef, useState } from "react";
import { Ban, Check, Loader2, Plus, X } from "lucide-react";
import { useVoiceRules, MAX_RULES, MAX_RULE_LENGTH } from "@/hooks/useVoiceRules";

const EXAMPLES = [
  "Never open with a generic statement like “We all tend to…” — start in the text or in the burden.",
  "Keep the altar call slow. Decelerate before the call, revisit the burden, then draw.",
  "Use KJV wording in every quotation, and never paraphrase a verse as though it were quoted.",
];

/**
 * Where the preacher writes rules about how to write for him.
 *
 * This exists because the builder was reading "rules" nobody had written as
 * rules. The voice coach said it would keep a rule active across future
 * messages; what it actually saved was the chat. Anything typed here is
 * deliberate, so it is the only thing generation treats as standing.
 */
export default function StandingRules() {
  const { rules, isLoading, error, refetch, addRule, removeRule } = useVoiceRules();
  const [draft, setDraft] = useState("");
  const [isPreferred, setIsPreferred] = useState(true);

  // The field is one line tall, as the design draws it, and grows with what is typed
  // (a rule can run to 320 characters).
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "";
    if (draft) el.style.height = `${Math.min(el.scrollHeight + 2, 220)}px`;
  }, [draft]);

  const submit = () => {
    if (!draft.trim()) return;
    addRule.mutate(
      { content: draft, isPreferred },
      { onSuccess: () => setDraft("") },
    );
  };

  return (
    <section>
      <div className="mx-khead">
        <p className="mx-eyebrow">Standing rules</p>
        <p className="mx-lede">
          Instructions about how to write for you. These go into every message, and they override anything the
          system infers from your uploads.
        </p>
      </div>

      <div className="mx-kcard">
        {isLoading ? (
          <p className="mx-vnote" style={{ margin: "0 0 4px" }}>Reading your rules…</p>
        ) : error && rules.length === 0 ? (
          <LoadFailed what="your standing rules" error={error} variant="inline" onRetry={() => void refetch()} />
        ) : rules.length === 0 ? (
          <>
            <p className="mx-vnote" style={{ margin: "0 0 4px" }}>
              You have no standing rules yet. A rule is a sentence about how a message should be
              written — not what it should be about.
            </p>
            {EXAMPLES.map(e => (
              <button key={e} type="button" className="mx-kex" onClick={() => setDraft(e)}>{e}</button>
            ))}
          </>
        ) : (
          rules.map((rule, i) => (
            <div key={rule.id} className="mx-krule">
              <span className="mx-n">{i + 1}</span>
              <p>
                {rule.content}
                <span className="mos-kb-kind">{rule.is_preferred ? "Always" : "Never"}</span>
              </p>
              <button type="button" className="mx-ib44" onClick={() => removeRule.mutate(rule.id)} aria-label="Remove rule">
                <X />
              </button>
            </div>
          ))
        )}

        <div className="mx-seg mos-kb-rulekind" role="group" aria-label="What kind of rule">
          <button type="button" aria-pressed={isPreferred} onClick={() => setIsPreferred(true)}>
            <Check /> Always do this
          </button>
          <button type="button" aria-pressed={!isPreferred} onClick={() => setIsPreferred(false)}>
            <Ban /> Never do this
          </button>
        </div>

        <form className="mx-kadd" onSubmit={e => { e.preventDefault(); submit(); }}>
          <textarea
            ref={field}
            className="mx-field"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            maxLength={MAX_RULE_LENGTH}
            rows={1}
            placeholder="e.g. Never open with a generic statement — start in the text or in the burden."
            aria-label="A new standing rule"
          />
          <button type="submit" className="mx-btn" disabled={!draft.trim() || addRule.isPending || rules.length >= MAX_RULES}>
            {addRule.isPending
              ? <><Loader2 className="mos-spin" /> Saving…</>
              : <><Plus /> Add rule</>}
          </button>
        </form>
        <p className="mos-kb-rulehint">
          {rules.length} of {MAX_RULES} · {MAX_RULE_LENGTH - draft.length} characters left
        </p>
      </div>
    </section>
  );
}
