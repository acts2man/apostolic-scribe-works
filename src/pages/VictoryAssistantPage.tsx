import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, HandHeart, Lock, MessageCircle } from "lucide-react";
import { Final, Head, HeroVideo, PageHero, Reveal, SIGN_UP, Site, Tool } from "@/components/site/kit";
import { VictoryMock } from "@/components/site/mockups";
import hero from "@/assets/site/victory-soldier.jpg";

const AREAS: [string, string][] = [
  ["Ruling Your Spirit", "The keystone. A daily reflection across five gates: your eyes, your ears, your mouth, your mind and the company you keep. This is the wall around everything else."],
  ["Prayer", "A ladder that grows by consistency, not by the clock. Start with ten minutes. The win is that you came."],
  ["The Word", "Comprehension over completion. One chapter, understood, is worth more than ten hurried through."],
  ["Ministry", "Commitment, not a streak. Be plugged in where you are, not a spectator."],
  ["Submission", "A reflection, not a scoreboard. Living under God’s authority first, then the authority He has placed in your life."],
];
const WEEK: [string, string][] = [
  ["Set your PIN", "Victory is between you and God. The PIN keeps it that way, even on a shared phone."],
  ["Tell it your story", "Go to What Michael knows and be honest. Michael can only walk with you as far as you let him know you."],
  ["Do your first evening reflection", "Five gates: eyes, ears, mouth, mind, company. Honest, not perfect."],
  ["Pray, and log it", "Do not worry about how long. Ten minutes. You showed up."],
  ["Study one chapter", "Who, what, when and where, why it matters, and who God is in it."],
  ["Tell Michael how it really is", "That one conversation is your check-in for the day."],
];

