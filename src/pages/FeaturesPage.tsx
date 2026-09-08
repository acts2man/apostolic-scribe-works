import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, BookOpen, Mic, Brain, Anchor, Ungroup, PenLine, Layers, Waypoints, Eye, BarChart3, FileText, HandHeart, Zap, Search, Languages } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import InlineCTA from "@/components/marketing/InlineCTA";
import imgSermonPrep from "@/assets/img-sermon-prep.jpg";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgArmorOfGod from "@/assets/img-armor-of-god.jpg";
import imgGroupStudy from "@/assets/img-group-study.jpg";
import imgMinisterStudying from "@/assets/img-minister-studying.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold leading-tight tracking-tight mb-6">{children}</h2>;
}

function TwoCol({ bg = "white", reverse = false, image, imageAlt, children }: {
  bg?: "white" | "gray"; reverse?: boolean; image: string; imageAlt: string; children: React.ReactNode;
}) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-24 md:py-32 ${bg === "gray" ? "bg-stone-50" : "bg-white"}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
            className={`text-charcoal-black ${reverse ? "lg:order-2" : ""}`}>
            {children}
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.15 }}
            className={reverse ? "lg:order-1" : ""}>
            <div className="rounded-2xl overflow-hidden shadow-elevated">
              <img src={image} alt={imageAlt} className="w-full h-[420px] object-cover" loading="lazy" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ icon: Icon, title, desc }: { icon: React.ElementType; title: string; desc: string }) {
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all duration-300">
      <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-accent" />
      </div>
      <p className="text-charcoal-black font-bold text-sm mb-2">{title}</p>
      <p className="text-charcoal-black/50 text-xs leading-relaxed">{desc}</p>
    </div>
  );
}

