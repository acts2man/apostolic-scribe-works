import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Flame, Footprints, Loader2 } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { useSwordDrill, useVictoryAssembly } from "@/hooks/useVictoryWatch";
import { ledger, monthCharge, monthOf } from "@/lib/victoryWall";
import { useWall } from "@/components/victory/wall/useWall";

const EMPTY = { serving: "", fruit: "", to_god: "", to_authority: "", to_body: "" };

/** The Assembly — Nehemiah 8:8. Once a month: read the whole wall, and answer for ministry and submission. */
export default function VictoryAssembly() {
  const { wall, watches, today, isLoading, error, refetch } = useWall();
  const { drills } = useSwordDrill();
  const month = monthOf(today);
  const A = useVictoryAssembly(month);
  const [f, setF] = useState(EMPTY);
  useEffect(() => {
    if (A.assembly) setF({
      serving: A.assembly.serving ?? "", fruit: A.assembly.fruit ?? "", to_god: A.assembly.to_god ?? "",
      to_authority: A.assembly.to_authority ?? "", to_body: A.assembly.to_body ?? "",
    });
  }, [A.assembly]);
  const L = ledger(wall, drills);
  const charge = useMemo(() => monthCharge(wall, watches, today), [wall, watches, today]);
  const monthName = new Date(`${month}T12:00:00`).toLocaleDateString(undefined, { month: "long" });
  const field = (k: keyof typeof EMPTY) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });
  const blank = Object.values(f).every((v) => !v.trim());

  if (error || A.error) return <section className="vic-view"><LoadFailed what="the assembly" error={error ?? A.error} onRetry={() => void refetch()} /></section>;

  return (
    <section className="vic-view vic-enter">
      <p className="vic-eyebrow">The assembly · monthly · Nehemiah 8:8</p>
      <h1 className="vic-v">They read in the book distinctly, and gave the sense.</h1>
      <p className="vic-sub">Some things don’t move by the day. Once a month you stand back, read the whole wall, and answer for the two things measured in seasons: where you serve, and who you’re under.</p>
      <div className="vic-ledger">
        <div><b>{isLoading ? "–" : L.nights}</b><span>Nights kept</span></div>
        <div><b>{isLoading ? "–" : L.stones}</b><span>Stones laid</span></div>
        <div><b>{isLoading ? "–" : L.repaired}</b><span>Breaches repaired</span></div>
        <div><b>{L.verses}</b><span>Verses learned</span></div>
      </div>
      <div className="vic-two">
        <div className="vic-panel"><p className="vic-label">Ministry · Romans 12:11</p><h3>Not slothful in business; fervent in spirit; serving the Lord.</h3>
          <label className="vic-f-label" htmlFor="as-m1">What are you serving in?</label><input id="as-m1" className="vic-field" placeholder="Name it" {...field("serving")} />
          <label className="vic-f-label" htmlFor="as-m2">What came of it this month?</label><textarea id="as-m2" className="vic-field" rows={4} placeholder="A person, a moment, something God did through it." {...field("fruit")} /></div>
        <div className="vic-panel"><p className="vic-label">Submission · Ephesians 5:21</p><h3>Submitting yourselves one to another in the fear of God.</h3>
          <div className="vic-q3">
            <div><label htmlFor="as-s1">To God</label><small>Where did you yield to Him this month when you didn’t want to?</small><textarea id="as-s1" className="vic-field" rows={2} {...field("to_god")} /></div>
            <div><label htmlFor="as-s2">To the authority He placed over you</label><small>Your pastor, your employer — did you honour them in word and in heart?</small><textarea id="as-s2" className="vic-field" rows={2} {...field("to_authority")} /></div>
            <div><label htmlFor="as-s3">To the body</label><small>Where did you prefer someone above yourself? — Romans 12:10</small><textarea id="as-s3" className="vic-field" rows={2} {...field("to_body")} /></div>
          </div></div>
      </div>
      <div className="vic-word" style={{ marginTop: 16 }}>
        <div className="vic-word-head"><span className="vic-mark"><Flame /></span><p className="vic-label">Next month’s charge · Michael</p></div>
        <p>{charge}</p>
        <div className="vic-row">
          <button type="button" className="vic-btn vic-wide" disabled={blank || A.close.isPending}
            onClick={() => A.close.mutate({ serving: f.serving.trim() || null, fruit: f.fruit.trim() || null, to_god: f.to_god.trim() || null, to_authority: f.to_authority.trim() || null, to_body: f.to_body.trim() || null })}>
            {A.close.isPending ? <Loader2 className="animate-spin" /> : A.assembly?.closed_at ? `Update ${monthName}’s assembly` : "Close the month"}
          </button>
        </div>
        {A.assembly?.closed_at && <p className="vic-hint">Closed {new Date(A.assembly.closed_at).toLocaleDateString(undefined, { day: "numeric", month: "long" })}. You can still change what you wrote until the month ends.</p>}
      </div>
      <Link className="vic-mini mos-wall-link" to="/victory/walk" style={{ marginTop: 16 }}><span className="vic-ic"><Footprints /></span>
        <div><strong>My Walk — the five areas</strong><small>Ruling your spirit, prayer, the Word, ministry and submission: the record you keep day by day</small></div><ChevronRight /></Link>
    </section>
  );
}