export default function VictoryAssistantPage() {
  return (
    <Site title="Victory Assistant — MinistryOS" description="A private, PIN-locked space for the daily work of ruling your spirit: prayer, the Word, and an honest account of how it is going. Built on grace, not performance.">
      <PageHero image={hero} mirror eye="The Victory Assistant" title={<>Walk in <em>victory.</em></>}
        lede="“He that hath no rule over his own spirit is like a city that is broken down, and without walls.” The Victory Assistant is a private place to build those walls, one honest day at a time.">
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><Link to="/for-believers" className="s-btn ghost">For believers</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <div className="s-split mfold">
            <Reveal className="txt">
              <p className="s-eye">What it is</p>
              <h2 className="s-h2">Not a habit tracker.<br /><em>A walk.</em></h2>
              <p className="s-lede">This is not a dashboard of spiritual categories and it is not a self-improvement app. It is about one thing: learning to rule your spirit and walk with God.</p>
              <p className="s-body">The whole space is built on grace, not performance. You will have hard days. When you do, you get back up. You are never shamed here, and a rough day never erases your progress. The goal is faithfulness over time, not a perfect record.</p>
              <blockquote className="s-scripture sm">“He that hath no rule over his own spirit is like a city that is broken down, and without walls.”<cite>Proverbs 25 : 28</cite></blockquote>
            </Reveal>
            {/* owner, 2026-12-15: the verse joins the words on the left; the Walk in Victory video takes the right */}
            <Reveal delay={0.1}><HeroVideo src="/video/walk-in-victory.mp4" poster="/video/walk-in-victory-poster.jpg" captions="/video/walk-in-victory.vtt" title="Walk in Victory"
              note={<><b>Watch: Walk in Victory</b> · 9 min · the goal, prayer, the Word and fasting, the check-in, the wall, Michael and your progress, with example content</>} /></Reveal>
          </div>
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="What carries it" title={<>Three things.<br /><em>Nothing here matters more.</em></>}
            lede="Everything on the screen is one of these three, or the record of them." />
          <div className="s-cards">
            {([[HandHeart, "Prayer", "Not the length of it. That you came."],
              [BookOpen, "The Word", "Understanding one passage, not covering ten."],
              [MessageCircle, "The truth", "Telling the truth about how it is going, out loud, to Michael. That is the check-in. There is no form to fill in."]] as const).map(([Icon, t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-card"><Icon className="ic" /><h3 className="s-h2" style={{ fontSize: 34 }}>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Tool num="Your companion" title={<>Michael keeps the record with you.</>}
            body={<><p className="s-body">Michael is on every screen in Victory, and he knows which part you are in. He knows your story because you told it to him in your knowledge base, so his help is not general.</p>
              <p className="s-body">And he writes to the record. When you tell him how the week went, that is your check-in. When you tell him you held your tongue, that becomes a breakthrough you can look back on. When a specific fight rises up, you name it to him while it is still small.</p></>}
            points={[["Victory Home.", "The day: today’s verse, today’s practice, and what you are standing against."], ["My Walk.", "The record: how the last weeks really went. Evidence, not a scoreboard."], ["What Michael knows.", "His picture of you, and the knowledge base you give him. The more honest you are, the less general his help."]]}
            mock={<VictoryMock />} />
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="My Walk" title={<>Five areas.<br /><em>Each grows its own way.</em></>}
            lede="Across all five, one rule holds: completing the practice is what matters. Your progress is never punished for an honest hard day." />
          <ul className="s-list">{AREAS.map(([t, d]) => <Reveal key={t} y={14}><li><strong>{t}</strong><p>{d}</p></li></Reveal>)}</ul>
        </div>
      </section>

      <section className="s-band ink0">
        <div className="s-wrap">
          <div className="s-split mfold">
            <Reveal className="txt">
              <p className="s-eye">Private by design</p>
              <h2 className="s-h2">Between you<br /><em>and God.</em></h2>
              <p className="s-lede">This is the one place you will write the truth into, so it is locked separately from the rest of MinistryOS.</p>
              <ul className="s-list" style={{ marginTop: 6 }}>
                <li><strong>Its own PIN</strong><p>Four digits, separate from your login. Signing in to MinistryOS does not open Victory.</p></li>
                <li><strong>It locks itself</strong><p>Leave Victory, or leave it idle, and it closes again. Five wrong attempts lock it for fifteen minutes.</p></li>
                <li><strong>Yours alone</strong><p>What you write is tied to your account and is not shown to anyone else.</p></li>
              </ul>
            </Reveal>
            <Reveal delay={0.1}><div style={{ display: "grid", placeItems: "center", aspectRatio: "1", borderRadius: 28, border: "1px solid var(--ink-line-2)", background: "radial-gradient(60% 60% at 50% 40%, rgba(201,170,113,.18), transparent 70%)" }}>
              <div style={{ display: "grid", gap: 22, justifyItems: "center" }}>
                <span style={{ width: 84, height: 84, borderRadius: "50%", display: "grid", placeItems: "center", background: "var(--ink-2)", border: "1px solid var(--lamp)", color: "var(--lamp-2)" }}><Lock size={30} /></span>
                <div style={{ display: "flex", gap: 14 }}>{[0, 1, 2, 3].map((i) => <i key={i} style={{ width: 15, height: 15, borderRadius: "50%", border: "1.5px solid var(--lamp)", background: i < 2 ? "var(--lamp)" : "transparent" }} />)}</div>
                <p style={{ fontFamily: "var(--serif)", fontSize: 30 }}>Enter your PIN</p>
              </div>
            </div></Reveal>
          </div>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head split eye="Your first week" title={<>You do not have to do<br /><em>everything at once.</em></>} lede="Walk it in order. Do these six things and you have begun. Everything else grows from here." />
          <ol className="s-list">{WEEK.map(([t, d], i) => <Reveal key={t} y={14}><li><strong><span style={{ color: "var(--gold)", fontStyle: "italic", marginRight: 14 }}>{i + 1}</span>{t}</strong><p>{d}</p></li></Reveal>)}</ol>
        </div>
      </section>

      <Final eye="Tonight is a good night to start" title={<>Build the <em>walls.</em></>} lede="One honest day. Then another." />
    </Site>
  );
}
