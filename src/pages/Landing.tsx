import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Mic2, Shield, ArrowRight, CheckCircle,
  Search, Languages, StickyNote, Layers, Lightbulb,
  Wand2, AudioLines, Swords, BarChart3, BookHeart, PenLine, Heart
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
      <WelcomeSection />
      <NotAISection />
      <CoreSystemsSection />
      <WhoSection />
      <StudyEngineSection />
      <HowItWorksSection />
      <TransformationSection />
      <FinalCTASection />
      <SiteFooter />
    </div>
  );
};

/* ═══ HERO ═══ */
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
            The complete ministry and spiritual growth operating system — designed to assist your study, refine your voice, and strengthen your walk with God.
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

/* ═══ WELCOME TO KINGDOM OS ═══ */
function WelcomeSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 bg-warm-white relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="space-y-6 text-charcoal-black/80 leading-relaxed">
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black" style={{ fontFamily: "'Playfair Display', serif" }}>
            Welcome to <span className="text-accent">Kingdom OS</span>
          </h2>
          <p className="text-lg font-medium text-charcoal-black">
            This is not just a tool.<br />
            This is a system designed to help you build, grow, and walk in truth with clarity.
          </p>
          <div className="space-y-4 mt-4">
            <p className="font-semibold text-charcoal-black">Ministry has always used tools.</p>
            <p>There was a time when it was concordances, lexicons, and stacks of books. Then came digital Bible apps, search engines, and online resources.</p>
            <p className="text-accent font-bold text-lg">This is the next step forward.</p>
          </div>
          <div className="space-y-2 mt-4 text-charcoal-black/70">
            <p>Not replacing revelation.</p>
            <p>Not replacing prayer.</p>
            <p>Not replacing the call to preach.</p>
          </div>
          <p className="font-semibold text-charcoal-black text-lg mt-4">
            But assisting you in doing it with greater clarity, structure, and depth.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ THIS IS NOT AI PREACHING FOR YOU ═══ */
function NotAISection() {
  const { ref, isInView } = useSection();
  const helps = [
    "Organize what God gives you",
    "Structure what you're building",
    "Access deeper study tools instantly",
    "Refine your voice and delivery",
    "Apply truth to your life consistently",
  ];
  return (
    <section ref={ref} className="py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white" style={{ fontFamily: "'Playfair Display', serif" }}>
            This Is Not <span className="text-accent">Preaching For You</span>
          </h2>
          <p className="text-warm-white/60 text-lg">Let's be clear.</p>
          <div className="space-y-2 text-warm-white/50">
            <p>This platform does not replace your relationship with God.</p>
            <p>It does not generate inspiration.</p>
            <p>It does not remove the need for prayer, study, or obedience.</p>
          </div>
          <p className="text-warm-white font-semibold text-lg mt-4">What it does is help you:</p>
          <ul className="space-y-3 mt-2">
            {helps.map((h, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -15 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.2 + i * 0.08 }}
                className="flex items-start gap-3 text-warm-white/80">
                <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                <span>{h}</span>
              </motion.li>
            ))}
          </ul>
          <div className="mt-6 space-y-1">
            <p className="text-warm-white/50">This is not a replacement.</p>
            <p className="text-accent font-bold text-lg">It is an assistant.</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ THE COMPLETE KINGDOM SYSTEM — 3 CORE SYSTEMS ═══ */
