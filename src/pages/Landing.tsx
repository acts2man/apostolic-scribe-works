import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Mic2, Anchor, ArrowRight, CheckCircle,
  Search, Languages, Layers, Ungroup,
  PenLine, AudioLines, GitFork, BarChart3, HandHeart,
  FolderOpen, Zap, PenSquare, Archive, Upload, Ear, MessageSquare, TrendingUp
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import InlineCTA from "@/components/marketing/InlineCTA";
import HowItWorks from "@/components/marketing/HowItWorks";
import LiveDemoSection from "@/components/marketing/LiveDemoSection";
import heroAuditorium from "@/assets/hero-modern-auditorium.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgSermonPrep from "@/assets/img-sermon-prep.jpg";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgMinisterStudying from "@/assets/img-minister-studying.jpg";
import imgArmorOfGod from "@/assets/img-armor-of-god.jpg";
import imgGroupStudy from "@/assets/img-group-study.jpg";
import WarriorVisual from "@/components/victory/WarriorVisual";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold leading-tight tracking-tight mb-6">{children}</h2>;
}

/* Two-column section helper */
function TwoCol({ bg = "white", reverse = false, image, imageAlt, title, children }: {
  bg?: "white" | "gray"; reverse?: boolean; image: string; imageAlt: string; title: React.ReactNode; children: React.ReactNode;
}) {
  const { ref, isInView } = useSection();
  const imgBlock = (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.15 }}>
      <div className="rounded-2xl overflow-hidden shadow-elevated">
        <img src={image} alt={imageAlt} className="w-full h-[420px] object-cover" loading="lazy" />
      </div>
    </motion.div>
  );
  return (
    <section ref={ref} className={`py-24 md:py-32 ${bg === "gray" ? "bg-stone-50" : "bg-white"}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        {/* Mobile: title → image → content */}
        <div className="flex flex-col gap-8 lg:hidden">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-charcoal-black">
            {title}
          </motion.div>
          {imgBlock}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 }} className="text-charcoal-black">
            {children}
          </motion.div>
        </div>
        {/* Desktop: two-column */}
        <div className="hidden lg:grid grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
            className={`text-charcoal-black ${reverse ? "lg:order-2" : ""}`}>
            {title}
            {children}
          </motion.div>
          <div className={reverse ? "lg:order-1" : ""}>
            {imgBlock}
          </div>
        </div>
      </div>
    </section>
  );
}

const Landing = () => {
  return (
    <div className="min-h-screen bg-white">
      <SiteNav />
      <HeroSection />

      {/* §1 Welcome — image RIGHT */}
      <TwoCol image={imgBibleStudy} imageAlt="Bible study with notepad and glasses"
        title={<SectionTitle>Welcome to <span className="text-accent">Ministry OS</span></SectionTitle>}>
        <p className="text-lg font-medium text-charcoal-black mb-4">
          This is not just a tool. This is a system designed to help you build, grow, and walk in truth with clarity.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Ministry has always used tools. There was a time when it was concordances, lexicons, and stacks of books.
          Then came digital Bible apps, search engines, and online resources. Each generation found ways to study more effectively —
          and each advancement brought new clarity to the work of preparation.
        </p>
        <p className="text-accent font-bold text-lg mb-4">This is the next step forward.</p>
        <p className="text-charcoal-black/60 leading-relaxed mb-2">
          Not replacing revelation. Not replacing prayer. Not replacing the call to preach.
        </p>
        <p className="font-semibold text-charcoal-black text-lg">
          But assisting you in doing it with greater clarity, structure, and depth.
        </p>
      </TwoCol>

      {/* Early CTA */}
      <InlineCTA variant="secondary" label="EXPLORE FEATURES" to="/features" secondary={{ label: "SEE HOW IT WORKS", to: "/features" }} microcopy="No credit card required" />

      {/* §2 Not AI — image LEFT */}
      <TwoCol bg="gray" reverse image={imgMinisterStudying} imageAlt="Minister studying at desk"
        title={<SectionTitle>This Is Not <span className="text-accent">Preaching For You</span></SectionTitle>}>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Let's be clear. This platform does not replace your relationship with God. It does not generate inspiration.
          It does not remove the need for prayer, study, or obedience. The burden to preach still comes from God.
          The revelation still comes through prayer and study. The anointing is still the Holy Ghost.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-4">What it does is help you:</p>
        <div className="space-y-3 mb-6">
          {[
            { icon: FolderOpen, label: "Organize what God gives you" },
            { icon: Layers, label: "Structure what you are building" },
            { icon: Search, label: "Access deeper study tools instantly" },
            { icon: AudioLines, label: "Refine your voice and delivery" },
            { icon: Zap, label: "Apply truth to your life consistently" },
          ].map((c, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <c.icon className="w-4 h-4 text-accent" />
              </div>
              <span className="text-charcoal-black/80 text-sm font-medium">{c.label}</span>
            </div>
          ))}
        </div>
        <p className="text-charcoal-black/60 mb-1">This is not a replacement.</p>
        <p className="text-accent font-bold text-lg">It is an assistant.</p>
      </TwoCol>

      {/* §3 Core Systems */}
      <CoreSystemsSection />

      {/* §3b Live Demo */}
      <LiveDemoSection />

      {/* §4 Who — Ministers & Believers */}
      <WhoSection />

      {/* §5 Study Engine — image RIGHT */}
      <TwoCol image={imgGroupStudy} imageAlt="Group Bible study"
        title={<SectionTitle>The Study <span className="text-accent">Engine</span></SectionTitle>}>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This is more than reading scripture. This is understanding it. The Study Engine gives you structured tools
          to break down passages, explore original language, and see connections across the Bible that traditional reading misses.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-4">Study with:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {[
            { icon: Layers, text: "Context and structure" },
            { icon: Languages, text: "Greek and Hebrew insights" },
            { icon: Search, text: "Cross-referenced connections" },
            { icon: Ungroup, text: "Revelation-focused interpretation" },
            { icon: BookOpen, text: "Formation-based understanding" },
          ].map((c, i) => (
            <div key={i} className="flex items-center gap-3 bg-stone-50 border border-stone-200 rounded-xl p-3">
              <c.icon className="w-4 h-4 text-accent flex-shrink-0" />
              <span className="text-charcoal-black/70 text-sm">{c.text}</span>
            </div>
          ))}
        </div>
        <p className="text-charcoal-black/60 mb-1">Not just what the text says —</p>
        <p className="text-accent font-bold">but what God is revealing, producing, and forming.</p>
      </TwoCol>

      {/* Mid-page CTA */}
      <InlineCTA label="START USING MINISTRY OS" microcopy="Start free in seconds" />

      {/* §6 How It Works */}
      <HowItWorks />

      {/* §7 Transformation */}
      <TransformationSection />

      {/* Pre-footer CTA */}
      <InlineCTA label="START GROWING WITH INTENTION" microcopy="Access immediately — no credit card required" />

      {/* §8 Final CTA */}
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
        <div className="absolute inset-0 bg-charcoal-black/60" />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-black/30 via-transparent to-charcoal-black/70" />
      </div>
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="space-y-6 max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-warm-white leading-tight tracking-tight">
            Study <span className="text-accent">Deeper.</span> Preach <span className="text-accent">Clearer.</span> Grow <span className="text-accent">Stronger.</span>
          </h1>
          <p className="text-base md:text-lg text-warm-white/70 max-w-2xl mx-auto leading-relaxed">
            The complete ministry and spiritual growth operating system — designed to assist your study, refine your voice, and strengthen your walk with God.
          </p>
          <p className="text-sm text-warm-white/50 italic max-w-xl mx-auto">
            The software assists in preparation. You seek God. You preach the Word. God moves.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Link to="/features">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group px-6 py-3 border-2 border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black flex items-center gap-2">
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

/* ═══ CORE SYSTEMS ═══ */
function CoreSystemsSection() {
  const { ref, isInView } = useSection();

  const sermonCards = [
    { icon: PenSquare, label: "Start with a Burden", desc: "Scripture, topic, or idea" },
    { icon: Layers, label: "Develop Message", desc: "Foundation to altar call" },
    { icon: PenLine, label: "Refine Tone", desc: "Direction and delivery" },
    { icon: Archive, label: "Store & Revisit", desc: "Everything you build" },
  ];

  const voiceCards = [
    { icon: Upload, label: "Upload Messages", desc: "Past sermons and teachings" },
    { icon: Ear, label: "System Learns", desc: "Your cadence, tone, structure" },
    { icon: MessageSquare, label: "Build Messages", desc: "Aligned to your natural flow" },
    { icon: TrendingUp, label: "Identify Strengths", desc: "And areas for growth" },
  ];

  return (
    <section ref={ref} className="py-24 md:py-32 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-20">
          <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-warm-white tracking-tight mb-4">
            The Complete <span className="text-accent">Ministry System</span>
          </h2>
          <p className="text-warm-white/50 max-w-2xl mx-auto leading-relaxed">
            Everything is built around three core systems — each designed to work together so your study, preparation, and growth are fully connected.
          </p>
        </motion.div>

        <div className="space-y-24">
          {/* Sermon Engine — text left, cards right */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.1 }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                    <Mic2 className="w-6 h-6 text-accent" />
                  </div>
                  <h3 className="text-2xl font-bold text-warm-white">Sermon Development Engine</h3>
                </div>
                <p className="text-warm-white/60 text-lg leading-relaxed">Build messages with clarity and structure.</p>
                <p className="text-warm-white/50 leading-relaxed">
                  Whether you start with a burden on your heart, a specific scripture, or a topic you've been studying,
                  the Sermon Development Engine helps you move from idea to fully structured message. Every step — from
                  foundation to altar call — is guided, organized, and built around your intent.
                </p>
                <p className="text-accent font-bold">It's about helping you build them better.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {sermonCards.map((c, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.3 + i * 0.1 }}
                    className="bg-medium-grey border border-accent/20 rounded-xl p-5 transition-all duration-300 hover:border-accent hover:-translate-y-1">
                    <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center mb-3">
                      <c.icon className="w-4 h-4 text-accent" />
                    </div>
                    <p className="text-warm-white font-bold text-sm mb-1">{c.label}</p>
                    <p className="text-warm-white/40 text-xs leading-relaxed">{c.desc}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Voice — cards left, text right */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
              <div className="grid grid-cols-2 gap-4 order-2 lg:order-1">
                {voiceCards.map((c, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.3 + i * 0.1 }}
                    className="bg-medium-grey border border-accent/20 rounded-xl p-5 transition-all duration-300 hover:border-accent hover:-translate-y-1">
                    <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center mb-3">
                      <c.icon className="w-4 h-4 text-accent" />
                    </div>
                    <p className="text-warm-white font-bold text-sm mb-1">{c.label}</p>
                    <p className="text-warm-white/40 text-xs leading-relaxed">{c.desc}</p>
                  </motion.div>
                ))}
              </div>
              <div className="space-y-5 order-1 lg:order-2">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                    <AudioLines className="w-6 h-6 text-accent" />
                  </div>
                  <h3 className="text-2xl font-bold text-warm-white">Voice Intelligence System</h3>
                </div>
                <p className="text-warm-white/60 text-lg leading-relaxed">Sound like you — not a template.</p>
                <p className="text-warm-white/50 leading-relaxed">
                  Upload your past sermons and teachings and the system learns your cadence, tone, and structure.
                  Over time, it builds a profile of your natural voice so that every message you create aligns with
                  how you actually think and preach — not a generic output.
                </p>
                <p className="text-accent font-bold">You don't lose your voice. You sharpen it.</p>
              </div>
            </div>
          </motion.div>

          {/* Victory — text left, warrior right */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.3 }}>
            <div className="bg-medium-grey border-2 border-accent rounded-2xl p-8 md:p-12 gold-border-glow">
              {/* Mobile: title → warrior → content */}
              <div className="flex flex-col gap-6 lg:hidden">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 luxury-gradient rounded-xl flex items-center justify-center">
                    <Anchor className="w-6 h-6 text-charcoal-black" />
                  </div>
                  <h3 className="text-2xl font-bold text-warm-white">Victory Assistant</h3>
                </div>
                <div className="flex items-center justify-center">
                  <WarriorVisual state="engaged" height="h-[300px]" opacity={0.95} brightness={1.15} scale={1.05} />
                </div>
                <div className="space-y-5">
                  <p className="text-warm-white/60 text-lg leading-relaxed">This is where transformation happens.</p>
                  <p className="text-warm-white/50 leading-relaxed">
                    Everyone faces patterns, cycles, and struggles that don't seem to go away. The Victory Assistant
                    helps you identify what you're dealing with, understand why it keeps happening, and apply scripture
                    directly to your situation — not with generic advice, but with targeted, truth-based direction.
                  </p>
                  <ul className="space-y-3">
                    {["Track real spiritual battles", "Identify patterns and cycles", "Receive scripture-based direction", "Build personalized pathways to victory"].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-warm-white/70">
                        <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4 border-t border-accent/30">
                    <p className="text-warm-white/60 italic">Because what you preach matters —</p>
                    <p className="text-accent font-bold text-lg">but who you become matters more.</p>
                  </div>
                </div>
              </div>
              {/* Desktop: two-column */}
              <div className="hidden lg:grid grid-cols-2 gap-14 items-center">
                <div className="space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 luxury-gradient rounded-xl flex items-center justify-center">
                      <Anchor className="w-6 h-6 text-charcoal-black" />
                    </div>
                    <h3 className="text-2xl font-bold text-warm-white">Victory Assistant</h3>
                  </div>
                  <p className="text-warm-white/60 text-lg leading-relaxed">This is where transformation happens.</p>
                  <p className="text-warm-white/50 leading-relaxed">
                    Everyone faces patterns, cycles, and struggles that don't seem to go away. The Victory Assistant
                    helps you identify what you're dealing with, understand why it keeps happening, and apply scripture
                    directly to your situation — not with generic advice, but with targeted, truth-based direction.
                  </p>
                  <ul className="space-y-3">
                    {["Track real spiritual battles", "Identify patterns and cycles", "Receive scripture-based direction", "Build personalized pathways to victory"].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-warm-white/70">
                        <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4 border-t border-accent/30">
                    <p className="text-warm-white/60 italic">Because what you preach matters —</p>
                    <p className="text-accent font-bold text-lg">but who you become matters more.</p>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <WarriorVisual state="engaged" height="h-[420px]" opacity={0.95} brightness={1.15} scale={1.05} />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ WHO ═══ */
function WhoSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 md:py-32 bg-stone-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-4">
          <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-charcoal-black tracking-tight">
            Built for Ministers <span className="text-accent">and Believers</span>
          </h2>
          <p className="text-charcoal-black/60 mt-4 max-w-2xl mx-auto leading-relaxed">
            Whether you're preaching from a pulpit or growing in your personal walk with God — this system was built for you.
            It adapts to your needs, your level, and your calling.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-14">
          {[
            {
              icon: Mic2, title: "For Ministers", link: "/for-ministers",
              items: ["Develop sermons with structure and clarity", "Strengthen your delivery and voice", "Access deep study tools instantly", "Build messages that move people to response"],
              desc: "Whether you're a seasoned pastor or a young minister stepping into your first pulpit assignment, this platform meets you where you are and helps you prepare with excellence.",
            },
            {
              icon: HandHeart, title: "For Believers", link: "/for-believers",
              items: ["Study scripture with depth and understanding", "Grow in spiritual discipline and consistency", "Track struggles and build real victory", "Strengthen your relationship with God daily"],
              desc: "Not everyone is called to preach, but everyone is called to grow. This platform gives you the tools to study intentionally, apply truth consistently, and build a walk with God that transforms your life.",
            },
          ].map((col, ci) => (
            <motion.div key={ci} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: ci * 0.15 }}
              className="bg-white border border-stone-200 rounded-2xl p-8 shadow-card hover:shadow-elevated transition-all duration-300">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 bg-accent/10 rounded-2xl flex items-center justify-center">
                  <col.icon className="w-7 h-7 text-accent" />
                </div>
                <h3 className="text-2xl font-bold text-charcoal-black">{col.title}</h3>
              </div>
              <p className="text-charcoal-black/60 leading-relaxed mb-6">{col.desc}</p>
              <div className="space-y-3 mb-6">
                {col.items.map((b, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-charcoal-black/80 text-sm">{b}</span>
                  </div>
                ))}
              </div>
              <Link to={col.link} className="text-accent font-semibold text-sm tracking-wider inline-flex items-center gap-2 hover:gap-3 transition-all duration-300">
                LEARN MORE <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ HOW IT WORKS (uses shared component) ═══ */

/* ═══ TRANSFORMATION ═══ */
function TransformationSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 md:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        {/* Mobile: title → image → content */}
        <div className="flex flex-col gap-8 lg:hidden">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
            <SectionTitle>This Is About <span className="text-accent">Transformation</span></SectionTitle>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.15 }}>
            <div className="rounded-2xl overflow-hidden shadow-elevated">
              <img src={imgArmorOfGod} alt="Spiritual armor" className="w-full h-[420px] object-cover" loading="lazy" />
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 }} className="text-charcoal-black">
            <p className="text-charcoal-black/70 leading-relaxed mb-4">
              This platform is not built to help you produce more content. It's built to help you grow deeper,
              build stronger, walk clearer, and live transformed. The goal is not just better sermons or more notes —
              the goal is a life that reflects the nature of God.
            </p>
            <p className="text-charcoal-black/80 font-medium mb-6">The real goal is:</p>
            <div className="space-y-3">
              {["Stronger ministers", "Grounded believers", "Lives that reflect the nature of God"].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
                  <span className="text-charcoal-black/80 text-lg">{item}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
        {/* Desktop: two-column */}
        <div className="hidden lg:grid grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
            <SectionTitle>This Is About <span className="text-accent">Transformation</span></SectionTitle>
            <p className="text-charcoal-black/70 leading-relaxed mb-4">
              This platform is not built to help you produce more content. It's built to help you grow deeper,
              build stronger, walk clearer, and live transformed. The goal is not just better sermons or more notes —
              the goal is a life that reflects the nature of God.
            </p>
            <p className="text-charcoal-black/80 font-medium mb-6">The real goal is:</p>
            <div className="space-y-3">
              {["Stronger ministers", "Grounded believers", "Lives that reflect the nature of God"].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
                  <span className="text-charcoal-black/80 text-lg">{item}</span>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.15 }}>
            <div className="rounded-2xl overflow-hidden shadow-elevated">
              <img src={imgArmorOfGod} alt="Spiritual armor" className="w-full h-[420px] object-cover" loading="lazy" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ FINAL CTA ═══ */
function FinalCTASection() {
  return (
    <section className="py-24 md:py-32 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
          <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-warm-white tracking-tight mb-4">
            Ready to Step Into a Better Way to <span className="text-accent">Study, Build, and Grow?</span>
          </h2>
          <p className="text-warm-white/60 max-w-2xl mx-auto mb-12 leading-relaxed">Start using Ministry OS today.</p>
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
