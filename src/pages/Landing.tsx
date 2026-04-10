import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Mic2, Brain, Shield, ArrowRight, CheckCircle, Quote,
  Menu, X, Search, Languages, StickyNote, Layers, Lightbulb,
  Wand2, AudioLines, Swords, BarChart3, BookHeart, PenLine, Heart
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import heroAuditorium from "@/assets/hero-modern-auditorium.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgGroupStudy from "@/assets/img-group-study.jpg";
import imgModernPreaching from "@/assets/img-modern-preaching.jpg";
import imgArmorOfGod from "@/assets/img-armor-of-god.jpg";
import imgModernChurchExterior from "@/assets/img-modern-church-exterior.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

const Landing = () => {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />
      <HeroSection />
      <ReframeSection />
      <FeaturesSection />
      <HowItWorksSection />
      <VictorySpotlight />
      <WhoSection />
      <TestimonialsSection />
      <PricingSection />
      <FinalCTASection />
      <SiteFooter />
    </div>
  );
};

/* ═══ §1 — HERO (Full auditorium background) ═══ */
function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0">
        <img src={heroAuditorium} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-charcoal-black/65" />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-black/40 via-transparent to-charcoal-black/80" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="space-y-6 max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-warm-white leading-tight">
            <span className="text-accent">Study.</span> Preach.{" "}
            <span className="text-accent">Build the Kingdom.</span>
          </h1>
          <p className="text-base md:text-lg text-warm-white/70 max-w-2xl mx-auto leading-relaxed">
            A complete ministry operating system for deep Bible study, sermon development, and spiritual growth — built for Apostolic ministers and believers.
          </p>
          <p className="text-sm md:text-base text-accent font-semibold">
            Technology that assists your preparation. You preach. God moves.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Link to="/features">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group px-6 py-3 border-2 border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
                EXPLORE FEATURES <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
            </Link>
            <Link to="/auth">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group px-6 py-3 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
                START FREE <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>

      <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2" animate={{ y: [0, 10, 0], opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity }}>
        <div className="w-6 h-10 border-2 border-accent rounded-full flex items-start justify-center p-2">
          <div className="w-1 h-2 bg-warm-white rounded-full" />
        </div>
      </motion.div>
    </section>
  );
}

/* ═══ §2 — REFRAME ═══ */
function ReframeSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 bg-warm-white relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <img src={imgBibleStudy} alt="Bible with glasses and notepad" className="float-right ml-8 mb-6 rounded-lg shadow-2xl w-full sm:w-[45%] object-cover aspect-[4/5]" loading="lazy" width={640} height={800} />
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black" style={{ fontFamily: "'Playfair Display', serif" }}>
            Welcome to <span className="text-accent">Apostolic Ministry Hub</span>
          </h2>
          <div className="space-y-5 text-charcoal-black/80 leading-relaxed mt-6">
            <p>For generations, ministers have used tools to study and prepare — concordances, lexicons, commentaries, and digital Bible software. This platform is simply the next step in that progression.</p>
            <p>It does not replace prayer. It does not replace revelation. It does not replace the calling. What it does is give you a system that helps you organize your study, structure your preparation, and refine the message God has placed in your heart — all in one place.</p>
            <p>
              Whether you're a pastor preparing your weekly message, a Bible teacher developing a study series, or a believer who simply wants to go deeper in the Word — this platform was built with you in mind. It brings together Bible study tools, sermon development, spiritual growth tracking, and more into a single, focused environment designed for the way ministry actually works.
            </p>
            <p>
              We understand that ministry preparation is more than an outline. It's prayer. It's study. It's wrestling with a burden until it becomes a message. This system doesn't shortcut that process — it supports it. It helps you stay organized, find scripture faster, structure your thoughts clearly, and deliver with the kind of consistency your calling demands.
            </p>
            <p className="font-semibold text-charcoal-black">This isn't about doing less work. It's about doing better work — with better tools.</p>
            <p className="text-accent font-bold text-lg">Built to serve the Kingdom. Built to support your calling.</p>
          </div>
          <div className="clear-both" />
          <div className="mt-8">
            <Link to="/about">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group inline-flex items-center gap-3 px-6 py-3 border-2 border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black">
                LEARN MORE ABOUT US <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ §3 — FEATURES ═══ */