function CoreSystemsSection() {
  const { ref, isInView } = useSection();

  return (
    <section ref={ref} className="py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            The Complete <span className="text-accent">Kingdom System</span>
          </h2>
          <p className="text-warm-white/50">Everything is built around three core systems:</p>
        </motion.div>

        <div className="space-y-16">
          {/* Sermon Development Engine */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.1 }}
            className="bg-medium-grey border border-accent/20 p-8 md:p-10 transition-all duration-300 hover:border-accent">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                <Mic2 className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">Sermon Development Engine</h3>
            </div>
            <p className="text-warm-white/60 text-lg mb-6">Build messages with clarity and structure.</p>
            <ul className="space-y-3 mb-6">
              {[
                "Start from a burden, scripture, topic, or idea",
                "Develop full message flow from foundation to altar call",
                "Refine tone, direction, and delivery",
                "Store and revisit everything you build",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-warm-white/70">
                  <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-warm-white/50">This is not about generating sermons.</p>
            <p className="text-accent font-bold mt-1">It's about helping you build them better.</p>
          </motion.div>

          {/* Voice Intelligence System */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-medium-grey border border-accent/20 p-8 md:p-10 transition-all duration-300 hover:border-accent">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                <AudioLines className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">Voice Intelligence System</h3>
            </div>
            <p className="text-warm-white/60 text-lg mb-6">Sound like you — not a template.</p>
            <ul className="space-y-3 mb-6">
              {[
                "Upload past sermons and teachings",
                "The system learns your cadence, tone, and structure",
                "Build messages that align with your natural flow",
                "Identify strengths and areas for growth",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-warm-white/70">
                  <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-warm-white/50">You don't lose your voice.</p>
            <p className="text-accent font-bold mt-1">You sharpen it.</p>
          </motion.div>

          {/* Victory Assistant */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.3 }}
            className="bg-medium-grey border-2 border-accent p-8 md:p-10 gold-border-glow">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 luxury-gradient rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-charcoal-black" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">Victory Assistant</h3>
            </div>
            <p className="text-warm-white/60 text-lg mb-6">This is where transformation happens.</p>
            <ul className="space-y-3 mb-6">
              {[
                "Track real spiritual battles",
                "Identify patterns and cycles",
                "Receive scripture-based direction",
                "Build personalized pathways to victory",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-warm-white/70">
                  <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1">
              <p className="text-warm-white/50">Not generic advice. Not surface encouragement.</p>
              <p className="text-accent font-bold">Truth applied to your life.</p>
            </div>
            <div className="mt-6 pt-6 border-t border-accent/30">
              <p className="text-warm-white/60 italic">Because what you preach matters —</p>
              <p className="text-accent font-bold text-lg">but who you become matters more.</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ BUILT FOR MINISTERS AND BELIEVERS ═══ */
function WhoSection() {
  const { ref, isInView } = useSection();
  const ministerBenefits = [
    "Develop sermons with structure and clarity",
    "Strengthen your delivery and voice",
    "Access deep study tools instantly",
    "Build messages that move people to response",
  ];
  const believerBenefits = [
    "Study scripture with depth and understanding",
    "Grow in spiritual discipline and consistency",
    "Track struggles and build real victory",
    "Strengthen your relationship with God daily",
  ];

  return (
    <section ref={ref} className="py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-4">
          <h2 className="text-3xl md:text-4xl font-bold text-charcoal-black" style={{ fontFamily: "'Playfair Display', serif" }}>
            Built for Ministers <span className="text-accent">and Believers</span>
          </h2>
          <p className="text-charcoal-black/60 mt-4 max-w-2xl mx-auto">
            Whether you're preaching from a pulpit or growing in your personal walk with God… this system was built for you.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-12">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }}
            className="bg-charcoal-black border border-accent/20 p-8 transition-all duration-300 hover:border-accent">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-accent/10 rounded-full flex items-center justify-center">
                <Mic2 className="w-7 h-7 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">For Ministers</h3>
            </div>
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
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }}
            className="bg-charcoal-black border border-accent/20 p-8 transition-all duration-300 hover:border-accent">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-accent/10 rounded-full flex items-center justify-center">
                <Heart className="w-7 h-7 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-warm-white">For Believers</h3>
            </div>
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

/* ═══ REVELATION-LEVEL STUDY ═══ */
function StudyEngineSection() {
  const { ref, isInView } = useSection();
  const capabilities = [
    { icon: Layers, text: "Context and structure" },
    { icon: Languages, text: "Greek and Hebrew insights" },
    { icon: Search, text: "Cross-referenced connections" },
    { icon: Lightbulb, text: "Revelation-focused interpretation" },
    { icon: BookOpen, text: "Formation-based understanding" },
  ];

  return (
    <section ref={ref} className="py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="space-y-6 mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white" style={{ fontFamily: "'Playfair Display', serif" }}>
            Revelation-Level <span className="text-accent">Study</span>
          </h2>
          <p className="text-warm-white/60 text-lg">This is more than reading scripture.</p>
          <p className="text-accent font-bold text-xl">This is understanding it.</p>
        </motion.div>
        <div className="space-y-1 mb-8">
          <p className="text-warm-white/50 text-sm font-medium tracking-wider uppercase">Study with:</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {capabilities.map((c, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.1 + i * 0.08 }}
              className="flex items-start gap-4 bg-medium-grey border border-accent/20 p-5 transition-all duration-300 hover:border-accent">
              <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <c.icon className="w-5 h-5 text-accent" />
              </div>
              <span className="text-warm-white/80 text-sm leading-relaxed pt-2">{c.text}</span>
            </motion.div>
          ))}
        </div>
        <motion.div initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}} transition={{ delay: 0.6 }}
          className="mt-10 space-y-1">
          <p className="text-warm-white/50">Not just what the text says —</p>
          <p className="text-accent font-bold text-lg">but what God is revealing, producing, and forming.</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ HOW IT WORKS ═══ */
function HowItWorksSection() {
  const { ref, isInView } = useSection();
  const steps = [
    { number: "01", title: "Start with a burden, scripture, or topic" },
    { number: "02", title: "The system helps interpret direction" },
    { number: "03", title: "Build and refine your message or study" },
    { number: "04", title: "Preach, teach, or apply it in real life" },
  ];

  return (
    <section ref={ref} className="py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-4">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            How It <span className="text-accent">Works</span>
          </h2>
          <p className="text-warm-white/50">A simple flow from idea to impact:</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-12">
          {steps.map((step, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.15 }} className="group relative">
              <div className="relative bg-medium-grey border border-accent/20 p-8 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2 h-full">
                <div className="absolute -top-6 left-8 w-12 h-12 luxury-gradient rounded-full flex items-center justify-center">
                  <span className="text-charcoal-black font-bold text-sm">{step.number}</span>
                </div>
                <div className="relative pt-8">
                  <p className="text-warm-white/80 text-sm leading-relaxed">{step.title}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ THIS IS ABOUT TRANSFORMATION ═══ */
function TransformationSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="space-y-8">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white" style={{ fontFamily: "'Playfair Display', serif" }}>
            This Is About <span className="text-accent">Transformation</span>
          </h2>
          <p className="text-warm-white/50 text-lg">
            This platform is not built to help you produce more content.
          </p>
          <p className="text-warm-white font-semibold text-lg">It's built to help you:</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {["Grow deeper", "Build stronger", "Walk clearer", "Live transformed"].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 + i * 0.1 }}
                className="bg-medium-grey border border-accent/20 p-6 text-center transition-all duration-300 hover:border-accent">
                <p className="text-accent font-bold">{item}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-8 space-y-2">
            <p className="text-warm-white/50">Because the goal is not just better sermons.</p>
            <p className="text-warm-white font-semibold text-lg">The goal is:</p>
          </div>
          <div className="space-y-3 mt-4">
            {["Stronger ministers", "Grounded believers", "Lives that reflect the nature of God"].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -15 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.4 + i * 0.1 }}
                className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
                <span className="text-warm-white/80 text-lg">{item}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ FINAL CTA ═══ */
function FinalCTASection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }} className="text-center max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-warm-white leading-tight mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Ready to Step Into a Better Way to{" "}
            <span className="text-accent">Study, Build, and Grow?</span>
          </h2>
          <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">
            Start using Kingdom OS today.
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
