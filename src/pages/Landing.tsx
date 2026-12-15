import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Faq, Films, Final, HAS_FILMS, Head, Pipeline, PlanCards, Rails, Reveal, RoadWithPictures, SIGN_UP, Site, Stats } from "@/components/site/kit";
import ArcField from "@/components/site/ArcField";
import HeroStage, { HERO_CONCEPTS, type HeroConcept } from "@/components/site/hero3d/HeroStage";
import doorBeliever from "@/assets/site/tool-reader.jpg";
import doorTeacher from "@/assets/site/door-teacher.jpg";
import doorMinister from "@/assets/site/tool-builder.jpg";
import soldier from "@/assets/site/victory-soldier.jpg";
import openWord from "@/assets/site/open-word.jpg";
import finalPulpit from "@/assets/site/final-pulpit.jpg";
import tReader from "@/assets/site/tool-reader-bible.jpg";
import tLanguages from "@/assets/site/tool-languages.jpg";
import tEngine from "@/assets/site/tool-engine.jpg";
import tBuilder from "@/assets/site/door-minister.jpg";
import tKnowledge from "@/assets/site/tool-knowledge.jpg";
import tVictory from "@/assets/site/tool-victory.jpg";

/*
 * Pictures for the timeline, one per era in order (1455 … 2008, then Today). Leave a slot
 * undefined and that era shows its year on a plain panel. Prompts: image-prompts.md, section 2.
 */
const ROAD_PICTURES: (string | undefined)[] = [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined];

const PRINCIPLES: [string, string][] = [
  ["Scripture is the authority", "The Bible is the measure of everything Ministry OS produces. The tool answers to the text, never the other way round."],
  ["Truth must remain clear", "A study that leaves you more confused than the verse did has failed. Depth and plainness are not opposites."],
  ["Jesus Christ is central", "All scripture leads to Him. A tool for studying it should keep leading there too."],
  ["Revelation must lead to transformation", "Understanding is not the goal. A changed life is. What you learn should end up in how you live."],
];

/*
 * The home page carries the purpose (it absorbed the old Our purpose page in Dec 2026), the
 * method ("What was built instead") and the timeline. Keep each section tight. Each section here says the one thing that
 * matters and hands off to the page that covers it in full:
 *   the tools → /features, the full method → /how-it-works, the walk → /victory-assistant. The plan cards stay
 *   here (the owner wants prices on the home page); the detail is on /pricing.
 * Keep it that way: when something needs more than a few lines, it belongs on its page.
 */

const DOORS: { img: string; alt: string; who: string; title: string; body: string; to: string; link: string }[] = [
  { img: doorBeliever, alt: "A woman reading her Bible at the kitchen table in the morning",
    who: "If you want to go deeper", title: "Open it and read.",
    body: "A clean, quiet Bible. Tap any verse for the Greek or Hebrew, the cross-references and the setting of the passage.",
    to: "/for-believers", link: "For believers" },
  { img: doorTeacher, alt: "A small group studying the Bible around a table",
    who: "If you teach a class", title: "Study it to the root.",
    body: "Give the Study Engine a verse, a word or a theme. It works the question in order and hands you a study at the depth you need.",
    to: "/features#engine", link: "The Study Engine" },
  { img: doorMinister, alt: "A pastor writing his sermon by lamplight",
    who: "If you preach", title: "Prepare the message you were given.",
    body: "Bring the burden and the scripture. Shape it through seven movements, in the way you preach, and take it to the pulpit.",
    to: "/for-ministers", link: "For ministers" },
];

const TOOLS: { img: string; title: string; line: string; to: string }[] = [
  { img: tReader, title: "The Bible Reader", line: "The King James Bible, with a reading assistant that stays on your verse.", to: "/features#reader" },
  { img: tLanguages, title: "Greek and Hebrew", line: "Every word tied to its original, looked up from Strong’s, never made up.", to: "/features#languages" },
  { img: tEngine, title: "The Study Engine", line: "One question in, a whole study out, at five depths.", to: "/features#engine" },
  { img: tBuilder, title: "The Message Builder", line: "From the burden on your heart to a manuscript and Pulpit Mode.", to: "/features#builder" },
  { img: tKnowledge, title: "The Knowledge Base", line: "Learns how you preach from messages you have already preached.", to: "/features#knowledge" },
  { img: tVictory, title: "The Victory Assistant", line: "A private, PIN-locked place to walk out what you study.", to: "/victory-assistant" },
];