function FeaturesSection() {
  const { ref, isInView } = useSection();
  const pillars = [
    {
      icon: BookOpen,
      title: "Study Deep",
      intro: "Explore the Word with powerful tools designed for clarity and depth.",
      items: [
        { icon: BookOpen, text: "Bible reader with multiple translations" },
        { icon: Search, text: "Cross-references and verse linking" },
        { icon: Languages, text: "Greek and Hebrew insights" },
        { icon: StickyNote, text: "Notes and study workspace" },
      ],
    },
    {
      icon: Mic2,
      title: "Preach With Clarity",
      intro: "Build structured, impactful messages with intelligent assistance.",
      items: [
        { icon: Layers, text: "Guided sermon builder" },
        { icon: Wand2, text: "Outline and structure support" },
        { icon: Lightbulb, text: "Illustration and altar call tools" },
        { icon: AudioLines, text: "Voice-aware refinement based on your style" },
      ],
    },
    {
      icon: Shield,
      title: "Walk In Victory",
      intro: "Apply the Word to your life with intentional spiritual growth tools.",
      items: [
        { icon: Shield, text: "Victory Assistant for real-life battles" },
        { icon: BookHeart, text: "Scripture-based guidance" },
        { icon: Swords, text: "Battle and breakthrough tracking" },
        { icon: PenLine, text: "Prayer and journaling tools" },
      ],
    },
  ];

  return (
    <section id="features" ref={ref} className="py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-6">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Your Ministry <span className="text-accent">Operating System</span>
          </h2>
          <p className="text-base text-warm-white/50 max-w-3xl mx-auto">
            Everything you need to study, prepare, and grow — all in one place.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
          {pillars.map((p, pi) => (
            <motion.div key={pi} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: pi * 0.15 }}
              className="group bg-medium-grey border border-accent/20 p-8 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
                <p.icon className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-xl font-bold text-warm-white mb-3">{p.title}</h3>
              <p className="text-warm-white/50 text-sm mb-6 leading-relaxed">{p.intro}</p>
              <ul className="space-y-3">
                {p.items.map((item, ii) => (
                  <li key={ii} className="flex items-center gap-3 text-sm text-warm-white/70">
                    <item.icon className="w-4 h-4 text-accent flex-shrink-0" />
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ §4 — HOW IT WORKS ═══ */
function HowItWorksSection() {
  const { ref, isInView } = useSection();
  const steps = [
    { number: "01", title: "Upload Your Voice", desc: "Share past sermons, outlines, or notes. The system learns your structure, tone, and patterns." },
    { number: "02", title: "Start With a Burden", desc: "Begin with a scripture, topic, idea, or message burden." },
    { number: "03", title: "Build and Refine", desc: "Develop your message with structured guidance and refinement tools." },
    { number: "04", title: "Preach With Confidence", desc: "Finalize your message and step into the pulpit prepared and clear." },
  ];

  return (
    <section ref={ref} className="py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            From Burden <span className="text-accent">to Pulpit</span>
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.15 }} className="group relative">
              <div className="relative bg-medium-grey border border-accent/20 p-8 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
                <div className="absolute -top-6 left-8 w-12 h-12 luxury-gradient rounded-full flex items-center justify-center">
                  <span className="text-charcoal-black font-bold text-sm">{step.number}</span>
                </div>
                <div className="relative pt-8 space-y-4">
                  <h3 className="text-lg font-bold text-warm-white">{step.title}</h3>
                  <p className="text-warm-white/50 text-sm">{step.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ §5 — VICTORY SPOTLIGHT ═══ */
function VictorySpotlight() {
  const { ref, isInView } = useSection();
  const points = [
    "Identify spiritual patterns and recurring struggles",
    "Track battles, breakthroughs, and growth over time",
    "Receive focused, scripture-based direction tailored to your situation",
    "Build consistency in spiritual disciplines and daily application",
  ];

  return (
    <section ref={ref} className="py-24 bg-warm-white relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <img src={imgArmorOfGod} alt="The Armor of God" className="float-right ml-8 mb-6 rounded-lg shadow-2xl w-full sm:w-[45%] object-cover aspect-[4/5]" loading="lazy" width={640} height={800} />
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black leading-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
            Introducing the <span className="text-accent">Victory Assistant</span>
          </h2>
          <div className="space-y-5 text-charcoal-black/80 leading-relaxed mt-6">
            <p>The Word of God isn't just something you study or preach — it's something you live. But living it consistently, especially in the middle of real struggles, takes more than good intentions. It takes intentional application, accountability, and a system that helps you stay rooted.</p>
            <p>That's exactly what the Victory Assistant was built to do. It's not generic devotional content or motivational quotes. It's a focused, scripture-driven system designed to help you identify where you're struggling, understand the patterns behind those struggles, and receive direction straight from the Word of God.</p>
            <p className="font-semibold text-charcoal-black">Here's how it works:</p>
            <ul className="space-y-3">
              {points.map((p, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -15 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-start gap-3 text-charcoal-black/80">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span>{p}</span>
                </motion.li>
              ))}
            </ul>
            <p>Whether you're dealing with fear, doubt, anger, temptation, or simply trying to stay consistent in prayer and study — the Victory Assistant meets you where you are and points you back to the truth.</p>
            <p className="text-accent font-bold text-lg">Truth applied to your life. Victory built over time.</p>
          </div>
          <div className="clear-both" />
          <div className="mt-8">
            <Link to="/victory-assistant">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group inline-flex items-center gap-3 px-6 py-3 border-2 border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black">
                EXPLORE VICTORY ASSISTANT <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ §6 — WHO IT'S FOR ═══ */
function WhoSection() {
  const { ref, isInView } = useSection();
  const ministerBenefits = ["Structured sermon development from burden to pulpit", "Voice-aware message refinement that learns your style", "Apostolic doctrine alignment and scripture linking", "Faster, clearer preparation without losing your voice"];
  const believerBenefits = ["Deep Bible study tools with cross-references and insights", "Personal spiritual growth tracking and consistency tools", "Victory-focused guidance rooted in scripture", "Notes and learning workspace for intentional study"];

  return (
    <section ref={ref} className="py-24 bg-medium-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white" style={{ fontFamily: "'Playfair Display', serif" }}>
            Built for Ministers. <span className="text-accent">Powerful for Believers.</span>
          </h2>
          <p className="text-base text-warm-white/60 max-w-3xl mx-auto mt-4 leading-relaxed">
            This platform serves two audiences with one mission — to help you go deeper in the Word and apply it with power. Whether you stand behind a pulpit or sit in a pew, these tools were designed for you.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-12">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }} className="bg-charcoal-black border border-accent/20 p-8 transition-all duration-300 hover:border-accent">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-accent/10 rounded-full flex items-center justify-center">
                <Mic2 className="w-7 h-7 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">For Ministers</h3>
            </div>
            <p className="text-warm-white/60 leading-relaxed mb-6">
              Ministry preparation is demanding. Between studying, outlining, refining, and delivering — the workload never stops. This platform gives you a structured system that organizes every step of your preparation, from the initial burden to the final delivery. It learns your voice, aligns with Apostolic doctrine, and helps you build messages that are clear, powerful, and authentically yours.
            </p>
            <div className="space-y-4">
              {ministerBenefits.map((b, i) => (
                <div key={i} className="flex items-start gap-4">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                  <span className="text-warm-white/80">{b}</span>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <Link to="/for-ministers" className="text-accent font-semibold text-sm tracking-wider inline-flex items-center gap-2 hover:underline">
                LEARN MORE <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }} className="bg-charcoal-black border border-accent/20 p-8 transition-all duration-300 hover:border-accent">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-accent/10 rounded-full flex items-center justify-center">
                <Heart className="w-7 h-7 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">For Believers</h3>
            </div>
            <p className="text-warm-white/60 leading-relaxed mb-6">
              You don't have to be a preacher to benefit from deeper study. Whether you're preparing for a Bible study group, working through a personal reading plan, or trying to apply scripture to a real-life situation — this platform gives you the tools to study with intention and grow with consistency. The Victory Assistant, journaling tools, and study workspace all work together to help you live what you believe.
            </p>
            <div className="space-y-4">
              {believerBenefits.map((b, i) => (
                <div key={i} className="flex items-start gap-4">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                  <span className="text-warm-white/80">{b}</span>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <Link to="/for-believers" className="text-accent font-semibold text-sm tracking-wider inline-flex items-center gap-2 hover:underline">
                LEARN MORE <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ §7 — TESTIMONIALS ═══ */
function TestimonialsSection() {
  const { ref, isInView } = useSection();
  const testimonials = [
    { quote: "This helped me build a complete message with structure and clarity faster than I ever have — and it still sounded like me.", type: "Minister", name: "Pastor D. Williams" },
    { quote: "The study tools alone changed how I read the Bible. Everything is in one place.", type: "Bible Student", name: "Sister T. Davis" },
  ];

  return (
    <section ref={ref} className="py-24 bg-deep-graphite relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {testimonials.map((t, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.2 }}
              className="relative bg-charcoal-black border border-accent/20 p-10 transition-all duration-300 hover:border-accent hover:gold-border-glow">
              <div className="absolute top-6 right-6 w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                <Quote className="w-5 h-5 text-accent" />
              </div>
              <div className="inline-block px-4 py-1.5 bg-accent/10 text-accent text-xs font-bold tracking-widest mb-6">{t.type}</div>
              <blockquote className="text-lg text-warm-white/80 italic leading-relaxed mb-6">"{t.quote}"</blockquote>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-accent/30" />
                <span className="text-sm text-warm-white/40">{t.name}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ §8 — PRICING ═══ */
function PricingSection() {
  const { ref, isInView } = useSection();
  return (
    <section id="pricing" ref={ref} className="py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Simple Pricing. <span className="text-accent">Real Value.</span>
          </h2>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.1 }}
            className="bg-white border border-accent/20 p-8 text-left transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
            <h3 className="text-lg font-bold text-charcoal-black mb-2">Free</h3>
            <p className="text-3xl font-bold text-charcoal-black mb-1">$0</p>
            <p className="text-charcoal-black/50 text-sm mb-8">Get started with the essentials</p>
            <ul className="text-sm text-charcoal-black/60 space-y-3 mb-8">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Basic sermon builder</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Bible reader access</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Notes workspace</li>
            </ul>
            <Link to="/auth"><button className="w-full py-3 border-2 border-accent text-accent font-bold text-sm tracking-widest transition-all duration-300 hover:bg-accent hover:text-charcoal-black">GET STARTED</button></Link>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 }}
            className="relative bg-charcoal-black border-2 border-accent p-8 text-left gold-border-glow hover:-translate-y-2 transition-all duration-300">
            <span className="absolute -top-3 left-6 text-[10px] font-bold uppercase tracking-widest luxury-gradient text-charcoal-black px-4 py-1">Most Popular</span>
            <h3 className="text-lg font-bold text-warm-white mb-2 mt-2">Pro</h3>
            <p className="text-3xl font-bold text-warm-white mb-1">$14.99<span className="text-sm font-normal text-warm-white/50">/mo</span></p>
            <p className="text-warm-white/40 text-sm mb-8">Everything for powerful messages</p>
            <ul className="text-sm text-warm-white/60 space-y-3 mb-8">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Unlimited sermon assistance</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Full editor and tools</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Topic and illustration builder</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Message refinement features</li>
            </ul>
            <Link to="/auth"><button className="w-full py-3 luxury-gradient text-charcoal-black font-bold text-sm tracking-widest transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)]">UPGRADE TO PRO</button></Link>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.3 }}
            className="bg-white border border-accent/20 p-8 text-left transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
            <h3 className="text-lg font-bold text-charcoal-black mb-2">Minister+</h3>
            <p className="text-3xl font-bold text-charcoal-black mb-1">$29.99<span className="text-sm font-normal text-charcoal-black/50">/mo</span></p>
            <p className="text-charcoal-black/50 text-sm mb-8">The complete ministry system</p>
            <ul className="text-sm text-charcoal-black/60 space-y-3 mb-8">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Voice-aware building tools</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Knowledge base and voice profile</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Apostolic doctrine insights</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Priority support</li>
            </ul>
            <Link to="/auth"><button className="w-full py-3 border-2 border-accent text-accent font-bold text-sm tracking-widest transition-all duration-300 hover:bg-accent hover:text-charcoal-black">UPGRADE TO MINISTER+</button></Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ §9 — FINAL CTA ═══ */
function FinalCTASection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }} className="text-center max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white leading-tight mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Ready to Strengthen{" "}
            <span className="text-accent">Your Ministry?</span>
          </h2>
          <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">
            Join ministers and believers who are studying deeper, preaching with clarity, and growing intentionally.
          </p>
          <Link to="/auth">
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              className="group inline-flex items-center gap-3 px-8 py-4 luxury-gradient text-charcoal-black text-sm tracking-widest font-bold transition-all duration-300 hover:shadow-[0_0_60px_rgba(199,167,74,0.6)]">
              GET STARTED FREE <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-2" />
            </motion.button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

export default Landing;
