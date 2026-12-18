import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, Lock } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useVictoryFast } from "@/hooks/useVictoryWatch";
import { greetingName } from "@/lib/ministerName";
import { GATE_COPY, buildWalk, daysAway, focusGate, prayed, readWordToday } from "@/lib/victoryWalk";
import { SHORT_DAYS, gateBy, weekdayOf, type GateKey } from "@/lib/victoryWall";
import { useWall } from "@/components/victory/wall/useWall";
import CheckInOverlay from "@/components/victory/daily/CheckInOverlay";
import { FastSheet, PrayerSheet, WordSheet } from "@/components/victory/daily/StrengthSheets";
import { GoalCard, MiniWall, Wait, longDate, savedToast } from "@/components/victory/daily/common";

/**
 * Today (redesigned 2026-12-18): the goal, the wall, the day's strength (prayer,
 * the Word, fasting, each with optional notes), the gate to guard, and the check-in,
 * which can be done any time and opened again.
 */
export default function VictoryToday() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const W = useWall();
  const { today, todayRow, watches, now } = W;
  const { fast, setFast, endFast } = useVictoryFast();
  const [layer, setLayer] = useState<null | "prayer" | "word" | "fast" | "check">(null);
  const [backAnyway, setBackAnyway] = useState(false);

  const walk = useMemo(() => buildWalk(watches, today), [watches, today]);
  const focus = useMemo(() => focusGate(walk, today), [walk, today]);
  const away = daysAway(walk, today);
  const def = gateBy(focus.key);
  const fastDay = !!fast && fast.days.includes(SHORT_DAYS[weekdayOf(today)]);

  if (W.error) return <div className="wv wv-page"><LoadFailed what="your wall" error={W.error} onRetry={() => void W.refetch()} /></div>;
  if (W.isLoading) return <div className="wv wv-page"><Wait /></div>;

  const hour = now.getHours();
  const part = hour < 4 || hour >= 18 ? "evening" : hour < 12 ? "morning" : "afternoon";
  const prof = profile as { display_name?: string | null; ministerial_title?: string | null } | null | undefined;
  const who = greetingName(prof?.display_name || (user?.user_metadata?.display_name as string | undefined), prof?.ministerial_title);
  const kept = !!todayRow?.sealed_at;
  const p = !!todayRow && prayed(todayRow), r = !!todayRow && readWordToday(todayRow), f = !!todayRow?.fasted;

  const saveDay = (payload: Record<string, unknown>, headline: string) =>
    W.saveDay.mutate({ watch_date: today, ...payload } as never, {
      onSuccess: () => { setLayer(null); savedToast(navigate, headline, "In today’s record, and in this week’s recap on Progress.", "/victory/progress"); },
    });

  const overlays = (
    <>
      {layer === "prayer" && <PrayerSheet row={todayRow} busy={W.saveDay.isPending} onClose={() => setLayer(null)} onSave={(x) => saveDay({ ...x }, x.prayer_minutes ? "Prayer saved" : "Prayer cleared")} />}
      {layer === "word" && <WordSheet row={todayRow} gate={focus.key} busy={W.saveDay.isPending} onClose={() => setLayer(null)} onSave={(x) => saveDay({ ...x }, x.word_read ? "Reading saved" : "Reading cleared")} />}
      {layer === "fast" && <FastSheet row={todayRow} gate={focus.key} plan={fast} busy={W.saveDay.isPending || setFast.isPending}
        onClose={() => setLayer(null)} onSave={(x) => saveDay({ ...x }, x.fasted ? "Fast saved" : "Fast cleared")}
        onPlan={(kind, days) => setFast.mutate({ kind, days, gate: (fast?.gate as GateKey) ?? focus.key }, { onSuccess: () => { setLayer(null); savedToast(navigate, "Fast planned", "Today shows it on the days you chose.", "/victory", "OK"); } })}
        onEndPlan={() => endFast.mutate(today, { onSuccess: () => setLayer(null) })} />}
      {layer === "check" && <CheckInOverlay today={today} watches={watches} row={todayRow} busy={W.checkIn.isPending} checkIn={W.checkIn.mutate} onClose={() => setLayer(null)} />}
    </>
  );

  /* After time away: nothing was taken. */
  if (away !== null && !backAnyway) {
    return (
      <div className="wv wv-page">
        <p className="wv-label">{away} {away === 1 ? "day" : "days"} away</p>
        <h1 className="wv-h1">When I fall, I shall arise.</h1>
        <p className="wv-scripture">“Rejoice not against me, O mine enemy: when I fall, I shall arise; when I sit in darkness, the LORD shall be a light unto me.” <span className="wv-ref">MICAH 7:8</span></p>
        <div className="wv-card">
          <div className="wv-row"><MiniWall walk={walk} /><div className="wv-grow">
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{walk.bricks} bricks, all still there.</p>
            <p className="wv-sub" style={{ marginTop: 4 }}>A missed day lays nothing and takes nothing. Pick up where you are.</p>
          </div></div>
        </div>
        <button type="button" className="wv-btn" onClick={() => setBackAnyway(true)}>Start again today <ArrowRight /></button>
      </div>
    );
  }

  const tiles = [
    { key: "prayer" as const, name: "Prayer", on: p, status: p ? `${todayRow!.prayer_minutes} min${todayRow!.prayed_in_spirit ? " · in the Spirit" : ""}` : "Tap when you have prayed",
      noted: !!(todayRow?.prayer_detail?.heard || todayRow?.prayer_detail?.impact || todayRow?.prayer_note) },
    { key: "word" as const, name: "The Word", on: r, status: r ? `${todayRow!.word_read}` : `${def.chapter} · for your ${GATE_COPY[focus.key].short.toLowerCase()} gate`,
      noted: !!(todayRow?.word_detail?.heard || todayRow?.word_detail?.impact) },
    { key: "fast" as const, name: "Fasting", on: f, status: f ? (todayRow?.fast_detail?.kind ?? "Fasting today") : fastDay ? `Planned today · ${fast!.kind}` : "Not today · plan a fast",
      noted: !!todayRow?.fast_detail?.note },
  ];

  return (
    <div className="wv wv-page wv-wide">
      <div className="wv-between" style={{ alignItems: "flex-start" }}>
        <div>
          <p className="wv-date">{longDate(today)}</p>
          <h1 className="wv-h1">Good {part}{who ? `, ${who}` : ""}.</h1>
        </div>
        <span title="Locked with your PIN. Private to you." aria-label="Locked and private" style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--wv-panel)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--wv-gold)", flex: "0 0 auto" }}><Lock size={18} /></span>
      </div>

      <div className="wv-split">
        <div>
          <Link to="/victory/wall" className="wv-wallcard">
            <MiniWall walk={walk} />
            <div className="wv-grow">
              <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{walk.bricks} {walk.bricks === 1 ? "brick" : "bricks"} laid</p>
              <p style={{ margin: "3px 0 0", fontSize: 13, lineHeight: 1.45, color: "var(--wv-ink-3)" }}>
                {walk.daysKept === 0 ? "Check in tonight to lay your first bricks."
                  : focus.state === "cracked" ? `${focus.name} mending · ${focus.mend} of 3`
                  : `${walk.standing} of 5 gates standing`}
              </p>
            </div>
            <ChevronRight />
          </Link>

          <section style={{ display: "flex", flexDirection: "column", gap: 10 }} aria-label="Your strength today">
            <div className="wv-between"><h2 className="wv-label">Your strength today</h2><span className="wv-small">{[p, r, f].filter(Boolean).length} of 3</span></div>
            <div className="wv-tiles">
              {tiles.map((t) => (
                <button key={t.key} type="button" className="wv-tile" aria-pressed={t.on} onClick={() => setLayer(t.key)}>
                  <span className="dot">{t.on ? <Check /> : <i />}</span>
                  <b>{t.name}</b>
                  <small>{t.status}</small>
                  <span className="note">{t.on ? (t.noted ? "Notes saved" : "Add notes") : ""}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="wv-card soft" aria-label="Guard today">
            <p className="wv-label">Guard today · {focus.name}</p>
            <p className="wv-scripture">“{def.text}”</p>
            <div className="wv-between" style={{ alignItems: "center" }}>
              <span className="wv-small">{def.ref} · say it when it comes</span>
              <Link className="wv-link" to={`/victory/wall/${focus.key}`}>Open the gate</Link>
            </div>
          </section>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button type="button" className="wv-btn" onClick={() => setLayer("check")}>
              {kept ? "Change today’s check-in" : "Check in for today"} <ArrowRight />
            </button>
            <p className="wv-small" style={{ margin: 0, textAlign: "center" }}>
              {kept ? "Today is kept. You can still change it." : "About a minute · any time before you sleep"}
            </p>
          </div>
        </div>
        <div>
          <GoalCard />
        </div>
      </div>
      {overlays}
    </div>
  );
}
