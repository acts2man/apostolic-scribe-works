import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Mic2, Brain, Shield, ArrowRight, CheckCircle, Quote,
  Menu, X, Search, Languages, StickyNote, Layers, Lightbulb,
  Wand2, AudioLines, Swords, BarChart3, BookHeart, PenLine, Heart
} from "lucide-react";
import flameLogo from "@/assets/flame-logo.webp";
import SiteNav from "@/components/SiteNav";

/* ── Reusable hook ── */
function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

/* ════════════════════════════════════════════════════════ */

const Landing = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const h = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
    { name: "Features", path: "#features" },
    { name: "For Ministers", path: "#who" },
    { name: "For Believers", path: "#who" },
    { name: "Pricing", path: "#pricing" },
  ];

  const scrollTo = (hash: string) => {
    setMobileOpen(false);
    if (hash.startsWith("#")) {
      document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" });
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

            <div className="hidden lg:flex items-center gap-6">
              {navLinks.map((link) => (
                <a key={link.name} href={link.path}
                  onClick={(e) => { if (link.path.startsWith("#")) { e.preventDefault(); scrollTo(link.path); } }}
                  className="relative text-sm tracking-wider font-medium text-warm-white/70 hover:text-accent transition-colors duration-300 after:content-[''] after:absolute after:w-full after:scale-x-0 after:h-0.5 after:bottom-0 after:left-0 after:bg-accent after:origin-bottom-right after:transition-transform after:duration-300 hover:after:scale-x-100 hover:after:origin-bottom-left">
                  {link.name}
                </a>
              ))}
              <Link to="/auth" className="px-4 py-2 border border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black hover:scale-105">
                SIGN IN
              </Link>
              <Link to="/auth" className="px-4 py-2 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:scale-105 gold-border-glow">
                GET STARTED
              </Link>
            </div>

            <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden text-warm-white">
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {mobileOpen && (
            <div className="lg:hidden pb-6 space-y-3 animate-fade-in">
              {navLinks.map((link) => (
                <a key={link.name} href={link.path} onClick={(e) => { if (link.path.startsWith("#")) { e.preventDefault(); scrollTo(link.path); } }}
                  className="block py-2 text-sm text-warm-white/70 hover:text-accent transition-colors">{link.name}</a>
              ))}
              <div className="flex gap-3 pt-3">
                <Link to="/auth" className="px-4 py-2 border border-accent text-accent text-sm font-medium">SIGN IN</Link>
                <Link to="/auth" className="px-4 py-2 luxury-gradient text-charcoal-black text-sm font-medium">GET STARTED</Link>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* ══ §1 — HERO ══ */}
      <HeroSection />

      {/* ══ §2 — REFRAME ══ */}
      <ReframeSection />

      {/* ══ §3 — FEATURES ══ */}
      <FeaturesSection />

      {/* ══ §4 — HOW IT WORKS ══ */}
      <HowItWorksSection />

      {/* ══ §5 — VICTORY SPOTLIGHT ══ */}
      <VictorySpotlight />

      {/* ══ §6 — WHO IT'S FOR ══ */}
      <WhoSection />

      {/* ══ §7 — TESTIMONIALS ══ */}
      <TestimonialsSection />

      {/* ══ §8 — PRICING ══ */}
      <PricingSection />

      {/* ══ §9 — FINAL CTA ══ */}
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
                A complete ministry operating system for Apostolic ministers and believers. Study deeper. Preach stronger. Grow intentionally.
              </p>
            </div>
            <div>
              <h3 className="text-accent font-bold text-sm tracking-widest mb-4">QUICK LINKS</h3>
              <ul className="space-y-2">
                {[{ n: "Dashboard", p: "/dashboard" }, { n: "Sermon Builder", p: "/sermons" }, { n: "Bible Reader", p: "/bible" }, { n: "Knowledge Base", p: "/knowledge" }, { n: "Pricing", p: "/pricing" }].map(l => (
                  <li key={l.p}><Link to={l.p} className="text-warm-white/40 hover:text-accent transition-colors duration-300 text-sm">{l.n}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-accent font-bold text-sm tracking-widest mb-4">ACCOUNT</h3>
              <ul className="space-y-2">
                {[{ n: "Sign In", p: "/auth" }, { n: "Get Started Free", p: "/auth" }, { n: "Settings", p: "/settings" }].map(l => (
                  <li key={l.n}><Link to={l.p} className="text-warm-white/40 hover:text-accent transition-colors duration-300 text-sm">{l.n}</Link></li>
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

/* ══════════════════════════════════════════════════════════
   §1 — HERO
   ══════════════════════════════════════════════════════════ */
function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-deep-graphite to-charcoal-black" />
      <div className="absolute inset-0">
        {[...Array(18)].map((_, i) => (
          <motion.div key={i} className="absolute w-1 h-1 bg-accent rounded-full"
            style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
            animate={{ y: [0, -30, 0], opacity: [0.15, 0.45, 0.15] }}
            transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 2 }} />
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="space-y-8">
          <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto" />

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-warm-white leading-tight">
            <span className="text-accent gold-glow">Study.</span> Preach.{" "}
            <span className="text-accent gold-glow">Build the Kingdom.</span>
          </h1>

          <p className="text-xl md:text-2xl text-warm-white/70 max-w-4xl mx-auto leading-relaxed">
            A complete ministry operating system for deep Bible study, sermon development, and spiritual growth — built for Apostolic ministers and believers.
          </p>

          <p className="text-lg md:text-xl text-accent font-semibold">
            Technology that assists your preparation. You preach. God moves.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <a href="#features">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group px-8 py-4 border-2 border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
                EXPLORE FEATURES <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
            </a>
            <Link to="/auth">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group px-8 py-4 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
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

/* ══════════════════════════════════════════════════════════
   §2 — REFRAME ("Not a Replacement. A Tool.")
   ══════════════════════════════════════════════════════════ */
function ReframeSection() {
  const { ref, isInView } = useSection();
  const traditions = [
    "Concordances and lexicons",
    "Commentaries and study books",
    "Digital Bible software and search engines",
  ];
  const helps = [
    "Study deeper",
    "Organize truth faster",
    "Prepare with clarity",
  ];

  return (
    <section id="about" ref={ref} className="py-32 bg-warm-white relative overflow-hidden">
      <div className="absolute top-20 left-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-charcoal-black mb-6">
            Not a Replacement. <span className="text-accent">A Tool.</span>
          </h2>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.15 }} className="space-y-10 text-lg text-charcoal-black/80 leading-relaxed">
          <p>For generations, ministers have used tools to study and prepare:</p>
          <ul className="space-y-3">
            {traditions.map((t, i) => (
              <li key={i} className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <p className="font-semibold text-charcoal-black">This platform is simply the next step.</p>

          <div className="space-y-2 text-charcoal-black/70">
            <p>It does not replace prayer.</p>
            <p>It does not replace revelation.</p>
            <p>It does not replace the calling.</p>
          </div>

          <p>It helps you:</p>
          <ul className="space-y-3">
            {helps.map((h, i) => (
              <li key={i} className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          <div className="pt-4 space-y-2 text-charcoal-black font-medium">
            <p>You still hear from God.</p>
            <p>You still preach the Word.</p>
            <p className="text-accent text-xl font-bold pt-2">This system simply helps you do it better.</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   §3 — FEATURES ("Your Ministry Operating System")
   ══════════════════════════════════════════════════════════ */
function FeaturesSection() {
  const { ref, isInView } = useSection();

  const pillars = [
    {
      emoji: "🧠",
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
      emoji: "🎙️",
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
      emoji: "🛡️",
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
    <section id="features" ref={ref} className="py-32 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-6">
          <h2 className="text-5xl md:text-6xl font-bold text-warm-white mb-4">
            Your Ministry <span className="text-accent">Operating System</span>
          </h2>
          <p className="text-xl text-warm-white/50 max-w-3xl mx-auto">
            Everything you need to study, prepare, and grow — all in one place.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-16">
          {pillars.map((p, pi) => (
            <motion.div key={pi} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: pi * 0.15 }}
              className="group bg-medium-grey border border-accent/20 p-8 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
              <span className="text-4xl mb-4 block">{p.emoji}</span>
              <h3 className="text-2xl font-bold text-warm-white mb-3">{p.title}</h3>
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

/* ══════════════════════════════════════════════════════════
   §4 — HOW IT WORKS ("From Burden to Pulpit")
   ══════════════════════════════════════════════════════════ */
function HowItWorksSection() {
  const { ref, isInView } = useSection();
  const steps = [
    { number: "01", title: "Upload Your Voice", desc: "Share past sermons, outlines, or notes. The system learns your structure, tone, and patterns." },
    { number: "02", title: "Start With a Burden", desc: "Begin with a scripture, topic, idea, or message burden." },
    { number: "03", title: "Build and Refine", desc: "Develop your message with structured guidance and refinement tools." },
    { number: "04", title: "Preach With Confidence", desc: "Finalize your message and step into the pulpit prepared and clear." },
  ];

  return (
    <section ref={ref} className="py-32 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-warm-white mb-4">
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

/* ══════════════════════════════════════════════════════════
   §5 — VICTORY SPOTLIGHT
   ══════════════════════════════════════════════════════════ */
function VictorySpotlight() {
  const { ref, isInView } = useSection();
  const points = [
    "Identify spiritual patterns",
    "Track struggles and growth",
    "Receive scripture-based direction",
    "Build consistency in your walk with God",
  ];

  return (
    <section ref={ref} className="py-32 bg-warm-white relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.7 }} className="space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold text-charcoal-black leading-tight">
              More Than Study — <span className="text-accent">Walk In Victory</span>
            </h2>
            <div className="space-y-2 text-lg text-charcoal-black/80 leading-relaxed">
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
            <div className="pt-4 space-y-1 text-charcoal-black/60">
              <p>No generic advice.</p>
              <p>No opinions.</p>
              <p className="text-accent font-bold text-lg pt-1">Just truth applied to your life.</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.2 }}
            className="relative mx-auto w-full max-w-sm">
            <div className="aspect-square rounded-[2rem] luxury-gradient flex items-center justify-center gold-border-glow">
              <Shield className="w-24 h-24 text-charcoal-black/60" />
            </div>
            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-charcoal-black rounded-2xl flex items-center justify-center border border-accent/30">
              <BarChart3 className="w-10 h-10 text-accent" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   §6 — WHO IT'S FOR
   ══════════════════════════════════════════════════════════ */
function WhoSection() {
  const { ref, isInView } = useSection();
  const ministerBenefits = [
    "Structured sermon development",
    "Voice-aware message refinement",
    "Apostolic doctrine alignment",
    "Faster, clearer preparation",
  ];
  const believerBenefits = [
    "Deep Bible study tools",
    "Personal spiritual growth tracking",
    "Victory-focused guidance",
    "Notes and learning workspace",
  ];

  return (
    <section id="who" ref={ref} className="py-32 bg-medium-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-warm-white">
            Built for Ministers. <span className="text-accent">Powerful for Believers.</span>
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          <motion.div initial={{ opacity: 0, x: -50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8 }} className="space-y-8">
            <h3 className="text-3xl font-bold text-warm-white flex items-center gap-3">
              <Mic2 className="w-7 h-7 text-accent" /> For Ministers
            </h3>
            <div className="space-y-4">
              {ministerBenefits.map((b, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 + i * 0.1 }}
                  className="flex items-start gap-4">
                  <CheckCircle className="w-6 h-6 text-accent flex-shrink-0 mt-1" />
                  <span className="text-lg text-warm-white">{b}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 50 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }} className="space-y-8">
            <h3 className="text-3xl font-bold text-warm-white flex items-center gap-3">
              <Heart className="w-7 h-7 text-accent" /> For Believers
            </h3>
            <div className="space-y-4">
              {believerBenefits.map((b, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, delay: 0.4 + i * 0.1 }}
                  className="flex items-start gap-4">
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

/* ══════════════════════════════════════════════════════════
   §7 — TESTIMONIALS
   ══════════════════════════════════════════════════════════ */
function TestimonialsSection() {
  const { ref, isInView } = useSection();
  const testimonials = [
    { quote: "This helped me build a complete message with structure and clarity faster than I ever have — and it still sounded like me.", type: "Minister", name: "Pastor D. Williams" },
    { quote: "The study tools alone changed how I read the Bible. Everything is in one place.", type: "Bible Student", name: "Sister T. Davis" },
  ];

  return (
    <section ref={ref} className="py-32 bg-deep-graphite relative overflow-hidden">
      <div className="absolute top-20 right-20 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-20 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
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

/* ══════════════════════════════════════════════════════════
   §8 — PRICING
   ══════════════════════════════════════════════════════════ */
function PricingSection() {
  const { ref, isInView } = useSection();
  return (
    <section id="pricing" ref={ref} className="py-32 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-charcoal-black mb-4">
            Simple Pricing. <span className="text-accent">Real Value.</span>
          </h2>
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
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Unlimited sermon assistance</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Full editor and tools</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Topic and illustration builder</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Message refinement features</li>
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
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Voice-aware building tools</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Knowledge base and voice profile</li>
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

/* ══════════════════════════════════════════════════════════
   §9 — FINAL CTA
   ══════════════════════════════════════════════════════════ */
function FinalCTASection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="relative py-40 bg-deep-graphite overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal-black/90 via-charcoal-black/85 to-charcoal-black/90" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }} className="text-center space-y-12">
          <motion.div initial={{ scaleX: 0 }} animate={isInView ? { scaleX: 1 } : {}} transition={{ duration: 1, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto max-w-xs" />
          <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold text-warm-white leading-tight max-w-5xl mx-auto">
            Ready to Strengthen{" "}
            <span className="text-accent gold-glow">Your Ministry?</span>
          </h2>
          <p className="text-xl text-warm-white/70 max-w-2xl mx-auto">
            Join ministers and believers who are studying deeper, preaching with clarity, and growing intentionally.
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
