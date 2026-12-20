import { Link } from "react-router-dom";
import { ArrowRight, BookMarked, Lightbulb, Link2, NotebookPen, PenLine, Quote } from "lucide-react";
import { ChoosePlan } from "@/components/site/ChoosePlan";
import { Final, Head, HeroVideo, PageHero, PlanCards, Reveal, SIGN_UP, Site, Stats, Tool } from "@/components/site/kit";
import { LexiconMock } from "@/components/site/mockups";
import heroImg from "@/assets/site/tool-engine.jpg";

const ALSO: [typeof NotebookPen, string, string][] = [
  [NotebookPen, "Notes and workspace", "A proper notebook beside your Bible. Write freely, keep a note on a verse, and send a study straight into your notes with one touch."],
  [Link2, "Verse Reference", "Type any reference and open it flat on the desk: the original words, the cross-references, topical chains, a word chain and the translations side by side."],
  [PenLine, "Notes to message", "A page of notes can become the start of a message. Send it to the Message Builder and it arrives with your scripture and your direction."],
  [Lightbulb, "Topics and ideas", "Starting points for the week you have nothing yet: a theme, its key scriptures and a few honest angles to pray over."],
  [Quote, "Illustrations", "Short illustrations to help a truth land, ready to drop into the message you are working on."],
  [BookMarked, "Resource library", "Studies, handbooks and handouts for the pulpit, the classroom and the kitchen table."],
];

