import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Flame, HandHeart, Lock } from "lucide-react";
import { Final, Head, HeroVideo, PageHero, Reveal, SIGN_UP, Site, Tool } from "@/components/site/kit";
import hero from "@/assets/site/victory-soldier.jpg";
import shotToday from "@/assets/site/victory-today.jpg";
import shotCheckin from "@/assets/site/victory-checkin.jpg";
import shotWall from "@/assets/site/victory-wall.jpg";
import shotMichael from "@/assets/site/victory-michael.jpg";
import shotProgress from "@/assets/site/victory-progress.jpg";

// The public Walk in Victory page (rewritten 2026-12-21, owner: "show them what it is, what it's for, what it's
// about", less detailed than the tutorial video). It describes the daily walk of the 2026-12-18 redesign; the
// pictures are frames of the real app from that video (sample data). Checked against the code on 2026-12-21:
// GOAL in src/lib/victoryWalk.ts; Today, the strength sheets and the check-in (src/components/victory/daily/);
// the brick rules (victoryWalk.ts); the gate pages; Progress (weekRecap, Strength works); What Michael knows
// (MyFoundation.tsx: the breakdown, "Tell him something", the knowledge base with uploads); the lock
// (lib/victoryLock: 1, 5, 15 or 30 minutes, default 5; a reload or a closed app locks) and the PIN's five tries,
// then fifteen minutes (victory-pin). No denominational labels on public pages.

const GATES: [string, string, string][] = [
  ["Your eyes", "What you look at.", "“I made a covenant with mine eyes.” Job 31:1"],
  ["Your ears", "What you listen to.", "“Take heed what ye hear.” Mark 4:24"],
  ["Your mouth", "What you say.", "“Keep the door of my lips.” Psalm 141:3"],
  ["Your mind", "What you dwell on.", "“Bringing into captivity every thought.” 2 Corinthians 10:5"],
  ["Your company", "Who you walk with.", "“He that walketh with wise men shall be wise.” Proverbs 13:20"],
];
const FIRST: [string, string][] = [
  ["Set your PIN", "Walk in Victory is between you and God. Its own PIN keeps it that way, even on a shared phone."],
  ["Tell Michael who you are", "Open What Michael knows and say it plainly: what you are fighting, where it comes from, what you are believing God for."],
  ["Pray, read, and log it", "Tap Prayer, the Word or Fasting when you have done it. Notes are optional; what you heard from God is worth keeping."],
  ["Check in before you sleep", "Five gates, one minute. Held, slipped or not tested. Be honest: a slip you name gets mended."],
  ["Watch the wall", "Open My Wall and see what the day laid. Then do it again tomorrow."],
  ["Read your week", "After seven days, Progress shows your strong points, your weak points and your next steps."],
];

/** A frame of the real app, with example content. */
function Shot({ src, alt }: { src: string; alt: string }) {
  return (
    <div style={{ borderRadius: 18, overflow: "hidden", border: "1px solid rgba(201,170,113,.28)", background: "#0f151f", boxShadow: "0 40px 80px -40px rgba(10,14,20,.65)" }}>
      <img src={src} alt={alt} loading="lazy" width={1400} height={954} style={{ display: "block", width: "100%", height: "auto" }} />
    </div>
  );
}
const SHOT_NOTE = "From the app, with example content.";

