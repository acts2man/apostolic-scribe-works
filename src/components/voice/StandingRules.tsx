import { useState } from "react";
import { Plus, Trash2, Loader2, Check, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import SectionHead from "@/components/voice/report/SectionHead";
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
  const { rules, isLoading, addRule, removeRule } = useVoiceRules();
  const [draft, setDraft] = useState("");
  const [isPreferred, setIsPreferred] = useState(true);

  const submit = () => {
    if (!draft.trim()) return;
    addRule.mutate(
      { content: draft, isPreferred },
      { onSuccess: () => setDraft("") },
    );
  };

  return (
    <section>
      <SectionHead
        eyebrow="Standing rules"
        description="Instructions about how to write for you. These go into every message, and they override anything the system infers from your uploads."
      />

      <div className="mos-ui-card space-y-4">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Reading your rules…</p>
        ) : rules.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              You have no standing rules yet. A rule is a sentence about how a message should be
              written — not what it should be about.
            </p>
            <div className="space-y-1.5">
              {EXAMPLES.map(e => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setDraft(e)}
                  className="block w-full text-left text-sm text-muted-foreground/90 hover:text-foreground border border-dashed border-accent/25 rounded-xl px-4 py-2.5 transition-colors"
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="mos-ui-list">
            {rules.map(rule => (
              <li key={rule.id}>
                {rule.is_preferred ? <Check /> : <Ban />}
                <span className="flex-1">{rule.content}</span>
                <button
                  type="button"
                  onClick={() => removeRule.mutate(rule.id)}
                  className="shrink-0 p-1.5 rounded-md text-muted-foreground/60 hover:text-destructive transition-colors"
                  aria-label="Remove rule"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-2.5 pt-1">
          <div className="mos-ui-segment">
            <button type="button" data-on={isPreferred} onClick={() => setIsPreferred(true)}>
              <Check /> Always do this
            </button>
            <button type="button" data-on={!isPreferred} onClick={() => setIsPreferred(false)}>
              <Ban /> Never do this
            </button>
          </div>

          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            maxLength={MAX_RULE_LENGTH}
            rows={2}
            placeholder="e.g. Never open with a generic statement — start in the text or in the burden."
            className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm resize-y outline-none focus:border-accent/60"
          />

          <div className="flex items-center justify-between gap-3">
            <p className="mos-ui-field-hint">
              {rules.length} of {MAX_RULES} · {MAX_RULE_LENGTH - draft.length} characters left
            </p>
            <Button
              onClick={submit}
              disabled={!draft.trim() || addRule.isPending || rules.length >= MAX_RULES}
              className="gap-2"
            >
              {addRule.isPending
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>
                : <><Plus className="h-4 w-4" /> Add rule</>}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
