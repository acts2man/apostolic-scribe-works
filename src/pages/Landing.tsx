import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { DoesNever, Faq, Films, Final, HAS_FILMS, Head, Pipeline, PlanCards, Rails, Reveal, Road, SIGN_UP, Site, Stats, Tool } from "@/components/site/kit";
import ArcField from "@/components/site/ArcField";
import { BuilderMock, EngineMock, LexiconMock, PulpitMock, ReaderMock, VictoryMock, VoiceMock } from "@/components/site/mockups";

const DOORS: { who: string; title: string; body: string; pts: string[]; to: string; link: string }[] = [
  { who: "If you want a Bible you can go deeper in", title: "Open it and read.",
    body: "A clean, quiet Bible. When a verse stops you, tap it. The Greek or Hebrew, the cross-references and the setting of the passage are one touch away, and a reading assistant is there to answer the question you would have asked a teacher.",
    pts: ["The King James Bible, with other translations beside it", "Tap any word for its original-language meaning", "Highlights and notes that stay with the verse"], to: "/for-believers", link: "For believers" },
  { who: "If you teach a class or lead a study", title: "Study it to the root.",
    body: "Give the Study Engine a verse, a word, a passage, a theme or a person in scripture. It works the question through in a fixed order and hands you a study at the depth you asked for, from a plain explanation to a full teaching outline.",
    pts: ["Seven ways into a passage", "Five depths, from simple to preaching", "Everything saved to your notes"], to: "/features", link: "See the Study Engine" },
  { who: "If you preach", title: "Prepare the message you were given.",
    body: "Bring the burden and the scripture. The Message Builder helps you research it, shape it through seven movements and lay out a working manuscript in the way you preach. Then it goes with you to the pulpit.",
    pts: ["Six preaching styles, one clear structure", "Learns your voice from your own messages", "Pulpit Mode follows you as you speak"], to: "/for-ministers", link: "For ministers" },
];

const FAQ: [string, JSX.Element][] = [
  ["Does it write my sermon for me?", <>
    <p>It will lay out a full working manuscript, so it is worth being exact about what that is. You bring the burden, the scripture and the direction. The Message Builder researches the passage, gives your thought a structure and drafts it, section by section, in the way you preach.</p>
    <p>That draft is working material. Every line is yours to rewrite, cut or replace, and a message only becomes yours when you have prayed over it and made it so. The tool cannot pray, cannot receive a word from God, and does not decide what He is saying to your church.</p></>],
  ["Do I have to be a minister to use it?", <p>No. Many people will only ever use the Bible Reader, the Study Engine and their notes, and that is a complete use of it. The preaching tools are there for those who need them and out of the way for those who do not.</p>],
  ["Which Bible does it use?", <p>The King James Version is the primary text, and it is the one every study and message quotes. Other public-domain translations are available in the Reader to read alongside it.</p>],
  ["Where do the Greek and Hebrew come from?", <p>From the reference library inside Ministry OS: the King James text with every word tagged to its original, and a Hebrew and Greek lexicon numbered the way Strong’s Concordance numbers them. When you tap a word in the Reader, that entry is looked up. It is not written fresh each time, so it does not change.</p>],
  ["How is this different from asking a chatbot?", <>
    <p>A general chatbot answers from whatever it has absorbed, in whatever direction the conversation drifts. Ministry OS is engineered for one job. The Study Engine works a passage in a fixed order, scripture stays the primary text, and every result is checked against a doctrinal framework before you see it.</p>
    <p>It is a study instrument with rails on it, and the rails are the point.</p></>],
  ["Is the Victory Assistant private?", <p>Yes. It sits behind a four-digit PIN of its own, separate from your login, and it locks again when you leave it. What you write there is tied to your account and is not shown to anyone else.</p>],
  ["What does it cost?", <p>Reading the Bible and keeping notes are free for good, without a card, and every new account can try everything for seven days. Believer ($14.99 a month) adds the Study Engine; Minister ($34.99) adds the Message Builder and the Knowledge Base that learns your voice. Each plan comes with monthly credits, and Walk in Victory is a $5 add-on. You can change or cancel a plan from your account at any time.</p>],
];

