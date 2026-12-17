import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ChoosePlan } from "@/components/site/ChoosePlan";
import { Faq, Films, Final, HAS_FILMS, Head, HeroVideo, Pipeline, PlanCards, Rails, Reveal, RoadWithPictures, SIGN_UP, Site, Stats, type RoadPicture } from "@/components/site/kit";
import HeroStage from "@/components/site/hero3d/HeroStage";
import soldier from "@/assets/site/victory-soldier.jpg";
import openWord from "@/assets/site/open-word.jpg";
import finalPulpit from "@/assets/site/final-pulpit.jpg";
import tReader from "@/assets/site/tool-reader-bible.jpg";
import tLanguages from "@/assets/site/tool-languages.jpg";
import tEngine from "@/assets/site/tool-engine.jpg";
import tBuilder from "@/assets/site/door-minister.jpg";
import tKnowledge from "@/assets/site/tool-knowledge.jpg";
import tVictory from "@/assets/site/tool-victory.jpg";
import tl1455 from "@/assets/site/timeline-1455.jpg";
import tl1611 from "@/assets/site/timeline-1611.jpg";
import tl1737 from "@/assets/site/timeline-1737.jpg";
import tl1890 from "@/assets/site/timeline-1890.jpg";
import tl1908 from "@/assets/site/timeline-1908.jpg";
import tl1980s from "@/assets/site/timeline-1980s.jpg";
import tl2008 from "@/assets/site/timeline-2008.jpg";

/*
 * Pictures for the timeline, one per era in order (1455 … 2008, then Today). Leave a slot
 * undefined and that era shows its year on a plain panel. Prompts: image-prompts.md, section 2.
 * Today is the live Exploded Codex (owner's choice, 2026-12-15); timeline-today.jpg stays on disk.
 */
const ROAD_PICTURES: RoadPicture[] = [tl1455, tl1611, tl1737, tl1890, tl1908, tl1980s, tl2008,
  <HeroStage key="codex" concept="codex" className="in-frame" label="An open Bible coming apart into see-through layers, with threads of light between passages the cross-reference library links" />];

const PRINCIPLES: [string, string][] = [
  ["Scripture is the authority", "The Bible is the measure of everything MinistryOS produces. The tool answers to the text, never the other way round."],
  ["Truth must remain clear", "A study that leaves you more confused than the verse did has failed. Depth and plainness are not opposites."],
  ["Jesus Christ is central", "All scripture leads to Him. A tool for studying it should keep leading there too."],
  ["Revelation must lead to transformation", "Understanding is not the goal. A changed life is. What you learn should end up in how you live."],
];

/*
 * The home page carries the purpose (it absorbed the old Our purpose page in Dec 2026), the
 * method ("What was built instead") and the timeline. Keep each section tight. Each section here says the one thing that
 * matters and hands off to the page that covers it in full:
 *   the tools → /how-it-works (the old /features page, renamed), the walk → /victory-assistant. The plan cards stay
 *   here (the owner wants prices on the home page); the detail is on /pricing.
 * Keep it that way: when something needs more than a few lines, it belongs on its page.
 */

/* The old tools and the new one, for "What is MinistryOS" (owner's own account, 2026-12-15). */
const SHELF: [string, string][] = [
  ["The Bible", "The Word itself"],
  ["The dictionary", "What a word means"],
  ["The concordance", "Where else it is written"],
  ["The study Bible", "Notes in the margin"],
  ["The internet", "A search bar and a thousand opinions"],
  ["MinistryOS", "All of it, working together"],
];
const GAINS: [string, string][] = [
  ["A few questions, not a library.", "Where you once needed a shelf of books to cross-reference and research, you now ask a few clear questions."],
  ["Weeks become hours.", "Study that used to take weeks of digging now takes hours, and none of the depth is lost along the way."],
  ["The whole Word, as one.", "Understanding has never been clearer: every passage seen in the totality and the unity of scripture."],
];

