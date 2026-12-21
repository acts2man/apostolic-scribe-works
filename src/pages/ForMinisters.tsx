import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Final, Head, HeroVideo, PageHero, Reveal, SIGN_UP, Site, Tool } from "@/components/site/kit";
import { BuilderMock, EngineMock, PulpitMock, VoiceMock } from "@/components/site/mockups";
import hero from "@/assets/img-minister-pulpit.jpg";

const STYLES: [string, string][] = [
  ["Revelatory", "One governing truth, developed deep."], ["Topical", "A few clear points."], ["Story-Driven", "A Bible story carries the message."],
  ["Teaching", "Walk the passage line by line."], ["Prophetic", "Direct, urgent declaration."], ["Evangelistic", "Build to the altar call."],
];

export default function ForMinisters() {
  return (
    <Site title="For ministers — MinistryOS" description="For those who preach and teach: study the passage to the root, shape the message through seven movements in your own voice, and take it to the pulpit.">
      <PageHero image={hero} eye="For ministers" title={<>You carry the message.<br /><em>This carries the load.</em></>}
        lede="The hours of preparation are not the calling. They are what the calling costs. MinistryOS takes the searching, the gathering and the organising off your desk, so the time you have goes to prayer, to the text, and to the people you are preaching to."
        aside={<HeroVideo src="/video/how-preach.mp4" poster="/video/how-preach-poster.jpg" captions="/video/how-preach.vtt" title="How Preach works"
          note={<><b>Watch: how Preach works</b> · 6 min · how it learns your voice, does the research, and builds a message from your burden</>} />}>
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><Link to="/pricing" className="s-btn ghost">See the plans</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="The week of a message" title={<>From what God gave you<br />to <em>Sunday morning.</em></>}
            lede="A simple, clear path. You can leave it at any step and come back; your work is saved as you go." />
          <div className="s-steps">
            {[["Start with what God gave you", "A burden, a scripture, a thought. Whatever He placed on your heart. Type it or speak it."],
              ["Go under the text", "Open the passage in the Study Engine. Read it in its setting, in its language, with its connected scriptures."],
              ["Build and refine", "Shape it through seven movements. Strengthen what is thin, cut what is not needed, and make every line yours."],
              ["Preach it", "Open it in Pulpit Mode and step into the pulpit prepared, with your eyes on the people."]].map(([t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-step"><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Tool num="Study" title={<>Depth that changes how you preach.</>}
            body={<><p className="s-body">Before a message can be built it has to be found, and it is found in the text. The Study Engine works a passage the way you were taught to: context first, then the language, then the scriptures that answer it.</p>
              <p className="s-body">Ask for it at Preaching depth and the study leans toward the pulpit. Ask at Teaching depth and it becomes a lesson. Then send it to your notes, or straight into a message.</p></>}
            points={[["The question behind the question.", "Not only what a verse says, but what it is doing where it stands."], ["Greek and Hebrew", "for every word, without leaving the passage."], ["Into the builder.", "A finished study can become the ground of a message."]]}
            mock={<EngineMock />} to="/how-it-works#engine" toLabel="More on the Study Engine" />
          <Tool flip num="Build" title={<>Structure that serves the message.</>}
            body={<><p className="s-body">The Message Builder does not hand you a sermon and wish you well. It works from what you brought. You name the burden and the scripture and choose how you mean to preach it. It lays out a working manuscript through seven movements, with an outline beside it.</p>
              <p className="s-body">From there it is an editor and an assistant. Rewrite a paragraph. Move the tension earlier. Ask the Message Assistant to deepen the revelation or find the cross-reference you half remember. Undo anything.</p></>}
            points={[["Seven movements,", "from the opening to the altar call."], ["A real editor.", "Headings, emphasis, scripture blocks, and versions of your work."], ["An assistant beside the draft.", "For the one section that is not there yet."]]}
            mock={<BuilderMock />} />
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="How you preach" title={<>Six ways to carry a message.<br /><em>The same seven movements.</em></>}
            lede="The frame holds. What changes from style to style is how each movement is built: a teaching message defines its terms in the Context, where an evangelistic one is already showing the lost condition. Choose a style for all your messages, or a different one for any single message." />
          <div className="s-cards">{STYLES.map(([t, d], i) => <Reveal key={t} delay={0.04 * i} className="s-card"><h3 className="s-h2" style={{ fontSize: 32 }}>{t}</h3><p>{d}</p></Reveal>)}</div>
        </div>
      </section>

      <section className="s-band" id="voice">
        <div className="s-wrap">
          <Tool num="Your voice" title={<>Refinement, not imitation.</>}
            body={<><p className="s-body">No tool should make you sound like someone else. In the Knowledge Base you upload messages you have already preached and choose the ones most truly yours. MinistryOS studies how you think through a text: how you open, how long you stay in one idea, how you move from the passage to the truth, and how you bring it to a decision.</p>
              <p className="s-body">What it learned is written out in a voice report you can read and correct. Then come your standing rules: the things it must always do for you, and the things it must never do.</p></>}
            points={[["Up to ten of your own messages", "shape how it helps you."], ["A voice report", "you can read, question and correct."], ["Standing rules,", "in your words, applied every time."]]}
            mock={<VoiceMock />} />
          <Tool flip num="The pulpit" title={<>Eyes on the people.</>}
            body={<><p className="s-body">Pulpit Mode puts the finished manuscript on your phone or tablet in large, calm type. It listens as you preach and moves with you. Leave the page for five minutes, as you will, and it waits where you left it.</p>
              <p className="s-body">Dark or sepia, your size of type, a mirrored view if you use a teleprompter. Nothing on the screen but the message.</p></>}
            points={[["Follows your voice.", "Or move by hand with a tap or a key."], ["A clean screen.", "The manuscript, and nothing else."]]}
            mock={<PulpitMock />} />
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <div className="s-split">
            <Reveal className="txt">
              <p className="s-eye">Where the line is</p>
              <h2 className="s-h2">It helps you build<br />with <em>what you received.</em></h2>
              <p className="s-lede">MinistryOS is not a replacement for prayer, for study, for revelation or for preaching. It will lay out a working draft; it cannot give you a message. What you bring to it is what comes back, in better order.</p>
              <div><Link to="/#engineering" className="s-link">How it is built, and what guards it <ArrowRight /></Link></div>
            </Reveal>
            <Reveal delay={0.1}><blockquote className="s-scripture">“Study to shew thyself approved unto God, a workman that needeth not to be ashamed, rightly dividing the word of truth.”<cite>2 Timothy 2 : 15</cite></blockquote></Reveal>
          </div>
        </div>
      </section>

      <Final title={<>Prepare with <em>more depth.</em></>} lede="Bring this week’s text. See how far under it you can get before Sunday." />
    </Site>
  );
}