const FAQ: [string, JSX.Element][] = [
  ["Does it write my sermon for me?", <>
    <p>It will lay out a full working manuscript, so it is worth being exact. You bring the burden, the scripture and the direction. The Message Builder researches the passage, gives your thought a structure and drafts it in the way you preach.</p>
    <p>That draft is working material. Every line is yours to rewrite, and it cannot pray, receive a word from God, or decide what He is saying to your church.</p></>],
  ["Do I have to be a minister to use it?", <p>No. Many people will only ever use the Bible Reader, the Study Engine and their notes, and that is a complete use of it. The preaching tools are there for those who need them.</p>],
  ["How is this different from asking a chatbot?", <p>A general chatbot follows a conversation anywhere. Ministry OS works a passage in a fixed order, keeps the King James text as the primary source, and checks every result against a doctrinal framework before you see it. <Link to="/how-it-works">See how it is built</Link>.</p>],
  ["What does it cost?", <p>Reading the Bible and keeping notes are free for good, without a card. Believer ($14.99 a month) adds the Study Engine; Minister ($34.99) adds the Message Builder and the Knowledge Base that learns your voice. Both paid plans start with a 7-day free trial and come with monthly credits, and Walk in Victory is a $5 add-on. You can change or cancel a plan from your account at any time. <Link to="/pricing">See the plans in full</Link>.</p>],
];

const pickConcept = (): HeroConcept => {
  const q = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("hero");
  return HERO_CONCEPTS.some((c) => c.id === q) ? (q as HeroConcept) : "codex";
};

