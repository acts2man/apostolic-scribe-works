import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUp, BookOpen, Check, ChevronRight, Compass, Layers, Mic, PenLine, Waypoints } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import LiveDemoSection from "@/components/marketing/LiveDemoSection";
import auditorium from "@/assets/hero-modern-auditorium.jpg";
import prayer from "@/assets/img-prayer.jpg";

function Reveal({ children, className = "", delay = 0 }: {children: ReactNode; className?: string; delay?: number}) {
  const reduce = useReducedMotion();
  return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-35px" }} transition={{ duration: .7, delay, ease: [.22, 1, .36, 1] }}>{children}</motion.div>;
}
const TextLink = ({to,children}:{to:string;children:ReactNode}) => <Link to={to} className="mos-text-link">{children}<ArrowRight /></Link>;

export default function Landing() {
  return <div className="mos-marketing"><SiteNav /><main id="main-content">
    <section className="mos-hero"><div className="mos-hero-photo"><img src={auditorium} alt="" fetchPriority="high" /></div><div className="mos-container">
      <div className="mos-hero-top">
        <Reveal><p className="mos-eyebrow">For the work you're called to do</p><h1>Study deeper.<br />Preach clearer.<br /><em>Grow stronger.</em></h1><p className="mos-hero-copy">One considered space for your study, your message, and your walk with God. Built to bring depth to your preparation—and clarity to your calling.</p><div className="mos-hero-actions"><Link to="/auth" className="mos-btn mos-btn-gold">Start your journey <ArrowRight /></Link><a href="#the-platform" className="mos-btn mos-btn-outline">Explore the platform</a></div><p className="mos-hero-note">Start free. No credit card required.</p></Reveal>
        <Reveal delay={.18}><div className="mos-product-window" aria-label="Illustrative Study Engine preview">
          <div className="mos-window-chrome"><i className="mos-window-dot" /><i className="mos-window-dot" /><i className="mos-window-dot" /><span>THE STUDY WORKSPACE</span></div>
          <div className="mos-window-tabs"><span className="active">Scripture</span><span>Context</span><span>Connections</span></div>
          <div className="mos-window-content"><p className="mos-eyebrow">A deeper understanding</p><h3>Rooted. Grounded.<br />Established in truth.</h3><p className="mos-window-ref">Ephesians 3:17 · King James Version</p><blockquote className="mos-window-scripture">“That Christ may dwell in your hearts by faith; that ye, being rooted and grounded in love…”</blockquote><div className="mos-window-insight"><small>FOLLOW THE CONNECTION</small><p>Explore the language, trace the context, and follow the thread of scripture into a deeper study.</p></div><div className="mos-window-input"><span>Where would you like to go deeper?</span><ArrowUp /></div></div>
        </div><p className="mos-window-caption">Scripture first. Understanding that goes further.</p></Reveal>
      </div>
      <div className="mos-pillar-index">{[
        {n:"01",title:"Study",sub:"From reading to understanding",to:"#study"},
        {n:"02",title:"Preach",sub:"From a burden to a message",to:"#preach"},
        {n:"03",title:"Walk",sub:"From truth to transformation",to:"#walk"},
      ].map(x=><a href={x.to} key={x.n}><span className="number">{x.n}</span><div><strong>{x.title}</strong><small>{x.sub}</small></div><ArrowRight /></a>)}</div>
    </div></section>

    <section id="the-platform" className="mos-section mos-light-section"><div className="mos-container">
      <Reveal className="mos-section-heading"><div><p className="mos-eyebrow">One platform. A deeper purpose.</p><h2>Everything connected.<br />Nothing in the way.</h2></div><p>Your scripture, thoughts, messages, and growth belong together. Now they have a place to meet.</p></Reveal>
      <div className="mos-feature-grid">
        <Reveal className="mos-feature-card"><div id="study" className="mos-feature-body"><p className="mos-eyebrow">01 / The study workspace</p><h3>Stay with the text.<br />See what unfolds.</h3><p>Read without distraction. Explore the Greek and Hebrew, follow cross-references, and let every question take your study deeper.</p><TextLink to="/features">Explore the Study Engine</TextLink></div><div className="mos-scripture-art" aria-label="Illustrative Bible Reader preview"><div className="reference"><span>Ephesians</span><span>3 : 17–19 / KJV</span></div><blockquote>That ye, being <mark>rooted and grounded</mark> in love, may be able to comprehend…</blockquote><div className="mos-art-tabs"><span>Read</span><span>Original language</span><span>Study chat</span></div></div></Reveal>
        <Reveal className="mos-feature-card" delay={.1}><div id="preach" className="mos-feature-body"><p className="mos-eyebrow">02 / The message workspace</p><h3>Your burden.<br />Your voice. Your message.</h3><p>Bring the thought you can't shake. Shape it with a coach, develop it in your own voice, and carry it from first note to pulpit.</p><TextLink to="/for-ministers">Discover Message Builder</TextLink></div><div className="mos-message-art" aria-label="Illustrative message structure">{["The burden that begins it","The truth that unfolds","The response it calls for"].map((s,i)=><div key={s}><span className="num">0{i+1}</span><span>{s}</span><ChevronRight /></div>)}</div></Reveal>
        <Reveal className="mos-feature-card mos-voice-card"><div className="mos-feature-body"><p className="mos-eyebrow">Voice intelligence</p><h3>It should sound like you.<br />It should think like you, too.</h3><p>Your sermons become the foundation. Your feedback refines the understanding. The system learns the way you connect scripture, develop a thought, and speak to a room.</p><TextLink to="/features">Meet your voice workspace</TextLink></div><div className="mos-voice-art"><div className="mos-waveform" aria-hidden="true">{Array.from({length:54},(_,i)=><i key={i} style={{"--h":`${12+Math.abs(Math.sin(i*.73)*Math.sin(i*.12))*110}px`,"--o":.35+Math.sin(i*.12)**2*.65} as CSSProperties}/>)}</div><p>Your language. Your cadence. Your conviction.</p></div></Reveal>
      </div>
    </div></section>

    <section className="mos-section"><div className="mos-container"><Reveal className="mos-manifesto"><p className="mos-eyebrow">A tool. Never a substitute.</p><div><h2>The software assists.<br />You seek God.<br /><span>You preach the Word.<br />God moves.</span></h2><p>MinistryOS doesn't replace prayer, revelation, or your relationship with God. It helps you organize what you receive, prepare with intention, and give the work of ministry the attention it deserves.</p><div className="mt-8"><TextLink to="/about">The purpose behind MinistryOS</TextLink></div></div></Reveal></div></section>

    <div className="mos-demo-section"><LiveDemoSection /></div>

    <section id="walk" className="mos-section"><div className="mos-container"><Reveal className="mos-editorial"><img src={prayer} alt="A quiet moment of prayer" className="mos-editorial-image" loading="lazy" /><div><p className="mos-eyebrow">03 / The Victory workspace</p><h2>Let what you study<br />shape how you live.</h2><p>Your personal walk deserves its own space. Reflect honestly, build consistent practices, and find scripture-grounded direction for the battles you're facing.</p><ul><li><Check />A personal companion that gets to know your story</li><li><Check />Prayer, reflection, and intentional growth</li><li><Check />A separate PIN-protected space</li></ul><TextLink to="/victory-assistant">Explore Victory Assistant</TextLink></div></Reveal></div></section>

    <section className="mos-section mos-light-section"><div className="mos-container"><Reveal className="mos-section-heading"><div><p className="mos-eyebrow">A natural progression</p><h2>Begin where you are.<br />Build from there.</h2></div><TextLink to="/how-it-works">See how it works</TextLink></Reveal><div className="mos-process-grid">{[
      {n:"01",icon:Compass,title:"Bring what you have",body:"A scripture. A question. A burden. A thought that needs room to grow."},
      {n:"02",icon:Layers,title:"Find the thread",body:"Clarify the direction, uncover connections, and give your thoughts a structure."},
      {n:"03",icon:PenLine,title:"Make it your own",body:"Develop, edit, and refine. Keep your voice and conviction at the center."},
      {n:"04",icon:Waypoints,title:"Carry it forward",body:"Preach it. Teach it. Put it into practice. Bring what you've learned into life."},
    ].map((s,i)=><Reveal key={s.n} delay={i*.06} className="mos-process-step"><span>{s.n}</span><s.icon/><h3>{s.title}</h3><p>{s.body}</p></Reveal>)}</div></div></section>

    <section className="mos-section"><div className="mos-container"><Reveal className="mos-section-heading"><div><p className="mos-eyebrow">Built around your calling</p><h2>For the pulpit.<br />And the life beyond it.</h2></div></Reveal><div className="mos-audience"><Reveal className="mos-audience-card"><div className="mos-icon"><Mic /></div><h3>For ministers</h3><p>Prepare with more depth and less friction. Bring your study, sermon development, voice training, and manuscript into one connected workspace.</p><TextLink to="/for-ministers">Explore your ministry workspace</TextLink></Reveal><Reveal className="mos-audience-card" delay={.1}><div className="mos-icon"><BookOpen /></div><h3>For believers</h3><p>You don't need a pulpit to go deeper. Understand scripture, strengthen your walk, and grow with intention in the ordinary moments of life.</p><TextLink to="/for-believers">Explore your study and growth space</TextLink></Reveal></div></div></section>

    <section className="mos-final"><div className="mos-container"><Reveal><p className="mos-eyebrow">Your next chapter begins here</p><h2>Make room for<br /><em>something deeper.</em></h2><p>Your calling. Your voice. A workspace worthy of both.</p><Link to="/auth" className="mos-btn mos-btn-gold">Begin with MinistryOS <ArrowRight /></Link><p className="mos-hero-note mt-5">Free to begin. Ready when you are.</p></Reveal></div></section>
  </main><SiteFooter /></div>;
}
