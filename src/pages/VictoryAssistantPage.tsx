import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, Eye, Target, BookOpen, Shield, BarChart3, Layers } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import InlineCTA from "@/components/marketing/InlineCTA";
import WarriorVisual from "@/components/victory/WarriorVisual";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import imgArmorOfGod from "@/assets/img-armor-of-god.jpg";
import imgPrayer from "@/assets/img-prayer.jpg";
import imgVictoryWorship from "@/assets/img-victory-worship.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";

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

export default function VictoryAssistantPage() {
  const [heroState, setHeroState] = useState<WarriorState>("idle");

  return (
    <div className="mos-subpage min-h-screen bg-white">
      <SiteNav />

      {/* Hero — warrior fully visible on right */}
      <section id="main-content" tabIndex={-1}
        className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden bg-charcoal-black"
        onMouseEnter={() => setHeroState("engaged")}
        onMouseLeave={() => setHeroState("idle")}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Victory Assistant</p>
              <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5 tracking-tight">
                A Scripture-Driven System for <span className="text-accent">Real Victory</span>
              </h1>
              <p className="text-warm-white/60 text-lg leading-relaxed mb-8">
                Not surface encouragement. Not generic advice. Truth applied directly to your life —
                helping you identify patterns, overcome struggles, and walk in real, consistent victory.
              </p>
              <Link to="/auth">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  className="group px-6 py-3 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center gap-2">
                  GET STARTED FREE <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </motion.button>
              </Link>
            </motion.div>
            <div className="hidden lg:flex items-center justify-center">
              <WarriorVisual state={heroState} height="h-[520px]" opacity={1} brightness={1.15} scale={1.08} />
            </div>
          </div>
        </div>
      </section>

      {/* §1 Walk Gets Real — image right */}
      <TwoCol image={imgArmorOfGod} imageAlt="Spiritual armor">
        <SectionTitle>This Is Where Your Walk <span className="text-accent">Gets Real</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Everyone faces it. Patterns that repeat. Struggles that don't seem to go away. Moments where you know what's right
          but still fall short. The problem isn't always a lack of desire — it's a lack of clarity, direction, and structure.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Most people are trying to fight spiritual battles without a system. They react emotionally, rely on temporary motivation,
          and wonder why the same cycles keep returning. The Victory Assistant was built to change that dynamic entirely.
        </p>
        <p className="text-accent font-bold text-lg">Structure replaces chaos. Direction replaces confusion.</p>
      </TwoCol>

      {/* Early CTA */}
      <InlineCTA variant="secondary" label="SEE HOW IT WORKS" to="/features" microcopy="No credit card required" />

      {/* §2 Not Motivation — image left */}
      <TwoCol bg="gray" reverse image={imgPrayer} imageAlt="Prayer and scripture">
        <SectionTitle>This Is Not <span className="text-accent">Motivation</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          The Victory Assistant is not here to hype you up. It's not surface encouragement, emotional reassurance, or generic advice.
          It is built on one thing: truth — applied directly to your life. Every pathway, every direction, every step is rooted in scripture.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This distinction matters because real victory doesn't come from feeling inspired for a moment. It comes from understanding
          what you're facing, knowing what God's Word says about it, and applying that truth consistently over time.
        </p>
        <p className="text-accent font-bold text-lg">Truth applied. Not feelings managed.</p>
      </TwoCol>

      {/* §3 Understand — image right */}
      <TwoCol image={imgBibleStudy} imageAlt="Bible study">
        <SectionTitle>Understand What You're <span className="text-accent">Facing</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          You can't overcome what you don't understand. The Victory Assistant helps you identify patterns in your life,
          recognize cycles you may not see, and understand what's actually happening beneath the surface.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Because most struggles are not random — they follow patterns. And once you can see those patterns clearly,
          you can address them intentionally rather than reactively. This is the foundation of lasting change.
        </p>
        <p className="text-accent font-bold text-lg">Patterns identified. Cycles understood.</p>
      </TwoCol>

      {/* §4 Reaction to Direction — image left */}
      <TwoCol bg="gray" reverse image={imgVictoryWorship} imageAlt="Victory worship">
        <SectionTitle>From Reaction to <span className="text-accent">Direction</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Most people live reactively. Something happens, you respond, repeat. The Victory Assistant shifts you into direction —
          helping you pause and assess, understand the root, apply truth intentionally, and move forward with clarity.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Every response you receive is built on scripture. Not opinions. Not feelings. Not guesses. Relevant biblical direction,
          targeted truth for your situation, and structured steps to apply what you know. Because victory comes from truth — lived out.
        </p>
        <p className="text-accent font-bold text-lg">Victory comes from truth — lived out.</p>
      </TwoCol>

      {/* Mid-page CTA */}
      <InlineCTA label="START BUILDING REAL VICTORY" microcopy="Start free in seconds" />

      {/* §5 Build Pathway — image right */}
      <TwoCol image={imgArmorOfGod} imageAlt="Building victory">
        <SectionTitle>Build Your Pathway to <span className="text-accent">Victory</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          You don't just get advice — you build a plan. The system helps you create intentional steps, apply truth daily,
          track your progress, and stay consistent. This turns "I know what to do" into "I'm actually doing it."
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Track struggles over time, see recurring patterns, recognize progress, and identify areas that need attention.
          What was once unclear becomes visible. Your growth should not feel random — and with this system, it won't.
        </p>
        <p className="text-accent font-bold text-lg">What was once unclear becomes visible.</p>
      </TwoCol>

      {/* §6 Transformation — image left */}
      <TwoCol bg="gray" reverse image={imgPrayer} imageAlt="Transformation">
        <SectionTitle>This Is About <span className="text-accent">Transformation</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Victory is not a moment — it's a process. This system helps you stay consistent, stay focused, and stay grounded in truth,
          even when emotions shift, pressure increases, and challenges arise. Not temporary relief. Not emotional highs.
          Not surface-level change.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          The goal is a life that is consistent, grounded, strengthened, and aligned with truth — a life where patterns are broken
          and new ones are built. Not just to feel better, but to become stronger. Not just to escape struggles, but to overcome them.
        </p>
        <p className="text-accent font-bold text-lg">Patterns broken. New ones built.</p>
      </TwoCol>

      {/* Pre-footer CTA */}
      <InlineCTA label="START WALKING IN VICTORY" microcopy="Access immediately — no credit card required" />

      {/* CTA */}
      <section className="py-24 md:py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white tracking-tight mb-4">
              Start Building Real <span className="text-accent">Victory</span>
            </h2>
            <p className="text-warm-white/60 max-w-2xl mx-auto mb-12">Step into a system designed to help you walk in truth and overcome with clarity.</p>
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