const TOOLS: { img: string; title: string; line: string; to: string }[] = [
  { img: tReader, title: "The Bible Reader", line: "The King James Bible, with a reading assistant that stays on your verse.", to: "/how-it-works#reader" },
  { img: tLanguages, title: "Greek and Hebrew", line: "Every word tied to its original, looked up from Strong’s, never made up.", to: "/how-it-works#languages" },
  { img: tEngine, title: "The Study Engine", line: "One question in, a whole study out, at five depths.", to: "/how-it-works#engine" },
  { img: tBuilder, title: "The Message Builder", line: "From the burden on your heart to a manuscript and Pulpit Mode.", to: "/how-it-works#builder" },
  { img: tKnowledge, title: "The Knowledge Base", line: "Learns how you preach from messages you have already preached.", to: "/how-it-works#knowledge" },
  { img: tVictory, title: "The Victory Assistant", line: "A private, PIN-locked place to walk out what you study.", to: "/victory-assistant" },
];

const FAQ: [string, JSX.Element][] = [
  ["Does it write my sermon for me?", <>
    <p>It will lay out a full working manuscript, so it is worth being exact. You bring the burden, the scripture and the direction. The Message Builder researches the passage, gives your thought a structure and drafts it in the way you preach.</p>
    <p>That draft is working material. Every line is yours to rewrite, and it cannot pray, receive a word from God, or decide what He is saying to your church.</p></>],
  ["Do I have to be a minister to use it?", <p>No. Many people will only ever use the Bible Reader, the Study Engine and their notes, and that is a complete use of it. The preaching tools are there for those who need them.</p>],
  ["How is this different from asking a chatbot?", <p>A general chatbot follows a conversation anywhere. MinistryOS works a passage in a fixed order, keeps the King James text as the primary source, and checks every result against a doctrinal framework before you see it. <a href="#engineering">See how it is built</a>.</p>],
  ["What does it cost?", <p>Reading the Bible and keeping notes are free for good, without a card. Believer ($14.99 a month) adds the Study Engine; Minister ($34.99) adds the Message Builder and the Knowledge Base that learns your voice. Both paid plans start with a 7-day free trial (a card is needed to start it, and nothing is charged until it ends) and come with monthly credits, and Walk in Victory is a $5 add-on. You can change or cancel a plan from your account at any time. <Link to="/pricing">See the plans in full</Link>.</p>],
];