export default function Landing() {
  const [concept, setConcept] = useState<HeroConcept>(pickConcept);
  const choose = (c: HeroConcept) => {
    setConcept(c);
    const u = new URL(window.location.href); u.searchParams.set("hero", c); window.history.replaceState(null, "", u);
  };
  return (
    <Site title="Ministry OS — Study deeper. Preach clearer. Walk stronger." description="A Bible study platform for everyone: read the Word, open the Greek and Hebrew, follow every cross-reference, prepare what you teach, and walk it out. Engineered to stay inside scripture.">
      {/* ── opening ── */}
      <section className="s-hero">
        <div className="s-wrap">
          <div className="s-hero-split">
          <Reveal className="s-hero-copy">
            <p className="s-eye">A Bible. A study. A pulpit. A walk.</p>
            <h1 className="s-h1">Go deeper into the Word<br />than you ever <em>have.</em></h1>
            <p className="s-lede">One place to read the scripture, study it down to the Hebrew and the Greek, prepare what you will teach or preach, and live it out.</p>
            <div className="s-row"><Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><a href="#who" className="s-btn ghost">See what it is</a></div>
            <p className="s-hero-note">Free to begin. No card required.</p>
          </Reveal>
          <div className="s-hero-3d">
            <HeroStage concept={concept} />
            {/* PREVIEW ONLY (2026-12-15): lets the owner compare the three concepts. Remove once one is chosen. */}
            <div className="s-h3d-pick" role="tablist" aria-label="Hero concept (preview)">
              <span className="lbl">Preview</span>
              {HERO_CONCEPTS.map((c) => (
                <button key={c.id} role="tab" aria-selected={concept === c.id} className={concept === c.id ? "on" : ""} onClick={() => choose(c.id)}>
                  <i>{c.n}</i>{c.name}
                </button>
              ))}
            </div>
            <p className="s-h3d-cap">{HERO_CONCEPTS.find((c) => c.id === concept)!.caption}</p>
          </div>
          </div>
          <ArcField />
          <div className="s-arcs-cap">
            <span><b>Every arc is a real connection.</b> The 1,000 strongest chapter-to-chapter links among the 589,029 cross-references in the Ministry OS library. Move across it to follow a book.</span>
            <span className="s-arcs-key">
              <span><i style={{ background: "#c9aa71" }} />Within the Old Testament</span>
              <span><i style={{ background: "#f0e2bc" }} />Old to New</span>
              <span><i style={{ background: "#96afd6" }} />Within the New Testament</span>
            </span>
          </div>
          <Stats />
        </div>
      </section>

      {/* ── who it is for ── */}
      <section className="s-band" id="who">
        <div className="s-wrap">
          <Head split eye="Who it is for" title={<>One place for the Word.<br /><em>Whoever you are.</em></>}
            lede="A concordance, a commentary, a notebook and a search bar, on one desk and working together. How far you go with it is up to you." />
          <div className="s-pdoors">
            {DOORS.map((d, i) => (
              <Reveal key={d.title} delay={0.08 * i}>
                <Link to={d.to} className="s-pdoor">
                  <span className="ph"><img src={d.img} alt={d.alt} loading="lazy" /></span>
                  <span className="tx"><span className="who">{d.who}</span><h3>{d.title}</h3><p>{d.body}</p><span className="s-link">{d.link} <ArrowRight /></span></span>
                </Link>
              </Reveal>
            ))}
          </div>
          <Reveal className="s-vband">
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

      {/* ── why it was built (was the Our purpose page) ── */}
      <section className="s-band paper" id="purpose">
        <div className="s-wrap">
          <Head split eye="Why it was built" title={<>The hunger was never the problem.<br /><em>The hours were.</em></>}
            lede="Most people who love the Word want to go deeper in it. What stops them is rarely desire. It is time, and not knowing where to start: which book to open, which word matters, how one passage connects to another." />
          <div className="s-cards two">
            <Reveal className="s-card"><h3 className="s-h2" style={{ fontSize: 34 }}>For the believer</h3><p>A shelf of reference books, and the training to use them, used to stand between an ordinary reader and the depth of scripture. It no longer has to.</p></Reveal>
            <Reveal delay={0.08} className="s-card"><h3 className="s-h2" style={{ fontSize: 34 }}>For the minister</h3><p>Preparation competes with visiting, counselling, working a job and raising a family. The hours spent searching and organising are hours not spent in prayer or with people.</p></Reveal>
          </div>
        </div>
      </section>

      {/* ── the tools, briefly ── */}
      <section className="s-band" id="tools">
        <div className="s-wrap">
          <Head split eye="What is inside" title={<>Six tools. <em>One desk.</em></>}
            lede="What you read becomes what you study, what you study becomes what you teach, and what you teach becomes what you live.">
            <Link to="/features" className="s-link">See every tool in full <ArrowRight /></Link>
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
        </div>
      </section>

      {/* ── what was built instead (also on How it works) ── */}
      <section className="s-band ink0" id="engineering">
        <div className="s-wrap">
          <Head split eye="What was built instead" title={<>A fixed method, a primary text,<br /><em>and a check on everything.</em></>}
            lede="A general assistant follows a conversation anywhere. Ministry OS is engineered for one outcome: study that stays in line with the Word of God. That takes a sequence of separate steps, each with one job, and a gate at the end.">
            <Link to="/how-it-works" className="s-link">Every step, in detail <ArrowRight /></Link>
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
            <div className="s-row"><Link to="/how-it-works" className="s-link">How it is built, and the line it does not cross <ArrowRight /></Link></div>
          </Reveal>
        </div>
      </section>

      {/* ── stories on film: only once there are real ones ── */}
      {HAS_FILMS && (
        <section className="s-band paper" id="stories">
          <div className="s-wrap">
            <Head center eye="In their own words" title={<>Hear it from the people <em>using it.</em></>} lede="Short films from ministers and believers who study and prepare with Ministry OS." />
            <Films />
          </div>
        </section>
      )}

      {/* ── plans ── */}
      <section className="s-band ink0" id="plans">
        <div className="s-wrap">
          <Head center eye="Plans" title={<>Start free. <em>Go as far as you need.</em></>}
            lede="Read the Word and keep your notes free for good. Believer and Minister each start with a 7-day free trial: study deeply, or prepare what you preach in your own voice." />
          <PlanCards action={(p) => p.id === "free"
            ? <Link to={SIGN_UP} className="s-btn ghost wide">Start free <ArrowRight /></Link>
            : <Link to="/pricing" className={`s-btn wide ${p.highlight ? "dark" : "lamp"}`}>Choose {p.name} <ArrowRight /></Link>} />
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
