import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Mic2, Brain, ChevronRight, Sparkles, Users, Library, Heart,
  ArrowRight, CheckCircle, Quote, Menu, X, Flame
} from "lucide-react";
import { Button } from "@/components/ui/button";
import flameLogo from "@/assets/flame-logo.webp";

/* ── Animation Variants ── */
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  }),
};

/* ── Features Data ── */
const features = [
  { icon: BookOpen, title: "Deep Bible Study", desc: "Commentary, Greek/Hebrew tools, cross-references, and verse-linked notes in one seamless reader." },
  { icon: Mic2, title: "Sermon Builder", desc: "Generate outlines, illustrations, and altar-call closings from a topic or scripture — shaped by your voice." },
  { icon: Brain, title: "A System That Knows You", desc: "Upload your sermons. The system learns your cadence, theology, and style for personalized assistance." },
  { icon: Library, title: "Apostolic Library", desc: "Curated doctrinal resources, sermon archives, and author collections rooted in Apostolic truth." },
  { icon: Sparkles, title: "Topics & Illustrations", desc: "Explore ideas by theme, audience, and moment. Find the perfect story for your next message." },
  { icon: Users, title: "Victory Assistant", desc: "Pattern-aware spiritual guidance. Track battles, find scripture, and walk through challenges with intention." },
];

/* ── How It Works Data ── */
const steps = [
  { number: "01", title: "Upload Your Voice", desc: "Share past sermons, outlines, or notes. The system analyzes your cadence, theology, and preaching style." },
  { number: "02", title: "Describe Your Message", desc: "Speak or type your sermon idea — a topic, scripture, burden, or story you want to build around." },
  { number: "03", title: "Generate & Refine", desc: "The system builds a sermon in your voice. Edit, enhance, and polish with built-in tools." },
  { number: "04", title: "Preach with Confidence", desc: "Use preaching mode, export your outline, or continue refining until it's exactly right." },
];

/* ── Testimonials ── */
const testimonials = [
  { quote: "This system helped me prepare a 3-point sermon with altar call in under 20 minutes. It sounded exactly like me.", type: "Minister", name: "Pastor D. Williams" },
  { quote: "The Bible reader alone is worth it. Cross-references, commentary, and notes all in one place. Game changer for study.", type: "Bible Student", name: "Sister T. Davis" },
];

/* ── Minister Benefits ── */
const ministerBenefits = [
  "Voice-matched sermon generation",
  "Knowledge base that learns your style",
  "Apostolic doctrine insights built in",
  "Altar call and illustration builder",
];

const userBenefits = [
  "Deep Bible study with commentary",
  "Victory assistant for spiritual growth",
  "Notes workspace for personal study",
  "Scripture memory and battle tracking",
];

/* ── Reusable Section Hook ── */
function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  return { ref, isInView };
}

/* ════════════════════════════════════════════════════════ */

