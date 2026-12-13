import { Link } from "react-router-dom";
import { ArrowRight, Check, X } from "lucide-react";
import { DoesNever, Final, Head, PageHero, Reveal, Road, SIGN_UP, Site } from "@/components/site/kit";
import hero from "@/assets/about-hero-church.jpg";

const PRINCIPLES: [string, string][] = [
  ["Scripture is the authority", "The Bible is the measure of everything Ministry OS produces. The tool answers to the text, never the other way round."],
  ["Truth must remain clear", "A study that leaves you more confused than the verse did has failed. Depth and plainness are not opposites."],
  ["Jesus Christ is central", "All scripture leads to Him. A tool for studying it should keep leading there too."],
  ["Revelation must lead to transformation", "Understanding is not the goal. A changed life is. What you learn should end up in how you live."],
];

export default function About() {
  return (
    <Site title="Our purpose — Ministry OS" description="Why Ministry OS exists: to put deeper study of the Word within reach of every believer and every minister, without replacing prayer, revelation or preaching.">
      <PageHero image={hero} eye="Our purpose" title={<>Depth. Structure.<br /><em>Consistency.</em></>}
        lede="Ministry OS exists to put deeper study of the Word within reach of anyone who wants it: the believer at the kitchen table, the teacher on a Wednesday night, the minister on a Saturday.">
        <Link to={SIGN_UP} className="s-btn lamp">Start free <ArrowRight /></Link><Link to="/how-it-works" className="s-btn ghost">How it is built</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <Head split eye="Why it was built" title={<>The hunger was never the problem.<br /><em>The hours were.</em></>}
            lede="Most people who love the Word want to go deeper in it. What stops them is rarely desire. It is time, and not knowing where to start: which book to open, which word matters, how one passage connects to another." />
          <div className="s-cards two">
            <Reveal className="s-card"><h3 className="s-h2" style={{ fontSize: 34 }}>For the believer</h3><p>A shelf of reference books, and the training to use them, used to stand between an ordinary reader and the depth of scripture. It no longer has to.</p></Reveal>
            <Reveal delay={0.08} className="s-card"><h3 className="s-h2" style={{ fontSize: 34 }}>For the minister</h3><p>Preparation competes with visiting, counselling, working a job and raising a family. The hours spent searching and organising are hours not spent in prayer or with people.</p></Reveal>
          </div>
        </div>
      </section>

      <section className="s-band ink">
        <div className="s-wrap">
          <Head split eye="Where it stands" title={<>One more tool in<br /><em>a very old line.</em></>}
            lede="The printing press, the concordance, the chain reference, the Bible on a phone. Each put more of the Word within reach of an ordinary reader. Artificial intelligence is the newest of them, and the one that most needs rails." />
          <Road />
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head split eye="What we will not move on" title={<>Four principles.<br /><em>Not for negotiation.</em></>}
            lede="We do not aim to produce content. We aim to help people grow." />
          <ul className="s-list">{PRINCIPLES.map(([t, d]) => <Reveal key={t} y={14}><li><strong>{t}</strong><p>{d}</p></li></Reveal>)}</ul>
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <Head center eye="What it is, and what it is not" title={<>A tool. <em>Never a substitute.</em></>} />
          <div className="s-two">
            <Reveal className="s-col"><h3>This platform is</h3><ul>
              {["A study tool that helps you dig deeper", "A preparation system that organises your thoughts", "A way to structure and refine what God gives you", "A resource for consistent growth and application"].map((t) => <li key={t}><Check /><span><b>{t}</b></span></li>)}
            </ul></Reveal>
            <Reveal delay={0.1} className="s-col no"><h3>This platform is not</h3><ul>
              {["A replacement for prayer", "A replacement for study", "A replacement for revelation", "A replacement for preaching"].map((t) => <li key={t}><X /><span><b>{t}</b></span></li>)}
            </ul></Reveal>
          </div>
          <Reveal><p className="s-creed"><span>The tool assists.</span><span>You seek God.</span><span className="dim">You preach the Word.</span><span><em>God moves.</em></span></p></Reveal>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head center eye="In more detail" title={<>What artificial intelligence does here.<br /><em>And what it never does.</em></>} />
          <DoesNever />
        </div>
      </section>

      <Final title={<>See clearer. Build stronger.<br /><em>Grow deeper.</em></>} lede="For ministers who want clarity in their preparation, believers who want to grow, and anyone ready to move past the surface." />
    </Site>
  );
}
