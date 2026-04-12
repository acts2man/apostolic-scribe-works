import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Mic2, Shield, ArrowRight, CheckCircle, Quote,
  Search, Languages, StickyNote, Layers, Lightbulb,
  Wand2, AudioLines, Swords, BarChart3, BookHeart, PenLine, Heart, X as XIcon
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import heroAuditorium from "@/assets/hero-modern-auditorium.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgArmorOfGod from "@/assets/img-armor-of-god.jpg";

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
      <WhatThisIsSection />
      <CoreSystemsSection />
      <WhoSection />
      <StudyEngineSection />
      <HowItWorksSection />
      <VictorySpotlight />
      <TestimonialsSection />
      <PricingSection />
      <FinalCTASection />
      <SiteFooter />
    </div>
  );
};

/* ═══ §1 — HERO ═══ */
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
            Study <span className="text-accent">Deeper.</span> Preach <span className="text-accent">Clearer.</span> Grow <span className="text-accent">Stronger.</span>
          </h1>
          <p className="text-base md:text-lg text-warm-white/70 max-w-2xl mx-auto leading-relaxed">
            The complete ministry and spiritual growth operating system — built to assist your study, refine your voice, and strengthen your walk with God.
          </p>
          <p className="text-sm md:text-base text-warm-white/50 italic max-w-xl mx-auto">
            The software assists in preparation. You seek God. You preach the Word. God moves.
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

/* ═══ §2 — WHAT THIS ACTUALLY IS (Most important section) ═══ */
function WhatThisIsSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 bg-warm-white relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <img src={imgBibleStudy} alt="Bible with glasses and notepad" className="float-right ml-8 mb-6 rounded-lg shadow-2xl w-full sm:w-[45%] object-cover aspect-[3/4]" loading="lazy" width={640} height={800} />
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black" style={{ fontFamily: "'Playfair Display', serif" }}>
            This Isn't <span className="text-accent">Preaching For You</span>
          </h2>
          <div className="space-y-5 text-charcoal-black/80 leading-relaxed mt-6">
            <div className="space-y-2">
              <p className="flex items-start gap-3"><XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" /><span>It's not replacing prayer.</span></p>
              <p className="flex items-start gap-3"><XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" /><span>It's not replacing study.</span></p>
              <p className="flex items-start gap-3"><XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" /><span>It's not replacing revelation.</span></p>
            </div>

            <p className="font-semibold text-charcoal-black text-lg pt-2">Instead:</p>

            <div className="space-y-2">
              <p className="flex items-start gap-3"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span className="font-medium">It <strong>organizes</strong> your preparation so nothing gets lost.</span></p>
              <p className="flex items-start gap-3"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span className="font-medium">It <strong>accelerates</strong> your study so you can go deeper, faster.</span></p>
              <p className="flex items-start gap-3"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span className="font-medium">It <strong>sharpens</strong> your message so clarity matches your conviction.</span></p>
            </div>

            <p className="text-charcoal-black/70 mt-4">
              For generations, ministers have used tools to study and prepare — concordances, lexicons, commentaries, Bible software. This is simply the next step in that progression. A system that brings together everything you need to study deeper, prepare faster, and deliver with clarity — all in one place.
            </p>

            <p className="text-accent font-bold text-lg">Built to serve the Kingdom. Built to support your calling.</p>
          </div>
          <div className="clear-both" />
          <div className="mt-8">
            <Link to="/about">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group inline-flex items-center gap-3 px-6 py-3 border-2 border-accent bg-accent text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)]">
                LEARN MORE ABOUT US <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ §3 — THE 3 CORE SYSTEMS ═══ */