export default function FeaturesPage() {
  return (
    <div className="mos-subpage min-h-screen bg-white">
      <SiteNav />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative pt-36 pb-32 md:pt-44 md:pb-40 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Features</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5 tracking-tight">
              Everything You Need in <span className="text-accent">One System</span>
            </h1>
            <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">
              Study, build, grow, and walk in truth — fully integrated, completely connected.
            </p>
          </motion.div>
        </div>
      </section>

      {/* §1 Complete System — image right */}
      <TwoCol image={imgBibleStudy} imageAlt="Bible study workspace">
        <SectionTitle>A Complete <span className="text-accent">Ministry System</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Ministry OS is not a collection of disconnected tools. It is a fully integrated system where every feature connects —
          your study flows into your preparation, your preparation flows into your delivery, and your growth is tracked
          across the entire journey.
        </p>
        <div className="space-y-3 mb-4">
          {[
            { icon: BookOpen, label: "Study scripture with depth" },
            { icon: Layers, label: "Build messages with clarity" },
            { icon: HandHeart, label: "Grow in your personal walk" },
            { icon: Waypoints, label: "Apply truth consistently" },
          ].map((c, i) => (
            <div key={i} className="flex items-center gap-3 bg-stone-50 border border-stone-200 rounded-xl p-3">
              <c.icon className="w-4 h-4 text-accent flex-shrink-0" />
              <span className="text-charcoal-black/80 text-sm font-medium">{c.label}</span>
            </div>
          ))}
        </div>
        <p className="text-accent font-bold text-lg">Every feature is connected.</p>
      </TwoCol>

      {/* Early CTA */}
      <InlineCTA variant="secondary" label="GET STARTED FREE" secondary={{ label: "VIEW ALL TOOLS", to: "/features" }} microcopy="No credit card required" />

      {/* §2 Sermon Development — image left */}
      <TwoCol bg="gray" reverse image={imgSermonPrep} imageAlt="Sermon preparation">
        <SectionTitle>Sermon Development <span className="text-accent">Engine</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Build messages with clarity, structure, and purpose. Start from a burden, a scripture, a topic, or a previous message.
          Develop clear message flow, structured progression, strong transitions, and intentional buildup — from opening to altar call.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This is not about generating sermons. It's about building them better. Every tool in the engine is designed to preserve
          the authenticity of what God gave you while adding the structure that makes your delivery powerful.
        </p>
        <p className="text-accent font-bold text-lg">Structure that serves your message.</p>
      </TwoCol>

      {/* §3 Revelation Engine — image right */}
      <TwoCol image={imgMinisterStudying} imageAlt="Deep study">
        <SectionTitle>Revelation <span className="text-accent">Engine</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Go beyond surface-level understanding. The Revelation Engine helps uncover the governing truth of a passage,
          the deepest spiritual tension, what God is revealing, and what the text is trying to produce.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This is not just explanation — it's revelation. The system is designed to help you see what ordinary study tools miss:
          the divine intent behind the text and the transformation God is producing through it.
        </p>
        <p className="text-accent font-bold text-lg">Not explanation. Revelation.</p>
      </TwoCol>

      {/* §4 Voice Intelligence — image left */}
      <TwoCol bg="gray" reverse image={imgPreaching} imageAlt="Preaching with authenticity">
        <SectionTitle>Voice Intelligence <span className="text-accent">System</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Your voice — refined, not replaced. Upload past sermons and teachings. The system learns your cadence,
          your structure, your flow, and your emphasis so every message you build aligns with how you naturally communicate.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          No templates. No artificial tone. Just clarity in your own voice. Over time, the system understands your preaching
          style deeply enough to help you maintain consistency while identifying areas for growth.
        </p>
        <p className="text-accent font-bold text-lg">Your voice. Sharper.</p>
      </TwoCol>

      {/* Mid-page CTA */}
      <InlineCTA label="START USING MINISTRY OS" microcopy="Start free in seconds" />

      {/* §5 Study Engine — cards grid */}
      <StudyEngineGrid />

      {/* §6 Notes System — image right */}
      <TwoCol image={imgGroupStudy} imageAlt="Study and notes">
        <SectionTitle>Notes & Highlight <span className="text-accent">System</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Capture what God gives you — in real time. Highlight key insights, save important passages, write personal notes,
          and organize everything in one place. No more lost thoughts. No more scattered notes.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-4">Notes-to-Message Workflow:</p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Turn your study into structured messages. Take your notes, highlights, and captured insights and build message outlines,
          structured flows, and full sermons — built from your understanding, not from scratch.
        </p>
        <p className="text-accent font-bold text-lg">Everything is connected.</p>
      </TwoCol>

      {/* §7 Victory + Growth — image left */}
      <TwoCol bg="gray" reverse image={imgArmorOfGod} imageAlt="Spiritual growth and victory">
        <SectionTitle>Victory Assistant & <span className="text-accent">Growth Tracking</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          A system for real spiritual growth and consistency. Identify patterns in your life, track struggles over time,
          receive scripture-based direction, and build intentional pathways forward. Not surface-level encouragement —
          truth applied to real life.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Make your spiritual growth visible. Track struggles, progress, patterns, and consistency.
          See where you are and where you're growing. Growth becomes clear when you can measure it.
        </p>
        <p className="text-accent font-bold text-lg">Truth applied. Growth visible.</p>
      </TwoCol>

      {/* Pre-footer CTA */}
      <InlineCTA label="BEGIN NOW" microcopy="Access immediately — no credit card required" />

      {/* §8 Seamless Workflow */}
      <WorkflowSection />

      {/* §9 The Difference — image right */}
      <TwoCol image={imgBibleStudy} imageAlt="Premium study tools">
        <SectionTitle>The <span className="text-accent">Difference</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Most tools give you information. Ministry OS gives you structure, clarity, direction, consistency, and transformation.
          Whether you're preparing a message, studying scripture, working through struggles, or growing in your walk with God —
          this system adapts to you.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Because scripture is not just information. It is revelation. And the tools you use to engage with it should reflect that depth.
          Everything in Ministry OS is designed to help you move from surface to substance, from knowledge to lived experience.
        </p>
        <div className="flex flex-wrap gap-3 mt-4">
          {["Structure", "Clarity", "Direction", "Consistency", "Transformation"].map((item, i) => (
            <span key={i} className="bg-accent/10 text-accent font-semibold text-sm px-4 py-2 rounded-full">{item}</span>
          ))}
        </div>
      </TwoCol>

      {/* CTA */}
      <section className="py-24 md:py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white tracking-tight mb-4">
              Start Using the Full <span className="text-accent">System</span>
            </h2>
            <p className="text-warm-white/60 max-w-2xl mx-auto mb-12">Step into a better way to study, build, and grow.</p>
            <Link to="/auth">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group inline-flex items-center gap-3 px-8 py-4 luxury-gradient text-charcoal-black text-sm tracking-widest font-bold transition-all duration-300 hover:shadow-[0_0_60px_rgba(199,167,74,0.6)]">
                GET STARTED FREE <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-2" />
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function StudyEngineGrid() {
  const { ref, isInView } = useSection();
  const modes = ["Verse Study", "Word Study", "Passage Study", "Context Study", "Theme Study", "Character Study"];
  const tools = [
    { icon: Layers, title: "Context & Structure", desc: "Understand the framework around every passage and how it fits the larger narrative." },
    { icon: Languages, title: "Greek & Hebrew", desc: "Access original language insights that reveal deeper meaning behind key words." },
    { icon: Search, title: "Cross-References", desc: "See how scripture connects across the Bible with automated cross-referencing." },
    { icon: Ungroup, title: "Revelation-Focused", desc: "Interpretation that goes beyond explanation to uncover what God is producing." },
  ];
  return (
    <section ref={ref} className="py-24 md:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="mb-14">
          <SectionTitle>Study <span className="text-accent">Engine</span></SectionTitle>
          <p className="text-charcoal-black/70 leading-relaxed max-w-3xl">
            A structured approach to understanding scripture. Multiple study modes give you the flexibility to engage with the Bible
            however you need — from individual verses to broad themes — with depth that traditional tools can't match.
          </p>
        </motion.div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-12">
          {modes.map((mode, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.1 + i * 0.05 }}
              className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-center hover:border-accent/40 transition-colors">
              <p className="text-charcoal-black font-bold text-sm">{mode}</p>
            </motion.div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tools.map((tool, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 + i * 0.08 }}>
              <FeatureCard icon={tool.icon} title={tool.title} desc={tool.desc} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkflowSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 md:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <SectionTitle>Seamless <span className="text-accent">Workflow</span></SectionTitle>
          <p className="text-charcoal-black/60 max-w-2xl mx-auto mb-12 leading-relaxed">
            Everything works together. No switching between tools. No disconnected processes. One system that takes you
            from study to delivery in a single connected flow.
          </p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            {["Study", "Capture", "Build", "Apply"].map((step, i) => (
              <div key={i} className="flex items-center gap-6">
                <div className="bg-stone-50 border border-stone-200 rounded-2xl px-8 py-5 shadow-card">
                  <p className="text-accent font-bold text-sm">{step}</p>
                </div>
                {i < 3 && <ArrowRight className="w-5 h-5 text-accent hidden md:block" />}
              </div>
            ))}
          </div>
          <p className="text-accent font-bold text-lg mt-10">One system.</p>
        </motion.div>
      </div>
    </section>
  );
}
