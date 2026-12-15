import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { DoesNever, Final, Head, PageHero, Pipeline, Rails, Reveal, SIGN_UP, Site, Stats } from "@/components/site/kit";
import heroImg from "@/assets/site/tool-languages.jpg";

const PASSES: [string, string][] = [
  ["The passage is settled first", "Whatever you typed, a verse, a word, a theme, is tied to the scripture it belongs to before anything else happens."],
  ["Scripture and context", "The passage is read in its place: who is speaking, to whom, and what comes before and after."],
  ["The language", "The key words are opened in the Hebrew or the Greek, with what they carry and how they are used."],
  ["Context governs meaning", "A separate pass asks whether each word study is being held inside what the passage actually says. A word is not allowed to outrun its sentence."],
  ["What the passage reveals", "Only now does the study move to what the text is showing and what it asks of the reader."],
  ["Extra care where it is needed", "Passages that touch the nature of God and other weighty matters are handled with a stricter level of scrutiny."],
  ["The doctrinal check", "The whole study is scanned against a fixed doctrinal framework. Anything that fails is rewritten and scanned again before it can go on."],
  ["The study is laid out", "Commentary, Greek and Hebrew, cross-references, a doctrinal view and topical chains, each in its own part."],
  ["A final evaluation", "The finished study is graded once more before it is shown to you, and what was corrected is remembered."],
];
const MESSAGE: [string, string][] = [
  ["It starts from what you brought", "The burden in your own words, the scripture, and the way you intend to preach it. Nothing is laid out until you have given it a direction."],
  ["It reads your own messages", "When you have taught it your voice, the messages you chose in your Knowledge Base are what it works from: your rhythm, your structure, the way you handle a text."],
  ["Your standing rules are applied", "The rules you wrote and the corrections you have made before are put in front of it, so the same mistake is not made twice."],
  ["The doctrinal framework is set", "The same framework that guards the Study Engine is in place before a single section is laid out."],
  ["The seven movements", "Opening, Context, Tension, Revelation, Application, Prophetic Build, Altar Call, shaped to the style you chose."],
  ["A second set of eyes", "The draft is then read by a separate checker whose only task is doctrine. It changes what doctrine requires and nothing else. It does not polish your wording."],
];

export default function HowItWorksPage() {
  return (
    <Site title="How it works — Ministry OS" description="How Ministry OS is engineered: a fixed method of study, scripture as the primary text, and a doctrinal check on everything before it reaches you.">
      <PageHero image={heroImg} eye="How it works" title={<>Engineered to stay<br /><em>inside the Word.</em></>}
        lede="Anyone can connect a chat window to an artificial intelligence and call it a Bible tool. This page explains what was built instead, in plain language, so you can decide for yourself whether to trust it.">
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><Link to="/features" className="s-btn ghost">See every tool</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="The problem" title={<>A machine let loose is the <em>wrong tool</em> for scripture.</>}
            lede="A general assistant is built to be agreeable and to keep talking. Ask it about a verse and it will give you an answer that sounds right, in whatever direction the conversation was already leaning. It has no fixed method, no primary text, and nothing checking its work." />
          <div className="s-cards">
            {[["It drifts.", "It follows the conversation. Lean on it a little and it will tell you what you seemed to want."],
              ["It blends.", "It has absorbed every tradition and every opinion, and it will mix them without telling you which is which."],
              ["It sounds certain.", "A wrong answer is delivered in the same confident voice as a right one."]].map(([t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-card"><h3 className="s-h2" style={{ fontSize: 34 }}>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band ink0">
        <div className="s-wrap">
          <Head split eye="What was built instead" title={<>A fixed method, a primary text,<br /><em>and a check on everything.</em></>}
            lede="Ministry OS is engineered for one outcome: study that stays in line with the Word of God. That takes more than a careful prompt. It takes a sequence of separate steps, each with one job, and a gate at the end." />
          <Reveal><Pipeline /></Reveal>
          <Rails />
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head split eye="Inside the Study Engine" title={<>What happens after<br />you press <em>Study.</em></>}
            lede="A single question passes through these stages, in this order, every time. No stage is allowed to do another stage’s work." />
          <ol className="s-list">{PASSES.map(([t, d], i) => <Reveal key={t} y={14}><li><strong><span style={{ color: "var(--gold)", fontStyle: "italic", marginRight: 14 }}>{i + 1}</span>{t}</strong><p>{d}</p></li></Reveal>)}</ol>
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="Inside the Message Builder" title={<>The order it is <em>held to.</em></>}
            lede="The Message Builder will lay out a full working manuscript, so it matters what it is given and what it is held to. This is what stands behind every draft. The draft is where your work begins, not where it ends." />
          <ol className="s-list">{MESSAGE.map(([t, d], i) => <Reveal key={t} y={14}><li><strong><span style={{ color: "var(--lamp)", fontStyle: "italic", marginRight: 14 }}>{i + 1}</span>{t}</strong><p>{d}</p></li></Reveal>)}</ol>
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="The reference library" title={<>Some things should be <em>looked up,</em> not written.</>}
            lede="The Hebrew and Greek under each word, the lexicon entry for it and the cross-references from a verse are facts. In the Bible Reader and Verse Reference they are drawn from the library itself, the same way every time." />
        </div>
        <div className="s-wrap"><div style={{ background: "var(--ink-1)", color: "var(--on)", borderRadius: 26, padding: "0 clamp(20px, 3vw, 40px)" }}><Stats /></div></div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head center eye="The line it does not cross" title={<>A tool for research.<br /><em>Never a substitute.</em></>}
            lede="All of this engineering serves one boundary. The tool does the searching and the setting in order. The prayer, the burden and the revelation are not its work, and it was not built to imitate them." />
          <DoesNever />
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <div className="s-split">
            <Reveal className="txt">
              <p className="s-eye">Said plainly</p>
              <h2 className="s-h2">It can still be wrong.<br /><em>Search it out.</em></h2>
              <p className="s-lede">No commentary is beyond question, and neither is this. The guardrails make error less likely. They do not make you less responsible. Read what it gives you with your Bible open, follow the references, and keep only what the scripture bears out.</p>
            </Reveal>
            <Reveal delay={0.1}><blockquote className="s-scripture">“These were more noble than those in Thessalonica, in that they received the word with all readiness of mind, and searched the scriptures daily, whether those things were so.”<cite>Acts 17 : 11</cite></blockquote></Reveal>
          </div>
        </div>
      </section>

      <Final title={<>Test it against <em>the text.</em></>} lede="Bring a passage you know well. See whether it holds." />
    </Site>
  );
}
