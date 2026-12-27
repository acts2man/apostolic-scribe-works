import { areaOf, useAccess } from "@/hooks/useAccess";
import { greetingName } from "@/lib/ministerName";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Brain, BrickWall, ChevronRight, Compass, FileText, Mic, NotebookPen, Plus, Zap } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import LoadFailed from "@/components/LoadFailed";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useProfile } from "@/hooks/useProfile";
import { useVoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import { readPlanChoice } from "@/lib/planChoice";
import { useFounder } from "@/hooks/useFounder";
import { daysLeft } from "@/lib/founder";
import { fmtCredits, planLabel, VICTORY_ADDON } from "@/data/plans";
import "@/styles/app/overview.css";

/** A message's status, drawn in form rather than colour. Statuses the list does not know read as a draft. */
const STATUS: Record<string, [string, string]> = {
  idea: ["idea", "Idea"], draft: ["draft", "Draft"], in_progress: ["progress", "In progress"],
  ready: ["complete", "Ready to preach"], complete: ["complete", "Finished"], archived: ["idea", "Archived"],
};
const Status = ({ value }: { value: string }) => { const [s, label] = STATUS[value] ?? STATUS.draft; return <span className="mx-status" data-s={s}><i />{label}</span>; };

/** When something was last touched, in the words a person would use. */
function when(iso: string) {
  const d = new Date(iso), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

/** The dial behind the card on your desk: three rings, sixty marks and the lamp. */
function Dial() {
  const marks = Array.from({ length: 60 }, (_, i) => {
    const a = (i * 6 * Math.PI) / 180, r2 = i % 5 ? 143 : 147;
    return <line key={i} x1={150 + 139 * Math.cos(a)} y1={150 + 139 * Math.sin(a)} x2={150 + r2 * Math.cos(a)} y2={150 + r2 * Math.sin(a)} stroke="currentColor" strokeWidth="1" opacity={i % 5 ? 0.16 : 0.34} />;
  });
  const ang = (104 * Math.PI) / 180, lx = 150 + 104 * Math.cos(ang), ly = 150 + 104 * Math.sin(ang);
  return (
    <svg className="mx-arc" viewBox="0 0 300 300" aria-hidden="true">
      <defs><radialGradient id="mos-lamp-glow"><stop offset="0" stopColor="currentColor" stopOpacity=".5" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient></defs>
      <circle cx="150" cy="150" r="74" fill="none" stroke="currentColor" opacity=".2" /><circle cx="150" cy="150" r="104" fill="none" stroke="currentColor" opacity=".14" /><circle cx="150" cy="150" r="132" fill="none" stroke="currentColor" opacity=".09" />
      {marks}
      <circle cx={lx} cy={ly} r="26" fill="url(#mos-lamp-glow)" /><circle cx={lx} cy={ly} r="4.5" fill="currentColor" />
    </svg>
  );
}

const ART: Record<string, ReactNode> = {
  study: <svg className="mx-art" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M50 26C42 20 30 18 14 20v54c16-2 28 0 36 6 8-6 20-8 36-6V20C70 18 58 20 50 26zM50 26v54M22 34c8-.5 15 .5 21 3.5M22 46c8-.5 15 .5 21 3.5M22 58c8-.5 15 .5 21 3.5M57 37.5c6-3 13-4 21-3.5M57 49.5c6-3 13-4 21-3.5M57 61.5c6-3 13-4 21-3.5" /></svg>,
  preach: <svg className="mx-art" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M18 84l5-17L70 20a8.5 8.5 0 0 1 12 12L35 79zM62 28l12 12M23 67l12 12M14 90h60" /></svg>,
  walk: <svg className="mx-art" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M10 88V40h12V28h12v12h32V28h12v12h12v48zM10 56h80M10 72h80M30 40v16M50 40v16M70 40v16M20 56v16M40 56v16M60 56v16M80 56v16M30 72v16M70 72v16M42 88V78a8 8 0 0 1 16 0v10" /></svg>,
};
const DOORS = [
  { k: "study", n: "01", pill: "Study", title: "Open the Word", sub: "Read, explore, and go deeper", to: "/bible" },
  { k: "preach", n: "02", pill: "Preach", title: "Develop your message", sub: "Bring the burden. Find the thread.", to: "/sermons" },
  { k: "walk", n: "03", pill: "Walk", title: "Continue your walk", sub: "Reflect, grow, and walk in victory", to: "/victory" },
];
const TOOLS = [
  { to: "/study-engine", icon: Zap, title: "Study Engine", sub: "Follow a question into a deeper study" },
  { to: "/study-builder", icon: NotebookPen, title: "Study Builder", sub: "Create your own Bible study, with handouts" },
  { to: "/knowledge?tab=report", icon: Mic, title: "Voice report", sub: "How the system reads the way you preach" },
  { to: "/knowledge", icon: Brain, title: "Knowledge Base", sub: "Your sermons, notes, and source material" },
  { to: "/notes", icon: FileText, title: "Notes & Workspace", sub: "Keep the thoughts worth coming back to" },
  { to: "/study", icon: Compass, title: "Verse Reference", sub: "Cross-references, translations, word chains" },
  { to: "/victory", icon: BrickWall, title: "Walk in Victory", sub: "Tell Michael how your spirit is today" },
];

export default function Dashboard() {
  const { user, isViewingAs } = useAuth();
  // Each plan sees its own pillars: Free the Reader and notes, Believer + study, Minister + preaching,
  // Walk in Victory with the add-on. Wait for the plan rather than flash tools that are not theirs.
  const access = useAccess();
  const allowed = (to: string) => { const a = areaOf(to); return !a || access[a]; };
  const doors = DOORS.filter((d) => allowed(d.to)).map((d, i) => ({ ...d, n: String(i + 1).padStart(2, "0") }));
  const tools = TOOLS.filter((t) => allowed(t.to));
  const navigate = useNavigate();
  const { sermons, isLoading: sermonsLoading, error: sermonsError, refetch: refetchSermons } = useSermons();
  const { entries, error: entriesError, refetch: refetchEntries } = useKnowledgeBase();
  const { profile: userProfile, isLoading: profileLoading, isFetching: profileFetching } = useProfile();
  const { profile: voiceProfile } = useVoiceProfile();

  // Wait for the reads the first screen depends on, then let it rise in once.
  const isDataReady = !sermonsLoading && !profileLoading && !access.loading;
  const [show, setShow] = useState(false);
  useEffect(() => { if (isDataReady) { const t = setTimeout(() => setShow(true), 80); return () => clearTimeout(t); } }, [isDataReady]);

  useEffect(() => {
    // Not while an admin views as a member: onboarding would write to their profile.
    // Only on a fresh read (a cached copy from before setup finished must not send them back), and
    // replacing this entry, so Back from setup does not bounce off the Overview into setup again.
    if (user && !isViewingAs && !profileLoading && !profileFetching && userProfile && !userProfile.onboarding_completed) navigate("/onboarding", { replace: true });
  }, [user, isViewingAs, userProfile, profileLoading, profileFetching, navigate]);

  const confidence = voiceProfile?.overall_confidence ?? 0;
  const confidenceLabel = getConfidenceLabel(voiceProfile?.confidence_stage ?? "insufficient_evidence");
  const totalUploads = voiceProfile?.total_uploads_analyzed ?? 0;
  const pips = Math.max(0, Math.min(5, Math.round(confidence / 20)));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  // "Pastor Johnson" when they have a ministerial title, else their first name.
  const firstName = greetingName(userProfile?.display_name || user?.user_metadata?.display_name, userProfile?.ministerial_title);

  // Each plan is its own space (owner, 2026-12-16): its own name on the Overview, and
  // one quiet next step toward what it does not have yet.
  const space = access.preach ? { name: "Your ministry desk", lede: "Study the Word and prepare what you preach." }
    : access.study ? { name: "Your study", lede: "Read, then take any verse, word or theme deeper." }
    : { name: "Your reading room", lede: "Open the Word, look up the Greek and Hebrew, and keep your notes." };
  const picked = access.plan === "free" ? readPlanChoice() : null;
  const { data: founderOffer } = useFounder();
  const founder = founderOffer && !founderOffer.subscribed ? founderOffer : null;
  const left = founder ? daysLeft(founder.free_until) : 0;
  const daysWord = `${left} ${left === 1 ? "day" : "days"} left`;
  // A founding tester's one next step: send the video, then keep the half price.
  const next = access.loading || !access.plan ? null
    : founder?.video ? { eye: founder.free ? `Founding tester · ${daysWord} free` : "Founding tester", title: "Keep your plan at half price, for life", sub: founder.free ? "Add your card now and nothing is charged until your free month ends." : "Your free month has ended, and your founder rate is still yours.", to: "/account?tab=plan" }
    : founder?.free ? { eye: `Founding tester · ${daysWord} free`, title: left <= 7 ? "Send your video before your free month ends" : "Use it for something real, then tell us about it", sub: "A 60 to 90 second video opens your half price for life. See what to say in it.", to: "/account?tab=plan" }
    : picked ? { eye: "You picked a plan", title: `Finish starting ${planLabel(picked.plan)}${picked.billing === "year" ? " yearly" : ""}${picked.victory ? " with Walk in Victory" : ""}`, sub: "Your choice was kept for you. It starts with a 7-day free trial.", to: `/account?tab=plan&plan=${picked.plan}&victory=${picked.victory ? 1 : 0}${picked.billing === "year" ? "&billing=year" : ""}` }
    : access.plan === "free" ? { eye: "Go deeper", title: "Study every verse, word and theme with Believer", sub: "The Study Engine and the study assistant, with a 7-day free trial.", to: "/account?tab=plan&plan=believer&victory=1" }
    : access.plan === "believer" ? { eye: "Preach what you study", title: "Prepare your messages with Minister", sub: "The Message Builder drafts in your own voice. Move up any time; you pay only the difference this month.", to: "/account?tab=plan&plan=minister&victory=" + (access.victory ? 1 : 0) }
    : !access.victory ? { eye: "Walk in Victory", title: "Add Walk in Victory to your plan", sub: `Prayer, fasting and the nightly watch, with Michael. $${VICTORY_ADDON.price} a month, +${fmtCredits(VICTORY_ADDON.credits)} credits.`, to: `/account?tab=plan&plan=${access.plan}&victory=1` }
    : null;

  const nextStep = next && (
    <Link to={next.to} className="mos-ov-next"><div><p className="mx-label">{next.eye}</p><strong>{next.title}</strong><small>{next.sub}</small></div><ArrowRight /></Link>
  );

  if (!show) {
    return <div className="mx mx-main" aria-busy="true"><div className="mos-ov-wait"><i /><i /><i /></div></div>;
  }

  // The newest message is the one on the desk; the next five are the list.
  const [first, ...others] = sermons;
  const rest = others.slice(0, 5);
  // One failing read should not blank the page: a banner above, and what did load still shows.
  const loadFailure = sermonsError ?? entriesError ?? null;

  return (
    <div className="mx mx-main mx-enter">
      {loadFailure && <LoadFailed what="some of your dashboard" error={loadFailure} variant="inline" onRetry={() => { void Promise.all([refetchSermons(), refetchEntries()]); }} />}

      <section className="mx-hero">
        <div>
          <p className="mx-eyebrow">{date} · {space.name}</p>
          <h1 className="mx-greet">{firstName ? <>{greeting}, <em>{firstName}</em>.</> : <>Make space for <em>the work</em>.</>}</h1>
          <p className="mx-lede">{space.lede} Where would you like to begin today?</p>
        </div>
        <div className="mx-desk"><Dial />
          {!access.preach ? (
            <>
              <p className="mx-label">On your desk</p>
              <h3>Open the Word where you left off.</h3>
              <div className="mx-meta">{access.study ? "Read, then take any verse, word or theme deeper." : "Read, look up the Greek and Hebrew, and keep your notes."}</div>
              <div className="mx-actions"><Link to="/bible" className="mx-btn mx-lamp">Open the Bible <ArrowRight /></Link>{access.study ? <Link to="/study-engine" className="mx-btn mx-onink"><Plus /> New study</Link> : <Link to="/notes" className="mx-btn mx-onink">My notes</Link>}</div>
            </>
          ) : first ? (
            <>
              <p className="mx-label">On your desk · touched {when(first.updated_at)}</p>
              <h3>{first.title || "Untitled message"}</h3>
              <div className="mx-meta">{first.scripture && <b>{first.scripture}</b>}<Status value={first.status} /></div>
              <div className="mx-actions"><Link to="/sermons?view=drafts" className="mx-btn mx-lamp">Continue <ArrowRight /></Link><Link to="/sermons" className="mx-btn mx-onink"><Plus /> New message</Link></div>
            </>
          ) : (
            <>
              <p className="mx-label">On your desk</p>
              <h3>Every message begins somewhere.</h3>
              <div className="mx-meta">Bring a scripture, a thought, or the burden on your heart.</div>
              <div className="mx-actions"><Link to="/sermons" className="mx-btn mx-lamp"><Plus /> Begin your first message</Link></div>
            </>
          )}
        </div>
      </section>

      {founder && next && (founder.video || founder.free) && nextStep}

      <div className="mx-doors">
        {doors.map((d) => (
          <Link key={d.k} to={d.to} className="mx-door"><span className="mx-n">{d.n}</span><span className="mx-pill">{d.pill}</span><strong>{d.title}</strong><p>{d.sub}</p><span className="mx-go"><ArrowRight /></span>{ART[d.k]}</Link>
        ))}
      </div>

      <div className="mx-lower" style={access.preach ? undefined : { gridTemplateColumns: "1fr" }}>
        {access.preach && <section>
          <div className="mx-sechead"><h2 className="mx-sec">Your recent messages</h2>{sermons.length > 0 && <Link to="/sermons?view=drafts" className="mx-link">View all <ArrowRight /></Link>}</div>
          {rest.length > 0 ? (
            <div className="mx-rows">
              {rest.map((s) => (
                <Link key={s.id} to="/sermons?view=drafts" className="mx-mrow"><strong>{s.title || "Untitled message"}</strong><Status value={s.status} /><small>{s.scripture ? <><b>{s.scripture}</b> · </> : null}{when(s.updated_at)}</small></Link>
              ))}
            </div>
          ) : (
            <p className="mos-ov-none">{first ? "Your other messages will gather here as you write them." : "Your messages will gather here as you write them."}</p>
          )}
        </section>}
        <div>
          {access.preach && <section>
            <div className="mx-sechead"><h2 className="mx-sec">Your voice</h2><Link to="/knowledge?tab=report" className="mx-link">Voice report <ArrowRight /></Link></div>
            <div className="mx-voice">
              <div><b>{sermons.length}</b><span>Total sermons</span></div>
              <div><b>{entries.length}</b><span>Knowledge base</span></div>
              <div><b>{confidence}<sup>%</sup></b><span>Voice confidence</span><div className="mx-pips" role="img" aria-label={`${confidenceLabel.label}, ${pips} of 5`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < pips ? "mx-on" : undefined} />)}</div></div>
              <div><b>{totalUploads}</b><span>Sermons analysed</span></div>
            </div>
          </section>}
          <section>
            <div className="mx-sechead"><h2 className="mx-sec">Within reach</h2><span className="mx-label">Your tools</span></div>
            <div className="mx-tools">
              {tools.map((t) => <Link key={t.title} to={t.to} className="mx-tool"><span className="mx-ic"><t.icon /></span><div><strong>{t.title}</strong><small>{t.sub}</small></div><ChevronRight /></Link>)}
            </div>
          </section>
        </div>
      </div>

      {!(founder && (founder.video || founder.free)) && nextStep}

      {!user && (
        <div className="mos-ov-signin"><div><h2 className="mx-sec">A workspace that grows with you.</h2><p className="mx-lede">Sign in to save your messages, build your voice profile, and continue your journey.</p></div><Link to="/auth" className="mx-btn">Sign in <ArrowRight /></Link></div>
      )}
    </div>
  );
}
