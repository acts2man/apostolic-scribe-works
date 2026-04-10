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
import heroPulpit from "@/assets/hero-pulpit.jpg";
import heroBibleStudy from "@/assets/hero-biblestudy.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgVictoryWorship from "@/assets/img-victory-worship.jpg";
import imgPrayer from "@/assets/img-prayer.jpg";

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

/* ═══ §1 — HERO (Split-screen diagonal) ═══ */
function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Split-screen background with diagonal clip */}
      <div className="absolute inset-0">
        {/* Left — Pulpit */}
        <div className="absolute inset-0 w-full h-full" style={{ clipPath: "polygon(0 0, 55% 0, 45% 100%, 0 100%)" }}>
          <img src={heroPulpit} alt="" className="w-full h-full object-cover" />
        </div>
        {/* Right — Bible Study */}
        <div className="absolute inset-0 w-full h-full" style={{ clipPath: "polygon(55% 0, 100% 0, 100% 100%, 45% 100%)" }}>
          <img src={heroBibleStudy} alt="" className="w-full h-full object-cover" />
        </div>
        {/* Dark overlay for text readability */}
        <div className="absolute inset-0 bg-charcoal-black/70" />
        {/* Gradient overlay for depth */}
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black">
              Welcome to <span className="text-accent">Apostolic Ministry Hub</span>
            </h2>
            <div className="space-y-6 text-charcoal-black/80 leading-relaxed">
              <p>For generations, ministers have used tools to study and prepare — concordances, lexicons, commentaries, and digital Bible software.</p>
              <p className="font-semibold text-charcoal-black">This platform is simply the next step.</p>
              <p>It does not replace prayer. It does not replace revelation. It does not replace the calling.</p>
              <p>It helps you study deeper, organize truth faster, and prepare with clarity.</p>
              <p className="text-accent font-bold text-lg">This system simply helps you do it better.</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.2 }}>
            <div className="relative rounded-lg overflow-hidden shadow-2xl">
              <img src={imgBibleStudy} alt="Bible study" className="w-full h-80 object-cover" loading="lazy" width={640} height={640} />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-black/30 to-transparent" />
            </div>
          </motion.div>
        </div>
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
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4">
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
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4">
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
    "Identify spiritual patterns",
    "Track struggles and growth",
    "Receive scripture-based direction",
    "Build consistency in your walk with God",
  ];

  return (
    <section ref={ref} className="py-24 bg-warm-white relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.7 }} className="space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black leading-tight">
              More Than Study — <span className="text-accent">Walk In Victory</span>
            </h2>
            <div className="space-y-2 text-charcoal-black/80 leading-relaxed">
              <p>The Word isn't just something you preach.</p>
              <p className="font-semibold text-charcoal-black">It's something you live.</p>
            </div>
            <p className="text-charcoal-black/70">The Victory Assistant helps you:</p>
            <ul className="space-y-3">
              {points.map((p, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -15 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-start gap-3 text-charcoal-black/80">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span>{p}</span>
                </motion.li>
              ))}
            </ul>
            <p className="text-accent font-bold">Just truth applied to your life.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.2 }}>
            <div className="relative rounded-lg overflow-hidden shadow-2xl">
              <img src={imgVictoryWorship} alt="Worship service" className="w-full h-80 object-cover" loading="lazy" width={640} height={640} />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-black/30 to-transparent" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ §6 — WHO IT'S FOR ═══ */
function WhoSection() {
  const { ref, isInView } = useSection();
  const ministerBenefits = ["Structured sermon development", "Voice-aware message refinement", "Apostolic doctrine alignment", "Faster, clearer preparation"];
  const believerBenefits = ["Deep Bible study tools", "Personal spiritual growth tracking", "Victory-focused guidance", "Notes and learning workspace"];

  return (
    <section ref={ref} className="py-24 bg-medium-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white">
            Built for Ministers. <span className="text-accent">Powerful for Believers.</span>
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          <motion.div initial={{ opacity: 0, x: -50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-warm-white flex items-center gap-3"><Mic2 className="w-6 h-6 text-accent" /> For Ministers</h3>
            <div className="space-y-4">
              {ministerBenefits.map((b, i) => (
                <div key={i} className="flex items-start gap-4">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                  <span className="text-warm-white/80">{b}</span>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-warm-white flex items-center gap-3"><Heart className="w-6 h-6 text-accent" /> For Believers</h3>
            <div className="space-y-4">
              {believerBenefits.map((b, i) => (
                <div key={i} className="flex items-start gap-4">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                  <span className="text-warm-white/80">{b}</span>
                </div>
              ))}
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
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black mb-4">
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
    <section ref={ref} className="relative py-24 overflow-hidden">
      <div className="absolute inset-0">
        <img src={imgPrayer} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-charcoal-black/80" />
      </div>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }} className="text-center space-y-8 max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white leading-tight">
            Ready to Strengthen{" "}
            <span className="text-accent">Your Ministry?</span>
          </h2>
          <p className="text-base text-warm-white/70 max-w-2xl mx-auto">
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