export default function FeaturesPage() {
  return (
    <Site title="How it works — MinistryOS" description="Every tool in MinistryOS, explained: the Bible Reader and reading assistant, Greek and Hebrew, the Study Engine, the Message Builder, the Knowledge Base and the Victory Assistant.">
      <PageHero image={heroImg} eye="How it works" title={<>Every tool, <em>and what it is for.</em></>}
        lede="MinistryOS is six tools on one desk. Each stands on its own. Used together, what you read becomes what you study, what you study becomes what you teach, and what you teach becomes what you live.">
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><a href="#plans" className="s-btn ghost">See the plans</a>
      </PageHero>
      <section className="s-band ink0 tight" style={{ paddingTop: 0 }}><div className="s-wrap"><Stats /></div></section>

      <section className="s-band">
        <div className="s-wrap">
          <Head eye="Study" title={<>Read it. Then go <em>under it.</em></>}
            lede="Three tools for the text itself. Start with whichever one matches the question you have today." />
          <Tool num="01 — The Bible Reader" id="reader" title={<>The Bible, with a teacher at your elbow.</>}
            body={<><p className="s-body">The Reader is a quiet page of scripture first. Choose a book and a chapter and read. The King James Version is the text; other public-domain translations can be opened beside it when you want to compare a rendering.</p>
              <p className="s-body">Tap a verse and five doors open: cross-references, the Greek or Hebrew, commentary, the context of the passage, and a set of insights on what the verse is doing. You never leave the page you are reading.</p>
              <p className="s-body">The reading assistant sits beside the text. It knows which verse you are on. Ask it what a word means, why Paul says “therefore”, or where the Old Testament says the same thing, and it answers from the passage rather than from the air.</p></>}
            points={[["Read without clutter.", "Your size of type, your typeface, and light, dark or sepia pages."], ["Five doors on every verse.", "Cross-references, Greek and Hebrew, commentary, context, insights."], ["A reading assistant.", "Ask your question where it came to you."], ["Mark what matters.", "Highlight a verse, keep a note on it, share it, or send it to the Study Engine."]]}
            mock={<HeroVideo src="/video/bible-deep.mp4" poster="/video/bible-deep-poster.jpg" captions="/video/bible-deep.vtt" title="The Bible Reader"
              note={<><b>Watch: the Bible Reader</b> · 3 min · the Word, the original words, and every reference, with example content</>} />} note={false} />
          <Tool flip num="02 — Greek and Hebrew" id="languages" title={<>What the word was before it was English.</>}
            body={<><p className="s-body">You do not need a seminary to ask what a word meant when it was written. Every word of the King James text in the library carries the number of the Hebrew or Greek word behind it. Tap the word and the lexicon opens: the original, how to say it, its meaning and the other ways it is translated.</p>
              <p className="s-body">Because this is a lookup, the answer does not shift. The entry you read tonight is the entry you will read next year, and the one your class will read when they look for themselves.</p>
              <p className="s-body">From any word you can follow it outward: every cross-reference tied to the verse, and chains of scripture on the same subject.</p></>}
            points={[["31,102 verses,", "word by word, tied to the original."], ["14,197 lexicon entries,", "Hebrew and Greek, by Strong’s number."], ["589,029 cross-references,", "so scripture can interpret scripture."]]}
            mock={<LexiconMock />} />
          <Tool num="03 — The Study Engine" id="engine" title={<>A whole study, from one honest question.</>}
            body={<><p className="s-body">The Study Engine is the deep end. You tell it what you are studying and how you want to study it, and it works the question the way a careful teacher would: the passage first, then its setting, then the language, then how the context governs what the words can mean, then the scriptures connected to it.</p>
              <p className="s-body">You choose the depth. Simple gives you a plain explanation you could share with a new believer. Deep gives you the whole excavation. Teaching lays it out as a lesson. Preaching points it toward a pulpit. Devotional brings it to your own heart.</p>
              <p className="s-body">The study comes back in parts you can open one at a time: commentary, Greek and Hebrew, cross-references, a doctrinal view and topical chains. Then you can keep asking. Follow-up questions stay on the study you were given.</p></>}
            points={[["Seven ways in.", "A verse, a word, a passage, its context, a chain of scripture, a theme, a person."], ["Five depths.", "Simple, Deep, Teaching, Preaching, Devotional."], ["Checked before you see it.", "Every study passes a doctrinal check on the way out."], ["Yours to keep.", "Save any study to your notes, or carry it into a message."]]}
            mock={<HeroVideo src="/video/study-deep.mp4" poster="/video/study-deep-poster.jpg" captions="/video/study-deep.vtt" title="The Study Engine"
              note={<><b>Watch: the Study Engine</b> · 4 min · ten ways into the text, for every believer, with example content</>} />} note={false} to="/#engineering" toLabel="How the Study Engine is built" />
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Head eye="Preach and teach" title={<>From what you were given<br />to <em>what you will say.</em></>}
            lede="For anyone who stands in front of people with the Word: a pastor, an evangelist, a Sunday school teacher, a youth leader, a small-group host." />
          <Tool num="04 — The Message Builder" id="builder" title={<>Seven movements, in the way you preach.</>}
            body={<><p className="s-body">You begin with the burden. Type it, or speak it. Add the scripture. Choose how you intend to preach it: one governing truth developed deep, a few clear points, a Bible story that carries the message, a line-by-line teaching, a prophetic declaration, or a message that builds to the altar.</p>
              <p className="s-body">The builder then works with you through seven movements: Opening, Context, Tension, Revelation, Application, Prophetic Build and Altar Call. It lays out a working manuscript and an outline. A Message Assistant sits beside the draft to deepen a section, tighten one, find a cross-reference or answer a question about the text.</p>
              <p className="s-body">Nothing in that draft is finished until you say so. Every line can be rewritten, every section moved, removed or restored.</p></>}
            points={[["Start how you think.", "Write it, speak it, or bring it in from your notes."], ["Six styles.", "Revelatory, Topical, Story-Driven, Teaching, Prophetic, Evangelistic."], ["A full editor.", "Headings, emphasis, scripture blocks, undo, and versions of your work."], ["Guarded.", "Each message is checked for doctrinal soundness before it is shown."]]}
            mock={<HeroVideo src="/video/mbuilder-deep.mp4" poster="/video/mbuilder-deep-poster.jpg" captions="/video/mbuilder-deep.vtt" title="The Message Builder"
              note={<><b>Watch: the Message Builder</b> · 2 min · from the burden to the altar call, with example content</>} />} note={false} to="/for-ministers" toLabel="The whole path for ministers" />
          <Tool flip num="05 — The Knowledge Base" id="knowledge" title={<>Taught by your own messages.</>}
            body={<><p className="s-body">Help that sounds like someone else is no help. The Knowledge Base is where MinistryOS learns you. Upload messages you have preached: a Word document, a PDF, a text file, or pasted text. Then choose the ten that are most truly yours; those ten are what the Message Builder writes from.</p>
              <p className="s-body">It studies more than your phrases. It looks at how you enter a text, how long you stay inside one idea, whether you diagnose before you encourage, and how you bring people to a decision. You can read what it concluded, in a voice report, and have it read your messages again whenever you change your ten.</p>
              <p className="s-body">Standing rules are your last word. Write them in plain language and they are applied to every message it helps you with.</p></>}
            points={[["Your messages.", "Up to ten of your own shape how it helps you."], ["A voice report.", "What it has learned, set out where you can read it."], ["Standing rules.", "Always do this. Never do that. In your words."]]}
            mock={<HeroVideo src="/video/kb-deep.mp4" poster="/video/kb-deep-poster.jpg" captions="/video/kb-deep.vtt" title="The Knowledge Base"
              note={<><b>Watch: the Knowledge Base</b> · 2 min · your ten messages, your phrases and your standing rules, with example content</>} />} note={false} />
          <Tool num="Pulpit Mode" id="pulpit" title={<>And then it goes with you.</>}
            body={<><p className="s-body">When the message is ready, open it in Pulpit Mode on a phone or a tablet. The type is large and calm. As you preach, it listens and moves down the page with you, so you are never hunting for your place.</p>
              <p className="s-body">If you leave the manuscript, as every preacher does, it waits. When you come back it finds you.</p></>}
            points={[["Follows your voice.", "Or move it by hand with a tap or a key."], ["Made for the pulpit.", "Dark and sepia settings, your size of type, a mirrored view for a teleprompter."]]}
            mock={<HeroVideo src="/video/pulpit-deep.mp4" poster="/video/pulpit-deep-poster.jpg" captions="/video/pulpit-deep.vtt" title="Pulpit Mode"
              note={<><b>Watch: Pulpit Mode</b> · 2 min · the page follows your voice, with example content</>} />} note={false} />
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head eye="Walk" title={<>The part of study that <em>nobody grades.</em></>}
            lede="What you learn has to become how you live. One tool is given entirely to that." />
          <Tool num="06 — The Victory Assistant" id="victory" title={<>A private place for the daily fight.</>}
            body={<><p className="s-body">The Victory Assistant (Walk in Victory, inside the app) has one goal: to escape the corruption that is in the world through lust, and rule over yourself (2 Peter 1:4). Prayer, the Word and fasting give you the power. Your gates are where you use it.</p>
              <p className="s-body">Each day you log your strength: how long you prayed and what you heard from God, what you read, and whether you fasted, with notes if you want them. Then, any time before you sleep, a one-minute check-in. For each of five gates, your eyes, your ears, your mouth, your mind and the company you keep, you answer held, slipped or not tested, and can write what came and how you will be stronger next time.</p>
              <p className="s-body">A held gate lays a brick on your wall. A slip cracks that gate, and three days held mend it. A missed day takes nothing away, and no brick is ever removed. Michael, your companion, sees your check-ins and notes and what you have told him about yourself, and answers from the Word.</p></>}
            points={[["Today.", "Prayer, the Word and fasting, the gate to guard today, and the check-in."], ["My Wall.", "Your five gates, brick by brick, and a page for each: its verse, its last fourteen days and your notes."], ["Progress.", "A weekly recap of strong points, weak points and next steps, and how your gates hold on days you pray, read and fast."], ["What Michael knows.", "What you have told Michael about yourself, so his help is not general."], ["Its own PIN.", "Separate from your login. It locks when you leave."]]}
            mock={<HeroVideo src="/video/walk-in-victory.mp4" poster="/video/walk-in-victory-poster.jpg" captions="/video/walk-in-victory.vtt" title="Walk in Victory"
              note={<><b>Watch: Walk in Victory</b> · 9 min · the goal, prayer, the Word and fasting, the check-in, the wall, Michael and your progress, with example content</>} />} note={false} to="/victory-assistant" toLabel="More on the Victory Assistant" />
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <Head eye="Also on the desk" title={<>The smaller things <em>that save the hour.</em></>} />
          <div className="s-cards">{ALSO.map(([Icon, t, d], i) => <Reveal key={t} delay={0.05 * i} className="s-card"><Icon className="ic" /><h3>{t}</h3><p>{d}</p></Reveal>)}</div>
        </div>
      </section>

      {/* ── plans (owner, 2026-12-15: the prices sit at the foot of this page too) ── */}
      <section className="s-band ink0" id="plans">
        <div className="s-wrap">
          <Head center eye="Plans" title={<>Start free. <em>Go as far as you need.</em></>}
            lede="Read the Word and keep your notes free for good. Believer and Minister each start with a 7-day free trial: study deeply, or prepare what you preach in your own voice." />
          <PlanCards action={(p, victory, billing) => p.id === "free"
            ? <Link to={SIGN_UP} className="s-btn ghost wide">Start free <ArrowRight /></Link>
            : <ChoosePlan plan={p} victory={victory} billing={billing} className={`s-btn wide ${p.highlight ? "dark" : "lamp"}`} />} />
          <p className="s-plans-note">Change or cancel a plan from your account at any time. <Link to="/pricing">See the plans in full</Link></p>
        </div>
      </section>

      <Final title={<>See it with your <em>own Bible open.</em></>} lede="Reading about a study tool tells you very little. Bring one passage and try it." />
    </Site>
  );
}