export default function Landing() {
  return (
    <Site title="MinistryOS — Study deeper. Preach clearer. Walk stronger." description="A Bible study platform for everyone: read the Word, open the Greek and Hebrew, follow every cross-reference, prepare what you teach, and walk it out. Engineered to stay inside scripture.">
      {/* ── opening ── */}
      <section className="s-hero">
        <div className="s-wrap">
          <div className="s-hero-split">
          <Reveal className="s-hero-copy">
            <p className="s-eye">A Bible. A study. A pulpit. A walk.</p>
            <h1 className="s-h1">Go deeper into the Word<br />than you ever <em>have.</em></h1>
            <p className="s-lede">One place to read the scripture, study it down to the Hebrew and the Greek, prepare what you will teach or preach, and live it out.</p>
            <div className="s-row"><Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><a href="#what-is" className="s-btn ghost">See what it is</a></div>
            <p className="s-hero-note">Free to begin. No card required.</p>
          </Reveal>
          <div className="s-hero-3d">
            <HeroStage concept="living" label="The Bible as 31,102 points of light, one for every verse, gathered into a turning sphere and linked by its strongest cross-references" />
          </div>
          </div>
          <Stats />
        </div>
      </section>

      {/* ── what is MinistryOS (owner's introduction, 2026-12-15) ── */}
      <section className="s-band s-intro" id="what-is">
        <div className="s-wrap">
          <div className="s-intro-grid">
            <Reveal className="s-intro-copy">
              <p className="s-eye">What is MinistryOS</p>
              <h2 className="s-h2">Every generation reached<br />for a tool <em>to open the Word.</em></h2>
              {/* The flagship film (2026-12-17), inside the copy column between the heading and the text (owner):
                  scripts/film (Remotion) → public/video/what-is-ministryos.* */}
              <div className="s-intro-film">
                <HeroVideo src="/video/what-is-ministryos.mp4" poster="/video/what-is-ministryos-poster.jpg" captions="/video/what-is-ministryos.vtt" title="What is MinistryOS" autoplay
                  note={<><b>What is MinistryOS</b> · an honest conversation about AI and the Word of God · 7 minutes</>} />
              </div>
              <p className="s-lede">For years, believers have studied the scripture with whatever tools they had: the Bible itself, a dictionary, a concordance, a study Bible, and in time the internet and a search bar. None of them were made to replace the Word or the hours spent in it. They were made to draw out revelation and understanding more completely, and more clearly.</p>
              <p className="s-body">MinistryOS is the next tool on that desk. The mind behind it is artificial intelligence, engineered for one purpose: the highest fidelity to sound scripture. Hundreds of hours of engineering went into keeping it there.</p>
            </Reveal>
            <Reveal className="s-intro-shelf" delay={0.1}>
              <ol>{SHELF.map(([t, d], i) => <li key={t} className={i === SHELF.length - 1 ? "now" : undefined}><b>{t}</b><span>{d}</span></li>)}</ol>
            </Reveal>
          </div>
          <div className="s-intro-gains">
            {GAINS.map(([t, d], i) => <Reveal key={t} delay={0.06 * i} className="s-intro-gain"><span className="n">0{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>)}
          </div>
          <Reveal className="s-intro-close">
            <p className="s-intro-not"><span>It is one tool of many.</span><span>It does not replace prayer.</span><span>It does not replace your walk with God.</span><span>It does not think for you.</span></p>
            <p className="s-body">It is built to do digitally what the other tools did by hand: quicker, clearer, and with greater depth. Great scrutiny went into every part of it.</p>
            <p className="s-intro-sign">With great pride, we present to you <em>MinistryOS.</em></p>
          </Reveal>
        </div>
      </section>

      {/* ── why it was built (was the Our purpose page) ── */}
      <section className="s-band ink0 s-why" id="purpose">
        <div className="s-wrap s-why-grid">
          <div className="s-why-copy">
            <Head eye="Why it was built" title={<>The hunger was never the problem.<br /><em>The hours were.</em></>}
              lede="Most people who love the Word want to go deeper in it. What stops them is rarely desire. It is time, and not knowing where to start: which book to open, which word matters, how one passage connects to another." />
            <div className="s-cards two">
              <Reveal className="s-card"><h3 className="s-h2" style={{ fontSize: 30 }}>For the believer</h3><p>A shelf of reference books, and the training to use them, used to stand between an ordinary reader and the depth of scripture. It no longer has to.</p></Reveal>
              <Reveal delay={0.08} className="s-card"><h3 className="s-h2" style={{ fontSize: 30 }}>For the minister</h3><p>Preparation competes with visiting, counselling, working a job and raising a family. The hours spent searching and organising are hours not spent in prayer or with people.</p></Reveal>
            </div>
          </div>
          <div className="s-why-3d">
            <HeroStage concept="lab" label="A study of John 1:1 lifting off the page in layers: the King James text, the Greek, the cross-references, notes and a message outline" />
          </div>
        </div>
      </section>

      {/* ── the tools, briefly ── */}
      <section className="s-band" id="tools">
        <div className="s-wrap">
          <Head split eye="What is inside" title={<>Six tools. <em>One desk.</em></>}
            lede="What you read becomes what you study, what you study becomes what you teach, and what you teach becomes what you live.">
            <Link to="/how-it-works" className="s-link">See every tool in full <ArrowRight /></Link>
          </Head>
          <div className="s-tiles">
            {TOOLS.map((t, i) => (
              <Reveal key={t.title} delay={0.05 * i}>
                <Link to={t.to} className="s-tile">
                  <span className="ph"><img src={t.img} alt="" loading="lazy" /></span>
                  <span className="tx"><h3>{t.title}</h3><p>{t.line}</p><span className="s-link">Learn more <ArrowRight /></span></span>
                </Link>
              </Reveal>
            ))}
          </div>
          <Reveal className="s-vband after-tiles">
            <img src={soldier} alt="A soldier kneeling in prayer at dawn, his sword planted before him" loading="lazy" />
            <div className="tx">
              <p className="s-eye">And for the part no one sees</p>
              <h3>A private place<br /><em>to walk it out.</em></h3>
              <p>Knowing the Word and living it are two different labours. The Victory Assistant is a separate, PIN-locked space for the second: prayer, the Word, and telling the truth about how it is going.</p>
              <Link to="/victory-assistant" className="s-link">The Victory Assistant <ArrowRight /></Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── what was built instead ── */}
      <section className="s-band ink0" id="engineering">
        <div className="s-wrap">
          <Head split eye="What was built instead" title={<>A fixed method, a primary text,<br /><em>and a check on everything.</em></>}
            lede="A general assistant follows a conversation anywhere. MinistryOS is engineered for one outcome: study that stays in line with the Word of God. That takes a sequence of separate steps, each with one job, and a gate at the end.">
          </Head>
          <Reveal><Pipeline /></Reveal>
          <Rails />
        </div>
      </section>

      {/* ── the long road ── */}
      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="Where it stands" title={<>One more tool in<br /><em>a very old line.</em></>}
            lede="None of these tools changed the Word. Each one put more of it within reach of an ordinary reader. Artificial intelligence is the newest of them, and the one that most needs rails." />
          <RoadWithPictures pictures={ROAD_PICTURES} />
        </div>
      </section>

      {/* ── what we will not move on ── */}
      <section className="s-band paper">
        <div className="s-wrap">
          <Head split eye="What we will not move on" title={<>Four principles.<br /><em>Not for negotiation.</em></>}
            lede="We do not aim to produce content. We aim to help people grow." />
          <ul className="s-list">{PRINCIPLES.map(([t, d]) => <Reveal key={t} y={14}><li><strong>{t}</strong><p>{d}</p></li></Reveal>)}</ul>
        </div>
      </section>

      {/* ── an honest account ── */}
      <section className="s-photo">
        <img src={openWord} alt="" aria-hidden="true" loading="lazy" />
        <div className="s-wrap">
          <Reveal className="in">
            <p className="s-eye">An honest account</p>
            <h2 className="s-h2">A tool for research.<br /><em>Never a substitute.</em></h2>
            <p className="s-lede">It searches, gathers and sets in order. It does not pray, it does not receive revelation, and it does not decide what God is saying. Every result is checked against a fixed doctrinal framework before it reaches you.</p>
            <p className="s-creed"><span>The tool assists.</span><span>You seek God.</span><span className="dim">You preach the Word.</span><span><em>God moves.</em></span></p>
            <div className="s-row"><a href="#engineering" className="s-link">How it is built, and the line it does not cross <ArrowRight /></a></div>
          </Reveal>
        </div>
      </section>

      {/* ── stories on film: only once there are real ones ── */}
      {HAS_FILMS && (
        <section className="s-band paper" id="stories">
          <div className="s-wrap">
            <Head center eye="In their own words" title={<>Hear it from the people <em>using it.</em></>} lede="Short films from ministers and believers who study and prepare with MinistryOS." />
            <Films />
          </div>
        </section>
      )}

      {/* ── plans ── */}
      <section className="s-band ink0" id="plans">
        <div className="s-wrap">
          <Head center eye="Plans" title={<>Start free. <em>Go as far as you need.</em></>}
            lede="Read the Word and keep your notes free for good. Believer and Minister each start with a 7-day free trial: study deeply, or prepare what you preach in your own voice." />
          <PlanCards action={(p, victory) => p.id === "free"
            ? <Link to={SIGN_UP} className="s-btn ghost wide">Start free <ArrowRight /></Link>
            : <ChoosePlan plan={p} victory={victory} className={`s-btn wide ${p.highlight ? "dark" : "lamp"}`} />} />
          <p className="s-plans-note">Change or cancel a plan from your account at any time. <Link to="/pricing">See the plans in full</Link></p>
        </div>
      </section>

      {/* ── questions ── */}
      <section className="s-band">
        <div className="s-wrap narrow">
          <Head eye="Asked honestly, answered plainly" title={<>Questions worth <em>asking first.</em></>} />
          <Faq items={FAQ} />
        </div>
      </section>

      <Final image={finalPulpit} title={<>Open the Word.<br /><em>Go deeper.</em></>} lede="Bring a verse you have read a hundred times. See what is in it." />
    </Site>
  );
}