function CoreSystemsSection() {
  const { ref, isInView } = useSection();
  const systems = [
    {
      icon: Mic2,
      title: "Sermon Development Engine",
      intro: "Build messages from burden, scripture, or topic with a structured flow that guides you from raw idea to refined message.",
      items: [
        { icon: Layers, text: "Guided development from burden to delivery" },
        { icon: Wand2, text: "Structured outline and message refinement" },
        { icon: Lightbulb, text: "Illustration, altar call, and application tools" },
        { icon: PenLine, text: "Full message editor with version history" },
      ],
    },
    {
      icon: AudioLines,
      title: "Voice Intelligence System",
      intro: "Upload your past sermons and the system learns your cadence, tone, and structure — so your messages sound like you, not a template.",
      items: [
        { icon: AudioLines, text: "Learns your unique preaching cadence" },
        { icon: Mic2, text: "Adapts tone, structure, and phrasing to your style" },
        { icon: BarChart3, text: "Voice scorecard and improvement tracking" },
        { icon: Wand2, text: "Refines output to match your authentic voice" },
      ],
    },
    {
      icon: Shield,
      title: "Victory Assistant",
      intro: "More than a study tool — this system tracks your spiritual battles, identifies patterns, and gives you scripture-based direction for real-life victory.",
      items: [
        { icon: Swords, text: "Track battles, breakthroughs, and growth" },
        { icon: BarChart3, text: "Identify recurring patterns and struggles" },
        { icon: BookHeart, text: "Receive focused, scripture-based direction" },
        { icon: PenLine, text: "Prayer builder, journaling, and pathways" },
      ],
      highlight: true,
    },
  ];

  return (
    <section id="features" ref={ref} className="py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-6">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Three Core <span className="text-accent">Systems</span>
          </h2>
          <p className="text-base text-warm-white/50 max-w-3xl mx-auto">
            Study, prepare, grow, and overcome — powered by one connected platform.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
          {systems.map((p, pi) => (
            <motion.div key={pi} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: pi * 0.15 }}
              className={`group bg-medium-grey border p-8 transition-all duration-300 hover:-translate-y-2 ${p.highlight ? "border-accent gold-border-glow" : "border-accent/20 hover:border-accent hover:gold-border-glow"}`}>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${p.highlight ? "luxury-gradient" : "bg-accent/10"}`}>
                <p.icon className={`w-6 h-6 ${p.highlight ? "text-charcoal-black" : "text-accent"}`} />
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
              {p.highlight && (
                <div className="mt-6 pt-4 border-t border-accent/20">
                  <span className="text-accent text-xs font-bold tracking-widest uppercase">Your Differentiator</span>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ §4 — WHO THIS IS FOR ═══ */
function WhoSection() {
  const { ref, isInView } = useSection();
  const ministerBenefits = ["Sermon development from burden to pulpit", "Voice-aware message refinement", "Study acceleration and scripture linking"];
  const believerBenefits = ["Deep Bible study with cross-references and insights", "Spiritual growth tracking and consistency", "Victory over struggles rooted in scripture"];

  return (
    <section ref={ref} className="py-24 bg-medium-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white" style={{ fontFamily: "'Playfair Display', serif" }}>
            Built for Ministers. <span className="text-accent">Powerful for Believers.</span>
          </h2>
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
              Between studying, outlining, refining, and delivering — the workload never stops. This platform gives you a structured system that organizes every step, from the initial burden to the final delivery.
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
              You don't have to be a preacher to go deeper. Whether you're in a Bible study group, working through a personal reading plan, or applying scripture to a real-life situation — these tools were built for you.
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

/* ═══ §5 — REVELATION-LEVEL STUDY ═══ */
function StudyEngineSection() {
  const { ref, isInView } = useSection();
  const capabilities = [
    { icon: Search, text: "Deep contextual and cross-reference study" },
    { icon: Languages, text: "Greek and Hebrew word insights" },
    { icon: BookOpen, text: "Immediate, historical, and canonical context" },
    { icon: Lightbulb, text: "Governing truth and divine intent analysis" },
    { icon: StickyNote, text: "Formation-based insights — what God is producing" },
  ];

  return (
    <section ref={ref} className="py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Revelation-Level <span className="text-accent">Study</span>
          </h2>
          <p className="text-base text-warm-white/50 max-w-2xl mx-auto">
            Go beyond what the text says. Discover what God is producing through it.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {capabilities.map((c, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: i * 0.1 }}
              className="flex items-start gap-4 bg-medium-grey border border-accent/20 p-6 transition-all duration-300 hover:border-accent">
              <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <c.icon className="w-5 h-5 text-accent" />
              </div>
              <span className="text-warm-white/80 text-sm leading-relaxed pt-2">{c.text}</span>
            </motion.div>
          ))}
        </div>
        <motion.div initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}} transition={{ delay: 0.6 }}
          className="mt-10 text-center space-y-2">
          <p className="text-warm-white/50 text-sm">Not just what it says.</p>
          <p className="text-accent font-bold text-lg">But what God is producing.</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ §6 — HOW IT WORKS ═══ */
function HowItWorksSection() {
  const { ref, isInView } = useSection();
  const steps = [
    { number: "01", title: "Input Your Burden", desc: "Start with a scripture, topic, idea, or the burden God has placed on your heart." },
    { number: "02", title: "System Interprets Direction", desc: "The platform analyzes context, identifies the governing truth, and maps the direction of the message." },
    { number: "03", title: "Build and Refine", desc: "Develop your message with structured guidance, illustrations, and voice-aware refinement." },
    { number: "04", title: "Preach or Apply", desc: "Deliver with clarity — or apply scripture to your life with focused, intentional direction." },
  ];

  return (
    <section ref={ref} className="py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            How It <span className="text-accent">Works</span>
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

/* ═══ §7 — VICTORY ASSISTANT SPOTLIGHT ═══ */
function VictorySpotlight() {
  const { ref, isInView } = useSection();
  const points = [
    "Tracks your struggles, patterns, and breakthroughs over time",
    "Builds personalized scripture plans for real-life battles",
    "Helps you identify and overcome recurring spiritual patterns",
    "Prayer builder, journaling, and guided victory pathways",
  ];

  return (
    <section ref={ref} className="py-24 bg-warm-white relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <img src={imgArmorOfGod} alt="The Armor of God" className="float-right ml-8 mb-6 rounded-lg shadow-2xl w-full sm:w-[45%] object-cover aspect-[4/5]" loading="lazy" width={640} height={800} />
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black leading-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
            This Isn't Just About What You <span className="text-accent">Preach</span>
          </h2>
          <p className="text-2xl font-bold text-charcoal-black mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            It's About Who You <span className="text-accent">Become</span>
          </p>
          <div className="space-y-5 text-charcoal-black/80 leading-relaxed mt-6">
            <p>The Word of God isn't just something you study or preach — it's something you live. But living it consistently, especially in the middle of real struggles, takes more than good intentions. It takes intentional application, accountability, and a system that helps you stay rooted.</p>
            <p>The Victory Assistant was built for exactly this. It's not generic devotional content or motivational quotes. It's a focused, scripture-driven system designed to help you walk in real, lasting victory.</p>
            <ul className="space-y-3">
              {points.map((p, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -15 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-start gap-3 text-charcoal-black/80">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span>{p}</span>
                </motion.li>
              ))}
            </ul>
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

/* ═══ §8 — SOCIAL PROOF ═══ */
function TestimonialsSection() {
  const { ref, isInView } = useSection();
  const testimonials = [
    { quote: "This helped me structure messages faster than I ever have — and it still sounded like me.", type: "Minister", name: "Pastor D. Williams" },
    { quote: "The study tools helped me understand scripture deeper than anything I've used before. Everything is in one place.", type: "Bible Student", name: "Sister T. Davis" },
    { quote: "The Victory Assistant helped me see patterns in my life I didn't even realize were there. It pointed me back to the Word every time.", type: "Believer", name: "Brother M. Johnson" },
  ];

  return (
    <section ref={ref} className="py-24 bg-deep-graphite relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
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

/* ═══ §9 — PRICING ═══ */
function PricingSection() {
  const { ref, isInView } = useSection();
  return (
    <section id="pricing" ref={ref} className="py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Step Into the <span className="text-accent">System</span>
          </h2>
          <p className="text-charcoal-black/60 max-w-xl mx-auto">
            This isn't just a tool you buy. It's a ministry and spiritual growth system you step into.
          </p>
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
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Doctrine-aligned insights</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Priority support</li>
            </ul>
            <Link to="/auth"><button className="w-full py-3 border-2 border-accent text-accent font-bold text-sm tracking-widest transition-all duration-300 hover:bg-accent hover:text-charcoal-black">UPGRADE TO MINISTER+</button></Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ §10 — FINAL CTA ═══ */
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
