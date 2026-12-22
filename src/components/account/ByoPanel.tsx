import { useState } from "react";
import { Loader2, KeyRound, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useByo } from "@/hooks/useByo";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { BYO, PLANS, VICTORY_ADDON, byoEstimate, money, normalizePlan } from "@/data/plans";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { messageFromFunctionError } from "@/lib/edgeFunctionError";

/** Account → Own key. Shown only to members an admin has invited. */
export function ByoPanel() {
  const { user, isViewingAs } = useAuth();
  const qc = useQueryClient();
  const { data: byo } = useByo();
  const { plan: livePlan } = useSubscription();
  const plan = normalizePlan(livePlan) === "believer" ? "believer" : "minister";
  const std = PLANS.find((p) => p.id === plan)!;
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [victory, setVictory] = useState(true);

  async function call(action: string, body: Record<string, unknown> = {}) {
    setBusy(action);
    try {
      const { data, error } = await invokeEdgeFunction<any>("byo-key", { action, ...body }, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["my-byo", user?.id] });
      return data ?? {};
    } catch (e: any) {
      toast.error(await messageFromFunctionError(e, "That did not work. Nothing was changed."));
      return null;
    } finally {
      setBusy(null);
    }
  }

  if (!byo?.eligible) return null;
  const fee = BYO.fee[plan];
  const rows = [1000, 3500, 7000].map((c) => ({ credits: c, ...byoEstimate(plan, c) }));

  return (
    <>
      {isViewingAs && <div className="mx-stcard"><p className="mos-pages-acct-lead">You are viewing this member. Saving a key and paying are theirs to do, so those buttons are off.</p></div>}
      <div className="mx-stcard">
        <h3>Your own-key plan</h3>
        <p className="mos-pages-acct-lead">
          {byo.active
            ? <>Your own-key plan is <b>active</b>. The writing and studying run on your own Anthropic key, so you can use the platform as much as you like.</>
            : <>You have been invited to the own-key plan. <b>Until you start the subscription below, your account works just as it does now.</b> Once it starts, everything runs on your own key.</>}
        </p>
        <ul className="mos-pages-acct-recent">
          <li><span>{std.name} plan, standard price</span><b>{money(std.price)}/mo</b></li>
          <li><span>Platform fee on your own key (half)</span><b>{money(fee)}/mo</b></li>
          <li><span>Walk in Victory (optional, the same either way)</span><b>+{money(VICTORY_ADDON.price)}/mo</b></li>
          <li><span>The writing, studying and chat, paid to Anthropic by you</span><b>at their price</b></li>
          <li><span>Read aloud and transcription, {BYO.credits} credits a month</span><b>included</b></li>
        </ul>
        <p className="mx-hint">With your own key you pay the platform fee here, and Anthropic bills you directly for what you actually use, with no credit limit and no markup from us.</p>
      </div>

      <div className="mx-stcard">
        <h3>What you save, roughly</h3>
        <p className="mx-hint">A credit is about a third of a cent of the work behind it. These are rough monthly figures, not exact, and leave out Walk in Victory because it costs the same either way.</p>
        <ul className="mos-pages-acct-recent">
          {rows.map((r) => (
            <li key={r.credits}>
              <span>About {r.credits} credits of work ({r.credits === 1000 ? "a lighter month" : r.credits === 3500 ? "the whole standard allowance" : "a heavy month"})</span>
              <b>{money(r.standard)} → {money(r.own)} · save about {money(Math.max(0, Math.round(r.saves)))}</b>
            </li>
          ))}
        </ul>
        <p className="mx-hint">On the standard plan, work past your {std.credits} credits needs top-up packs. On your own key there is nothing to buy past.</p>
      </div>

      <div className="mx-stcard">
        <h3>Your Anthropic key</h3>
        {byo.has_key ? (
          <p className="mos-pages-acct-lead"><ShieldCheck style={{ width: 16, height: 16, display: "inline", verticalAlign: "-3px" }} /> Saved, ending in <b>{byo.last4}</b>. It is stored encrypted and never shown again.</p>
        ) : (
          <p className="mx-hint">Create a key at console.anthropic.com (API keys), then paste it here. It is checked with Anthropic, then stored encrypted. It is never shown again and only used for your own work.</p>
        )}
        <div className="mx-row">
          <input type="password" autoComplete="off" spellCheck={false} placeholder={byo.has_key ? "Paste a new key to replace it" : "sk-ant-…"} value={key} disabled={isViewingAs} onChange={(e) => setKey(e.target.value)} style={{ flex: 1, minWidth: 220 }} className="mx-field" aria-label="Anthropic key" />
          <button type="button" className="mx-btn mx-sm" disabled={isViewingAs || !key.trim() || busy === "save"} onClick={async () => { if (await call("save", { key })) { setKey(""); toast.success("Key saved."); } }}>
            {busy === "save" ? <Loader2 className="mos-pages-spin" /> : <KeyRound />}{byo.has_key ? "Replace key" : "Save key"}
          </button>
          {byo.has_key && (
            <button type="button" className="mx-btn mx-ghost mx-sm" disabled={isViewingAs || busy === "remove"} onClick={async () => { if (await call("remove")) toast.success("Key removed."); }}>Remove key</button>
          )}
        </div>
      </div>

      {!byo.active && (
        <div className="mx-stcard">
          <h3>Start my subscription</h3>
          <p className="mx-hint">This takes you to Stripe to pay the platform fee. When it is paid, your own-key plan starts and your credits stop being used for the writing. {byo.has_key ? "" : "Save your key first so it can start working right away."}</p>
          <label className="mx-hint" style={{ display: "flex", gap: 8, alignItems: "center", margin: "8px 0" }}>
            <input type="checkbox" checked={victory} onChange={(e) => setVictory(e.target.checked)} /> Add Walk in Victory (+{money(VICTORY_ADDON.price)}/mo)
          </label>
          <button type="button" className="mx-btn mx-sm" disabled={isViewingAs || busy === "checkout"}
            onClick={async () => { const d = await call("checkout", { victory }); if (d?.url) window.location.href = d.url; }}>
            {busy === "checkout" ? <Loader2 className="mos-pages-spin" /> : null}Start my subscription · {money(fee + (victory ? VICTORY_ADDON.price : 0))}/mo
          </button>
        </div>
      )}
    </>
  );
}