export default function VictoryAssistantPage() {
  return (
    <Site title="Walk in Victory — MinistryOS" description="A private, PIN-locked place to rule over yourself: prayer, the Word and fasting every day, a one-minute check-in on five gates, a wall that rises as you hold them, and Michael, a companion who answers from the Word.">
      <PageHero image={hero} mirror eye="Walk in Victory" title={<>Rule over <em>yourself.</em></>}
        lede="“He that hath no rule over his own spirit is like a city that is broken down, and without walls.” Walk in Victory is a private place to build those walls again, one day at a time.">
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><Link to="/for-believers" className="s-btn ghost">For believers</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <div className="s-split mfold">
            <Reveal className="txt">
              <p className="s-eye">What it is for</p>
              <h2 className="s-h2">One goal.<br /><em>Complete rule over yourself.</em></h2>
              <p className="s-lede">To escape the corruption that is in the world through lust, and to become a partaker of the divine nature.</p>
              <p className="s-body">Victory means learning to govern yourself: against every influence of the world and the enemy that presses in from outside, and against every impulse of the flesh that rises up from inside. Prayer, the Word and fasting give you the power. Your gates are where you use it.</p>
              <blockquote className="s-scripture sm">“Whereby are given unto us exceeding great and precious promises: that by these ye might be partakers of the divine nature, having escaped the corruption that is in the world through lust.”<cite>2 Peter 1 : 4</cite></blockquote>
            </Reveal>
            <Reveal delay={0.1}><HeroVideo src="/video/walk-in-victory.mp4" poster="/video/walk-in-victory-poster.jpg" captions="/video/walk-in-victory.vtt" title="Walk in Victory"
              note={<><b>Watch: Walk in Victory</b> · 9 min · the goal, prayer, the Word and fasting, the check-in, the wall, Michael and your progress, with example content</>} /></Reveal>
          </div>
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="What it is about" title={<>The fight is won<br /><em>in the flesh.</em></>}
            lede="The enemy can only tempt you through your own desires. Bring the flesh under, and you guard your godliness and your holiness." />
          <div className="s-cards">
            {([[Flame, "Cleanse yourself", "“Let us cleanse ourselves from all filthiness of the flesh and spirit, perfecting holiness in the fear of God.” 2 Corinthians 7:1"],
              [HandHeart, "It is work", "Ruling your spirit is action and effort: bringing things under subjection so they never have dominion over you. “I keep under my body, and bring it into subjection.” 1 Corinthians 9:27"],
              [BookOpen, "It is built on grace", "You will have hard days. A slip is named, forgiven and mended, and never erases what you have built. “When I fall, I shall arise.” Micah 7:8"]] as const).map(([Icon, t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-card"><Icon className="ic" /><h3 className="s-h2" style={{ fontSize: 32 }}>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head eye="How it works" title={<>Every day, <em>four things.</em></>}
            lede="Your strength, your check-in, your wall, and a companion to walk it with you. None of it takes more than a few minutes." />
          <Tool num="01 — Your strength" title={<>Pray, read the Word, and fast.</>}
            body={<><p className="s-body">Today opens with your strength for the day. When you have prayed, tap Prayer and log it: how long, whether you prayed in the Spirit, and if you like, what you brought to Him, how it impacted you and what you heard from God.</p>
              <p className="s-body">The Word suggests a chapter for the gate you need most, and fasting lets you choose the kind of fast and plan your week. Prayer, the Word and fasting are God’s grace and power. Everything else stands on them.</p></>}
            points={[["The gate to guard.", "Each day names one gate, with a verse to say the moment the temptation comes."], ["Notes are optional.", "Log it in a tap, or write what God is doing."]]}
            mock={<Shot src={shotToday} alt="Today in Walk in Victory: prayer, the Word and fasting logged, the gate to guard, and Check in for today" />} note={SHOT_NOTE} />
          <Tool flip num="02 — The check-in" title={<>Five gates. One honest minute.</>}
            body={<><p className="s-body">Any time before you sleep, check in. For each of your five gates you answer held, slipped, or not tested. Then, if you want, say what came at you, how hard it was, how you held it or what failed, and how you will be stronger next time.</p>
              <p className="s-body">A slip opens the notes by itself, with the promise beside it: “If we confess our sins, he is faithful and just to forgive us our sins.” You can open the check-in again the same day and change it.</p></>}
            mock={<Shot src={shotCheckin} alt="The check-in: the mouth gate slipped, with what failed and how to be stronger next time" />} note={SHOT_NOTE} />
          <Tool num="03 — My Wall" title={<>Watch the walls rise.</>}
            body={<><p className="s-body">Every gate that held lays a brick. A slip cracks that gate, and three days held in a row mend it. A missed day takes nothing away, and no brick is ever removed from your wall.</p>
              <p className="s-body">Under the wall runs your foundation, brighter on every day you prayed, read or fasted. Open any gate to see its verse, its last fourteen days, your own notes on it, and strength for it: a chapter to read, a fast to plan, and a field manual on the very thing coming against you.</p></>}
            mock={<Shot src={shotWall} alt="My Wall: five columns of bricks, one for each gate, and the days kept" />} note={SHOT_NOTE} />
          <Tool flip num="04 — Michael" title={<>Nobody wins this alone.</>}
            body={<><p className="s-body">Michael is your companion on every page. Ask him anything, and he answers from the Word. When it bears on your question, he can see your check-ins and your notes, so his help fits what you are actually facing.</p>
              <p className="s-body">In What Michael knows you tell him who you are: your temptations, your triggers, your history, what you are believing God for. Add documents to his knowledge base too. The more plainly you tell him, the less general his help becomes.</p></>}
            mock={<Shot src={shotMichael} alt="Michael answering about the mouth gate with Psalm 141:3 and Proverbs 16:32" />} note={SHOT_NOTE} />
          <Tool num="And every week — Progress" title={<>See what strength does.</>}
            body={<><p className="s-body">Each week gets a recap: bricks laid, slips and days kept, how often you prayed, read and fasted, your strong points, your weak points, and next steps that start with your own “next time” notes. Below it is your week in your own words, day by day.</p>
              <p className="s-body">Strength works sets the days you prayed, read and fasted beside the days you didn’t, so you can see with your own eyes how your gates hold. Once a month, go over it all with Michael.</p></>}
            mock={<Shot src={shotProgress} alt="Progress: the week’s recap, and how the gates held on days with and without prayer" />} note={SHOT_NOTE} />
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="The five gates" title={<>Where the enemy<br /><em>looks for a way in.</em></>}
            lede="Every gate has its own verse, and its own record of how it is holding." />
          <ul className="s-list">{GATES.map(([g, w, v]) => <Reveal key={g} y={14}><li><strong>{g}</strong><p>{w} {v}</p></li></Reveal>)}</ul>
        </div>
      </section>

      <section className="s-band ink0">
        <div className="s-wrap">
          <div className="s-split mfold">
            <Reveal className="txt">
              <p className="s-eye">Private by design</p>
              <h2 className="s-h2">Between you<br /><em>and God.</em></h2>
              <p className="s-lede">This is the one place you write the truth into, so it is locked separately from the rest of MinistryOS.</p>
              <ul className="s-list" style={{ marginTop: 6 }}>
                <li><strong>Its own PIN</strong><p>Four digits, separate from your login. Signing in to MinistryOS does not open Walk in Victory.</p></li>
                <li><strong>It locks itself</strong><p>After the minutes you choose without using it (1, 5, 15 or 30), and whenever the app is closed or reloaded. Five wrong tries lock it for fifteen minutes.</p></li>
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
          <Head split eye="Your first week" title={<>You do not have to do<br /><em>everything at once.</em></>} lede="Walk it in order. Do these six things and you have begun." />
          <ol className="s-list">{FIRST.map(([t, d], i) => <Reveal key={t} y={14}><li><strong><span style={{ color: "var(--gold)", fontStyle: "italic", marginRight: 14 }}>{i + 1}</span>{t}</strong><p>{d}</p></li></Reveal>)}</ol>
        </div>
      </section>

      <Final eye="Today is a good day to start" title={<>Build the <em>walls.</em></>} lede="Gain the victory, sustain it in every area of life, and rule your spirit." />
    </Site>
  );
}