const Landing = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Features", path: "#features" },
    { name: "For Ministers", path: "#ministers" },
    { name: "For Users", path: "#users" },
    { name: "Pricing", path: "#pricing" },
  ];

  const scrollTo = (hash: string) => {
    setMobileOpen(false);
    if (hash.startsWith("#")) {
      const el = document.querySelector(hash);
      el?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-black">
      {/* ══ NAVIGATION ══ */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-charcoal-black/95 backdrop-blur-xl border-b border-accent/20" : "bg-transparent"}`}>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 luxury-gradient rounded flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                <img src={flameLogo} alt="" className="h-6 w-6 object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-warm-white font-bold text-lg tracking-wider">APOSTOLIC</span>
                <span className="text-accent text-xs tracking-widest">MINISTRY HUB</span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-6">
              {navLinks.map((link) => (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => { if (link.path.startsWith("#")) { e.preventDefault(); scrollTo(link.path); } }}
                  className="relative text-sm tracking-wider font-medium text-warm-white/70 hover:text-accent transition-colors duration-300 after:content-[''] after:absolute after:w-full after:scale-x-0 after:h-0.5 after:bottom-0 after:left-0 after:bg-accent after:origin-bottom-right after:transition-transform after:duration-300 hover:after:scale-x-100 hover:after:origin-bottom-left"
                >
                  {link.name}
                </a>
              ))}
              <Link to="/auth" className="px-4 py-2 bg-transparent border border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black hover:scale-105">
                SIGN IN
              </Link>
              <Link to="/auth" className="px-4 py-2 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:scale-105 gold-border-glow">
                GET STARTED
              </Link>
            </div>

            {/* Mobile menu button */}
            <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden text-warm-white">
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Mobile nav */}
          {mobileOpen && (
            <div className="lg:hidden pb-6 space-y-3 animate-fade-in">
              {navLinks.map((link) => (
                <a key={link.path} href={link.path} onClick={(e) => { if (link.path.startsWith("#")) { e.preventDefault(); scrollTo(link.path); } }} className="block py-2 text-sm text-warm-white/70 hover:text-accent transition-colors">
                  {link.name}
                </a>
              ))}
              <div className="flex gap-3 pt-3">
                <Link to="/auth" className="px-4 py-2 border border-accent text-accent text-sm font-medium">SIGN IN</Link>
                <Link to="/auth" className="px-4 py-2 luxury-gradient text-charcoal-black text-sm font-medium">GET STARTED</Link>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* ══ HERO ══ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-deep-graphite to-charcoal-black" />
        {/* Floating particles */}
        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <motion.div key={i} className="absolute w-1 h-1 bg-accent rounded-full" style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
              animate={{ y: [0, -30, 0], opacity: [0.2, 0.5, 0.2] }}
              transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 2 }}
            />
          ))}
        </div>

        <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="space-y-8">
            <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto" />
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-warm-white leading-tight">
              <span className="text-accent gold-glow">STUDY.</span> PREACH.{" "}
              <span className="text-accent gold-glow">BUILD THE KINGDOM.</span>
            </h1>
            <p className="text-xl md:text-2xl text-warm-white/70 max-w-4xl mx-auto leading-relaxed">
              Your complete ministry operating system. Deep Bible study, voice-matched sermon building, and spiritual growth tools — all in one platform built for Apostolic ministers and believers.
            </p>
            <p className="text-lg md:text-xl text-accent font-semibold">
              We prepare. You preach. God moves.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Link to="/auth">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  className="group px-8 py-4 bg-transparent border-2 border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
                  EXPLORE FEATURES <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </motion.button>
              </Link>
              <Link to="/auth">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  className="group px-8 py-4 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
                  START FREE <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2" animate={{ y: [0, 10, 0], opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity }}>
          <div className="w-6 h-10 border-2 border-accent rounded-full flex items-start justify-center p-2">
            <div className="w-1 h-2 bg-warm-white rounded-full" />
          </div>
        </motion.div>
      </section>

      {/* ══ ABOUT ══ */}
      <AboutSection />

      {/* ══ HOW IT WORKS ══ */}
      <HowItWorksSection steps={steps} />

      {/* ══ FEATURES ══ */}
      <FeaturesSection features={features} />

      {/* ══ WHY CHOOSE US ══ */}
      <WhyChooseSection />

      {/* ══ TESTIMONIALS ══ */}
      <TestimonialsSection testimonials={testimonials} />

      {/* ══ PRICING ══ */}
      <PricingSection />

      {/* ══ FINAL CTA ══ */}
      <FinalCTASection />

      {/* ══ FOOTER ══ */}
      <footer className="bg-charcoal-black border-t border-accent/20 pt-16 pb-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 luxury-gradient rounded flex items-center justify-center">
                  <img src={flameLogo} alt="" className="h-6 w-6 object-contain" />
                </div>
                <div className="flex flex-col">
                  <span className="text-warm-white font-bold text-lg tracking-wider">APOSTOLIC</span>
                  <span className="text-accent text-xs tracking-widest">MINISTRY HUB</span>
                </div>
              </div>
              <p className="text-warm-white/40 text-sm leading-relaxed">
                A complete ministry preparation system for Apostolic ministers and believers. Study deeper. Preach stronger. Grow intentionally.
              </p>
            </div>
            <div>
              <h3 className="text-accent font-bold text-sm tracking-widest mb-4">QUICK LINKS</h3>
              <ul className="space-y-2">
                {[{ name: "Dashboard", path: "/dashboard" }, { name: "Sermon Builder", path: "/sermons" }, { name: "Bible Reader", path: "/bible" }, { name: "Knowledge Base", path: "/knowledge" }, { name: "Pricing", path: "/pricing" }].map(l => (
                  <li key={l.path}><Link to={l.path} className="text-warm-white/40 hover:text-accent transition-colors duration-300 text-sm">{l.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-accent font-bold text-sm tracking-widest mb-4">ACCOUNT</h3>
              <ul className="space-y-2">
                {[{ name: "Sign In", path: "/auth" }, { name: "Get Started Free", path: "/auth" }, { name: "Settings", path: "/settings" }].map(l => (
                  <li key={l.name}><Link to={l.path} className="text-warm-white/40 hover:text-accent transition-colors duration-300 text-sm">{l.name}</Link></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-accent/20 text-center">
            <p className="text-warm-white/30 text-sm">© {new Date().getFullYear()} Apostolic Ministry Hub. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

/* ══ ABOUT SECTION ══ */
function AboutSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-32 bg-warm-white relative overflow-hidden">
      <div className="absolute top-20 left-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl lg:text-7xl font-bold text-charcoal-black mb-6">
            WELCOME TO <span className="text-accent">APOSTOLIC MINISTRY HUB</span>
          </h2>
          <p className="text-xl md:text-2xl text-charcoal-black/70 max-w-4xl mx-auto leading-relaxed">
            Your partner in ministry preparation. We help ministers study deeper, preach with confidence, and build sermons that sound like them — not a template.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          <motion.div initial={{ opacity: 0, x: -50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8 }} className="relative">
            <div className="text-9xl text-accent/20 font-serif absolute -top-8 -left-4">"</div>
            <blockquote className="relative z-10 space-y-6 pt-12">
              <p className="text-3xl md:text-4xl font-light text-charcoal-black italic leading-relaxed">
                The Word of God is living and powerful. This system helps you{" "}
                <span className="text-accent font-normal not-italic">unlock</span> it for your congregation.
              </p>
              <div className="flex items-center gap-4 pt-8">
                <div className="w-px h-12 bg-accent" />
                <div>
                  <div className="text-charcoal-black font-bold">Built for Ministers</div>
                  <div className="text-accent text-sm">By Ministers</div>
                </div>
              </div>
            </blockquote>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }} className="space-y-6">
            <h2 className="text-4xl md:text-5xl font-bold text-charcoal-black">
              STUDY DEEP. <span className="text-accent">PREACH STRONG.</span>
            </h2>
            <p className="text-lg text-charcoal-black/70 leading-relaxed">
              Whether you're preparing for Sunday morning or diving into personal study, the Apostolic Ministry Hub gives you everything in one place — Bible tools, sermon generation, knowledge base, and spiritual growth tracking.
            </p>
            <p className="text-charcoal-black/60 leading-relaxed">
              Upload your past sermons and the system learns your voice, your theology, and your style. Every sermon it helps you build sounds like you — not a generic template. From topic to altar call, we walk with you through the entire preparation process.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ══ HOW IT WORKS ══ */
function HowItWorksSection({ steps }: { steps: typeof import("./Landing").default extends never ? never : { number: string; title: string; desc: string }[] }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-32 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-warm-white mb-4">
            HOW IT <span className="text-accent">WORKS</span>
          </h2>
          <p className="text-xl text-warm-white/50 max-w-3xl mx-auto">
            Four simple steps from idea to pulpit-ready sermon.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.15 }} className="group relative">
              <div className="relative bg-medium-grey border border-accent/20 p-8 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
                <div className="absolute -top-6 left-8 w-12 h-12 luxury-gradient rounded-full flex items-center justify-center">
                  <span className="text-charcoal-black font-bold text-sm">{step.number}</span>
                </div>
                <div className="absolute top-4 right-4 text-7xl font-bold text-accent/10 group-hover:text-accent/20 transition-colors duration-300">{step.number}</div>
                <div className="relative pt-8 space-y-4">
                  <h3 className="text-xl font-bold text-warm-white">{step.title}</h3>
                  <p className="text-warm-white/50">{step.desc}</p>
                </div>
                {index < steps.length - 1 && <div className="hidden lg:block absolute top-1/2 -right-4 w-8 h-0.5 luxury-gradient" />}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══ FEATURES SECTION ══ */
function FeaturesSection({ features }: { features: { icon: any; title: string; desc: string }[] }) {
  const { ref, isInView } = useSection();
  return (
    <section id="features" ref={ref} className="py-32 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-charcoal-black mb-4">
            OUR <span className="text-accent">TOOLS</span>
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((f, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group bg-white border border-accent/20 p-8 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
              <div className="w-16 h-16 luxury-gradient rounded flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-110">
                <f.icon className="w-8 h-8 text-charcoal-black" />
              </div>
              <h3 className="text-2xl font-bold text-charcoal-black mb-3">{f.title}</h3>
              <p className="text-charcoal-black/60 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══ WHY CHOOSE US ══ */
function WhyChooseSection() {
  const { ref, isInView } = useSection();
  return (
    <section id="ministers" ref={ref} className="py-32 bg-medium-grey" >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          <motion.div initial={{ opacity: 0, x: -50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8 }} className="space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold text-warm-white">
              WHY <span className="text-accent">MINISTERS</span> CHOOSE US
            </h2>
            <div className="space-y-4">
              {ministerBenefits.map((b, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 + i * 0.1 }} className="flex items-start gap-4">
                  <CheckCircle className="w-6 h-6 text-accent flex-shrink-0 mt-1" />
                  <span className="text-lg text-warm-white">{b}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
          <motion.div id="users" initial={{ opacity: 0, x: 50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }} className="space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold text-warm-white">
              WHY <span className="text-accent">BELIEVERS</span> CHOOSE US
            </h2>
            <div className="space-y-4">
              {userBenefits.map((b, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, delay: 0.4 + i * 0.1 }} className="flex items-start gap-4">
                  <CheckCircle className="w-6 h-6 text-accent flex-shrink-0 mt-1" />
                  <span className="text-lg text-warm-white">{b}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ══ TESTIMONIALS ══ */
function TestimonialsSection({ testimonials }: { testimonials: { quote: string; type: string; name: string }[] }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-32 bg-deep-graphite relative overflow-hidden">
      <div className="absolute top-20 right-20 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-20 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-warm-white mb-4">
            SUCCESS <span className="text-accent">STORIES</span>
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {testimonials.map((t, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.2 }}
              className="relative bg-charcoal-black border border-accent/20 p-10 transition-all duration-300 hover:border-accent hover:gold-border-glow">
              <div className="absolute top-6 right-6 w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
                <Quote className="w-6 h-6 text-accent" />
              </div>
              <div className="inline-block px-4 py-1.5 bg-accent/10 text-accent text-xs font-bold tracking-widest mb-6">{t.type}</div>
              <blockquote className="text-xl text-warm-white/80 italic leading-relaxed mb-6">"{t.quote}"</blockquote>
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

/* ══ PRICING ══ */
function PricingSection() {
  const { ref, isInView } = useSection();
  return (
    <section id="pricing" ref={ref} className="py-32 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-charcoal-black mb-4">
            SIMPLE <span className="text-accent">PRICING</span>
          </h2>
          <p className="text-xl text-charcoal-black/60">Start free. Upgrade when you're ready.</p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Free */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.1 }}
            className="bg-white border border-accent/20 p-8 text-left transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
            <h3 className="text-xl font-bold text-charcoal-black mb-2">Free</h3>
            <p className="text-4xl font-bold text-charcoal-black mb-1">$0</p>
            <p className="text-charcoal-black/50 text-sm mb-8">Get started with the essentials</p>
            <ul className="text-sm text-charcoal-black/60 space-y-3 mb-8">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Basic sermon builder</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Bible reader access</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Notes workspace</li>
            </ul>
            <Link to="/auth"><button className="w-full py-3 border-2 border-accent text-accent font-bold text-sm tracking-widest transition-all duration-300 hover:bg-accent hover:text-charcoal-black">GET STARTED</button></Link>
          </motion.div>
          {/* Pro */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 }}
            className="relative bg-charcoal-black border-2 border-accent p-8 text-left gold-border-glow hover:-translate-y-2 transition-all duration-300">
            <span className="absolute -top-3 left-6 text-[10px] font-bold uppercase tracking-widest luxury-gradient text-charcoal-black px-4 py-1">Most Popular</span>
            <h3 className="text-xl font-bold text-warm-white mb-2 mt-2">Pro</h3>
            <p className="text-4xl font-bold text-warm-white mb-1">$14.99<span className="text-sm font-normal text-warm-white/50">/mo</span></p>
            <p className="text-warm-white/40 text-sm mb-8">Everything for powerful messages</p>
            <ul className="text-sm text-warm-white/60 space-y-3 mb-8">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Unlimited sermon generations</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Full rich-text editor</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> All enhancement tools</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Topic & illustration generator</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Version history & preaching mode</li>
            </ul>
            <Link to="/pricing"><button className="w-full py-3 luxury-gradient text-charcoal-black font-bold text-sm tracking-widest transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)]">UPGRADE TO PRO</button></Link>
          </motion.div>
          {/* Minister+ */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.3 }}
            className="bg-white border border-accent/20 p-8 text-left transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
            <h3 className="text-xl font-bold text-charcoal-black mb-2">Minister+</h3>
            <p className="text-4xl font-bold text-charcoal-black mb-1">$29.99<span className="text-sm font-normal text-charcoal-black/50">/mo</span></p>
            <p className="text-charcoal-black/50 text-sm mb-8">The complete ministry system</p>
            <ul className="text-sm text-charcoal-black/60 space-y-3 mb-8">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Everything in Pro</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Knowledge Base & Voice Profile</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Voice-matched generation</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Apostolic doctrine insights</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Priority support</li>
            </ul>
            <Link to="/pricing"><button className="w-full py-3 border-2 border-accent text-accent font-bold text-sm tracking-widest transition-all duration-300 hover:bg-accent hover:text-charcoal-black">UPGRADE TO MINISTER+</button></Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ══ FINAL CTA ══ */
function FinalCTASection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="relative py-40 bg-deep-graphite overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal-black/90 via-charcoal-black/85 to-charcoal-black/90" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }} className="text-center space-y-12">
          <motion.div initial={{ scaleX: 0 }} animate={isInView ? { scaleX: 1 } : {}} transition={{ duration: 1, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto max-w-xs" />
          <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold text-warm-white leading-tight max-w-5xl mx-auto">
            Ready to Transform{" "}
            <span className="text-accent gold-glow">Your Ministry?</span>
          </h2>
          <p className="text-xl text-warm-white/70 max-w-2xl mx-auto">
            Join thousands of ministers who are studying deeper and preaching stronger with the Apostolic Ministry Hub.
          </p>
          <Link to="/auth">
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              className="group inline-flex items-center gap-3 px-10 py-5 luxury-gradient text-charcoal-black text-sm tracking-widest font-bold transition-all duration-300 hover:shadow-[0_0_60px_rgba(199,167,74,0.6)]">
              GET STARTED FREE <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-2" />
            </motion.button>
          </Link>
          <motion.div initial={{ scaleX: 0 }} animate={isInView ? { scaleX: 1 } : {}} transition={{ duration: 1, delay: 0.5 }} className="h-0.5 luxury-gradient mx-auto max-w-xs" />
        </motion.div>
      </div>
    </section>
  );
}

export default Landing;
