import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Gift, Loader2, X } from "lucide-react";
import { readReferral, saveReferral, type StoredReferral } from "@/lib/referral";

/** The referral this browser is holding, kept up to date when a code is added. */
export function useStoredReferral(): StoredReferral | null {
  const [r, setR] = useState<StoredReferral | null>(() => readReferral());
  useEffect(() => {
    const on = () => setR(readReferral());
    window.addEventListener("mos-referral", on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener("mos-referral", on); window.removeEventListener("storage", on); };
  }, []);
  return r;
}

const inviteLine = (r: StoredReferral) =>
  `${r.name ? `Invited by ${r.name}. ` : "You were invited. "}${r.gift > 0 ? `${r.gift} bonus credits come with your first paid month.` : ""}`.trim();

/** A thin note across the public site for someone who arrived through a referral link. */
export function InviteBar() {
  const r = useStoredReferral();
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(() => { try { return sessionStorage.getItem("mos-invite-hidden") === "1"; } catch { return false; } });
  if (!r || hidden || pathname.startsWith("/checkout")) return null; // checkout shows it on the card
  const hide = () => { setHidden(true); try { sessionStorage.setItem("mos-invite-hidden", "1"); } catch { /* fine */ } };
  return (
    <div className="s-invite" role="note">
      <Gift aria-hidden="true" /><span>{inviteLine(r)}</span>
      <button type="button" onClick={hide} aria-label="Hide this note"><X /></button>
    </div>
  );
}

/** On the checkout card: who invited them, or a box to type a code they were given. */
export function ReferralBox() {
  const r = useStoredReferral();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false);

  if (r) return <p className="s-co-ref"><Gift aria-hidden="true" /><span>{inviteLine(r)}</span></p>;
  if (!open) {
    return <p className="s-co-fine"><button type="button" className="s-co-link" onClick={() => setOpen(true)}>Referred by someone? Enter their code</button></p>;
  }
  const apply = async () => {
    if (!code.trim() || busy) return;
    setBusy(true); setBad(false);
    const saved = await saveReferral(code, "code");
    setBusy(false);
    if (!saved) setBad(true);
  };
  return (
    <div className="s-co-fields s-co-refbox">
      <label><span>Referral code</span>
        <span className="s-co-refrow">
          <input value={code} onChange={(e) => { setCode(e.target.value); setBad(false); }} autoCapitalize="characters" maxLength={20}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }} />
          <button type="button" className="s-btn dark" onClick={() => void apply()} disabled={busy || !code.trim()}>
            {busy ? <Loader2 className="animate-spin" /> : "Apply"}
          </button>
        </span>
      </label>
      {bad && <p className="s-co-fine">That code isn't active. Check it with the person who gave it to you.</p>}
    </div>
  );
}
