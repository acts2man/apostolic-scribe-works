import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Footprints, Search } from "lucide-react";
import { Final, Head, HeroVideo, PageHero, Reveal, SIGN_UP, Shot, Site, Tool } from "@/components/site/kit";
import { EngineMock, LexiconMock, ReaderMock } from "@/components/site/mockups";
import shotToday from "@/assets/site/victory-today.jpg";
import hero from "@/assets/img-believer-study.jpg";

export default function ForBelievers() {
  return (
    <Site title="For believers — MinistryOS" description="You do not need a pulpit to go deeper. Read the Bible, understand what you read, and walk it out, with the Greek and Hebrew one touch away.">
      <PageHero image={hero} eye="For believers" title={<>You do not need a pulpit<br /><em>to go deeper.</em></>}
        lede="Maybe you only want a Bible that helps you understand what you are reading. That is reason enough. MinistryOS is for anyone who has read a verse and thought: I know there is more in this than I am seeing."
        aside={<HeroVideo src="/video/believer-deep.mp4" poster="/video/believer-deep-poster.jpg" captions="/video/believer-deep.vtt" title="For every believer"
          note={<><b>Watch: for every believer</b> · 4 min · the Bible Reader, the Study Engine, the study assistant and Walk in Victory, with example content</>} />}>
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><Link to="/how-it-works" className="s-btn ghost">See every tool</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="Three things it helps you do" title={<>Read it. Understand it.<br /><em>Live it.</em></>}
            lede="Growth is not an accident. It takes intention, and it helps to have tools that support the intention. None of them asks you to become a scholar first." />
          <div className="s-cards">
            {([[BookOpen, "Read", "A clean Bible with nothing in the way. Pick up where you left off, in the size of type you like, day or night."],
              [Search, "Understand", "When a verse stops you, tap it. See what the word meant, what else the Bible says about it, and what was happening when it was written."],
              [Footprints, "Live", "Carry what you learned into the day. A private place for prayer, the Word and an honest account of how you are doing."]] as const).map(([Icon, t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-card"><Icon className="ic" /><h3 className="s-h2" style={{ fontSize: 34 }}>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Tool num="Read" title={<>A Bible that answers back when you ask.</>}
            body={<><p className="s-body">Open a chapter and read it the way you always have. When something catches you, tap the verse. The cross-references, the original language, the context and a commentary open beside it.</p>
              <p className="s-body">And if you have a question you would be embarrassed to ask in class, ask the reading assistant. It knows the verse you are on and answers from the passage.</p></>}
            points={[["The King James Bible,", "with other translations to read beside it."], ["Ask anything.", "No question is too simple."], ["Keep what you find.", "Highlight a verse and save a note with it."]]}
            mock={<ReaderMock />} />
          <Tool flip num="Understand" title={<>See what the word really meant.</>}
            body={<><p className="s-body">Some of the richest things in scripture sit just under the English. “Abide.” “Grace.” “Believe.” Tap a word and see the Hebrew or Greek behind it, how it is said, and what it means.</p>
              <p className="s-body">You do not need to have studied the languages. The work was done for you long ago, and it is one touch away.</p></>}
            points={[["Every word", "of the King James text, tied to its original."], ["Plain definitions,", "from a Hebrew and Greek lexicon."], ["Follow it", "to every other place the Bible speaks of it."]]}
            mock={<LexiconMock />} />
          <Tool num="Go further" title={<>When you want the whole picture.</>}
            body={<><p className="s-body">The Study Engine gives you a full study from a single question. Ask for it Simple and it explains the passage plainly. Ask for it Devotional and it brings the passage to your own heart. Ask for it Deep on the day you have time.</p>
              <p className="s-body">Teaching a class, leading a small group or raising children in the Word? Ask for it at Teaching depth and it lays out a lesson.</p></>}
            points={[["A verse, a word, a theme, a person.", "Start from whatever you are curious about."], ["Your depth.", "Simple, Deep, Teaching, Preaching or Devotional."], ["Saved to your notes,", "so what you learn is not lost by Thursday."]]}
            mock={<EngineMock />} />
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Tool num="Live" title={<>Formation, not just information.</>}
            body={<><p className="s-body">Knowing more about the Bible is not the same as walking with God. Walk in Victory is a private space, behind a PIN of its own, for the part of the Christian life no one else sees: learning to rule over yourself.</p>
              <p className="s-body">It is not a scoreboard. It is built on grace: you pray, read and fast, you check in honestly on your gates, and a slip is named, mended and never erases what you have built.</p></>}
            points={[["Prayer, the Word and fasting.", "Your strength for the day, logged in a tap."], ["A one-minute check-in.", "Five gates: held, slipped or not tested. Each held gate lays a brick on your wall."], ["Michael.", "A companion who answers from the Word."]]}
            mock={<Shot src={shotToday} alt="Today in Walk in Victory: prayer, the Word and fasting logged, the gate to guard, and the check-in" />} note="From the app, with example content." to="/victory-assistant" toLabel="More on Walk in Victory" />
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <div className="s-split">
            <Reveal className="txt">
              <p className="s-eye">A word about the tool</p>
              <h2 className="s-h2">It will not do your<br /><em>seeking for you.</em></h2>
              <p className="s-lede">MinistryOS can show you what a word means and where else the Bible says it. It cannot pray for you and it cannot know God for you. It is a lamp for the page. The walk is still yours.</p>
              <div><Link to="/#engineering" className="s-link">How it is built, and what guards it <ArrowRight /></Link></div>
            </Reveal>
            <Reveal delay={0.1}><blockquote className="s-scripture">“Thy word is a lamp unto my feet, and a light unto my path.”<cite>Psalm 119 : 105</cite></blockquote></Reveal>
          </div>
        </div>
      </section>

      <Final title={<>Start with <em>one verse.</em></>} lede="The one you have always wondered about. Open it and see what is there." />
    </Site>
  );
}