export default function Landing() {
  return (
    <Site title="Ministry OS — Study deeper. Preach clearer. Walk stronger." description="A Bible study platform for everyone: read the Word, open the Greek and Hebrew, follow every cross-reference, prepare what you teach, and walk it out. Engineered to stay inside scripture.">
      {/* ── opening ── */}
      <section className="s-hero">
        <div className="s-wrap">
          <Reveal className="s-hero-copy">
            <p className="s-eye">A Bible. A study. A pulpit. A walk.</p>
            <h1 className="s-h1">Go deeper into the Word<br />than you ever <em>have.</em></h1>
            <p className="s-lede">Ministry OS is one place to read the scripture, study it down to the Hebrew and the Greek, prepare what you will teach or preach, and live it out. It is for the believer with a Bible and a question, for the teacher with a class, and for the minister with a message.</p>
            <div className="s-row"><Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><a href="#what-it-is" className="s-btn ghost">See what it is</a></div>
            <p className="s-hero-note">Free to begin. No card required.</p>
          </Reveal>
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

      {/* ── what it is, and who it is for ── */}
      <section className="s-band" id="what-it-is">
        <div className="s-wrap">
          <Head split eye="What it is" title={<>One place for the Word.<br /><em>Whoever you are.</em></>}
            lede="Most of us study with a Bible in one hand and four other things open: a concordance, a commentary, a notebook, a search bar. Ministry OS puts them on one desk and makes them work together. How far you go with it is up to you." />
          <div className="s-doors">
            {DOORS.map((d, i) => (
              <Reveal key={d.title} delay={0.08 * i} className="s-door">
                <p className="who">{d.who}</p><h3>{d.title}</h3><p>{d.body}</p>
                <ul>{d.pts.map((p) => <li key={p}><Check />{p}</li>)}</ul>
                <Link to={d.to} className="s-link">{d.link} <ArrowRight /></Link>
              </Reveal>
            ))}
            <Reveal className="s-door dark">
              <div><p className="who">And for the part no one sees</p><h3 className="s-h3" style={{ fontSize: 26 }}>A private place to walk it out.</h3>
                <p>Knowing the Word and living it are two different labours. The Victory Assistant is a separate, PIN-locked space for the second one: prayer, the Word, and telling the truth about how it is going.</p>
                <Link to="/victory-assistant" className="s-link">The Victory Assistant <ArrowRight /></Link></div>
              <ul>{["A companion who knows your story and keeps the record with you", "Five areas of growth, built on grace and not performance", "Locked behind its own PIN, apart from the rest of the app"].map((p) => <li key={p}><Check />{p}</li>)}</ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── the long road ── */}
      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="How we got here" title={<>Every generation was handed<br />a better way <em>to search the scriptures.</em></>}
            lede="None of these tools changed the Word. Each one put more of it within reach of an ordinary reader. This is the line Ministry OS stands in." />
          <div className="s-road-wrap">
            <Road />
            <Reveal><p className="s-quote">Every one of these was a tool. <span>Not one of them ever prayed, or heard from God. Neither does this one.</span></p></Reveal>
          </div>
        </div>
      </section>

      {/* ── what artificial intelligence is doing here ── */}
      <section className="s-band paper">
        <div className="s-wrap">
          <Head center eye="An honest account" title={<>What artificial intelligence does here.<br /><em>And what it must never do.</em></>}
            lede="There is a right fear of handing the things of God to a machine. We share it, and we built around it. Ministry OS uses artificial intelligence the way a scholar uses a library: to search, to gather and to set in order. The burden, the prayer and the revelation stay where they belong." />
          <DoesNever />
          <Reveal><p className="s-creed"><span>The tool assists.</span><span>You seek God.</span><span className="dim">You preach the Word.</span><span><em>God moves.</em></span></p></Reveal>
        </div>
      </section>

      {/* ── the engineering ── */}
      <section className="s-band ink0" id="engineering">
        <div className="s-wrap">
          <Head split eye="Engineered, not let loose" title={<>A machine with rails on it.<br /><em>On purpose.</em></>}
            lede="A general-purpose assistant will follow a conversation anywhere. That is exactly what you do not want near the Word of God. Ministry OS was engineered the other way: a fixed method, a primary text, and a check on everything before it reaches you.">
            <Link to="/how-it-works" className="s-link">Read how it is built <ArrowRight /></Link>
          </Head>
          <Reveal><Pipeline /></Reveal>
          <Rails />
        </div>
      </section>

      {/* ── the tools ── */}
      <section className="s-band" id="tools">
        <div className="s-wrap">
          <Head eye="What is inside" title={<>Six tools. <em>One desk.</em></>}
            lede="Each of these stands on its own. Together, what you read becomes what you study, what you study becomes what you teach, and what you teach becomes what you live." />
          <Tool num="01 — The Bible Reader" id="reader" title={<>A Bible that answers back when you ask.</>}
            body={<><p className="s-body">Read a chapter the way you always have. When a verse holds you, tap it: the reader opens the cross-references, the original language, the setting of the passage and a commentary on it, without taking you off the page.</p>
              <p className="s-body">Beside the text sits the reading assistant. Ask it what a phrase means, why a verse follows the one before it, or where else scripture says the same thing, and it answers from the passage in front of you.</p></>}
            points={[["Read.", "The King James Bible, with other translations to compare."], ["Ask.", "A reading assistant that stays on the verse you are in."], ["Keep.", "Highlight a verse and save a note where the thought came."]]}
            mock={<ReaderMock />} to="/features#reader" toLabel="More on the Reader" />
          <Tool flip num="02 — Greek and Hebrew" id="languages" title={<>The original languages, without the years of study.</>}
            body={<><p className="s-body">Every word of the King James Bible in the library is tied to the Hebrew or Greek word it translates. Tap one and you see the original, how it is pronounced, what it means and how else it is rendered.</p>
              <p className="s-body">This part is not composed for you. It is looked up, the way you would look it up in Strong’s, so the answer is the same every time you ask.</p></>}
            points={[["31,102 verses", "tagged word by word to the original."], ["14,197 entries", "in the Hebrew and Greek lexicon."], ["589,029 cross-references", "to follow a truth through the whole Bible."]]}
            mock={<LexiconMock />} to="/features#languages" toLabel="More on the languages" />
          <Tool num="03 — The Study Engine" id="engine" title={<>Ask one question. Receive a whole study.</>}
            body={<><p className="s-body">The Study Engine is where the depth is. Give it a verse, a word, a passage, a theme or a person, and tell it how deep to go. It works the question in order: the passage, its setting, the original language, how the context governs the meaning, and the scriptures connected to it.</p>
              <p className="s-body">What comes back is a study you can read, question, save to your notes or carry straight into a lesson.</p></>}
            points={[["Seven ways in.", "Verse, Word, Passage, Context, Chain, Theme, Character."], ["Five depths.", "Simple, Deep, Teaching, Preaching, Devotional."], ["Keep going.", "Ask follow-up questions on the study you were given."]]}
            mock={<EngineMock />} to="/features#engine" toLabel="More on the Study Engine" />
          <Tool flip num="04 — The Message Builder" id="builder" title={<>From the burden on your heart to the pulpit.</>}
            body={<><p className="s-body">This one is for those who preach and teach. You start with what you were given: a scripture, a subject, a sentence you cannot shake. The builder helps you carry it through seven movements, from the opening to the altar, in the style you choose.</p>
              <p className="s-body">It lays out a working manuscript and an outline. You edit every line, move sections, strengthen what is thin, and then open it in Pulpit Mode, which follows your voice down the page as you preach.</p></>}
            points={[["Seven movements.", "Opening, Context, Tension, Revelation, Application, Prophetic Build, Altar Call."], ["Six styles.", "Revelatory, Topical, Story-Driven, Teaching, Prophetic, Evangelistic."], ["To the pulpit.", "A full editor, then Pulpit Mode on your phone or tablet."]]}
            mock={<BuilderMock />} to="/for-ministers" toLabel="More for ministers" />
          <Tool num="05 — The Knowledge Base" id="knowledge" title={<>It learns how you preach, from you.</>}
            body={<><p className="s-body">Upload messages you have already preached. Choose the ones that sound most like you. The Knowledge Base studies how you open, how you build a thought, how you handle a text and how you bring a room to a decision.</p>
              <p className="s-body">Then you set standing rules, in your own words, that it must keep. The more it knows about how you work, the less its help sounds like anyone else.</p></>}
            points={[["Your messages teach it.", "Up to ten of your own, chosen by you."], ["Standing rules.", "The things it must always do, and never do, for you."], ["A voice report.", "See what it has learned, and correct it."]]}
            mock={<VoiceMock />} to="/for-ministers#voice" toLabel="More on your voice" />
          <Tool flip num="06 — The Victory Assistant" id="victory" title={<>The Word, walked out.</>}
            body={<><p className="s-body">Study that never reaches your life has missed its purpose. The Victory Assistant is a private space, behind its own PIN, for the daily work of ruling your spirit: prayer, the Word, and an honest account of how it is going.</p>
              <p className="s-body">Michael, your companion there, keeps the record with you. It is built on grace. A hard day is never punished and never erases what came before it.</p></>}
            points={[["Private.", "A separate PIN. It locks again when you leave."], ["Five areas.", "Ruling Your Spirit, Prayer, The Word, Ministry, Submission."], ["A companion.", "Tell him how it is going. That is the check-in."]]}
            mock={<VictoryMock />} to="/victory-assistant" toLabel="More on Victory" />
        </div>
      </section>

      {/* ── to the pulpit ── */}
      <section className="s-band ink">
        <div className="s-wrap">
          <div className="s-split">
            <Reveal className="txt">
              <p className="s-eye">Where it ends up</p>
              <h2 className="s-h2">In your hands,<br /><em>in front of people.</em></h2>
              <p className="s-lede">Preparation is only half of it. Pulpit Mode puts your manuscript on your phone or tablet in large, calm type and moves with you as you speak, so your eyes can stay on the room.</p>
              <ul className="s-list" style={{ marginTop: 8 }}>
                <li><strong>It listens</strong><p>It follows your voice down the page and keeps your place when you leave the script.</p></li>
                <li><strong>It stays out of the way</strong><p>Dark or sepia, your size of type, nothing on the screen but the message.</p></li>
              </ul>
            </Reveal>
            <Reveal delay={0.12}><PulpitMock /><p className="mk-note">Illustration of the screen, with example content.</p></Reveal>
          </div>
        </div>
      </section>

      {/* ── stories on film ── */}
      <section className="s-band paper" id="stories">
        <div className="s-wrap">
          {HAS_FILMS
            ? <Head center eye="In their own words" title={<>Hear it from the people <em>using it.</em></>} lede="Short films from ministers and believers who study and prepare with Ministry OS." />
            : <Head center eye="In their own words" title={<>Stories from the people <em>using it.</em></>} lede="Three short video stories from ministers and believers will be shown here." />}
          <Films />
        </div>
      </section>

      {/* ── plans ── */}
      <section className="s-band ink0" id="plans">
        <div className="s-wrap">
          <Head center eye="Plans" title={<>Start free. <em>Go as far as you need.</em></>}
            lede="Read the Word and keep your notes free for good, and try everything for seven days. Step up to study deeply, or to prepare what you preach in your own voice." />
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

      <Final title={<>Open the Word.<br /><em>Go deeper.</em></>} lede="Bring a verse you have read a hundred times. See what is in it." />
    </Site>
  );
}
