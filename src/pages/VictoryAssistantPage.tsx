import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, Shield, Eye, Target, BookOpen, BarChart3, Layers, Sparkles, Heart } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import WarriorVisual from "@/components/victory/WarriorVisual";
import type { WarriorState } from "@/components/victory/WarriorVisual";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-8" style={{ fontFamily: "'Playfair Display', serif" }}>{children}</h2>;
}

function Fade({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { ref, isInView } = useSection();
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className={className}>
      {children}
    </motion.div>
  );
}

export default function VictoryAssistantPage() {
  const [heroState, setHeroState] = useState<WarriorState>("idle");

  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section
        className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden"
        onMouseEnter={() => setHeroState("engaged")}
        onMouseLeave={() => setHeroState("idle")}
      >
        <div className="absolute inset-0 bg-charcoal-black" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Victory Assistant</p>
              <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
                A Scripture-Driven System for <span className="text-accent">Real Victory</span>
              </h1>
            </motion.div>
            <div className="hidden lg:flex items-center justify-center">
              <WarriorVisual state={heroState} height="h-[480px]" opacity={0.95} brightness={1.15} scale={1.05} />
            </div>
          </div>
        </div>
      </section>

      {/* Where Your Walk Gets Real */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>This Is Where Your Walk <span className="text-accent">Gets Real</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6">Everyone faces it.</p>
              <div className="space-y-3 text-charcoal-black/70 text-base leading-relaxed mb-8">
                <p>Patterns that repeat.</p>
                <p>Struggles that don't seem to go away.</p>
                <p>Moments where you know what's right — but still fall short.</p>
              </div>
              <p className="text-base text-charcoal-black/80 mb-6">The problem isn't always a lack of desire. It's a lack of:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                {[
                  { icon: Eye, label: "Clarity" },
                  { icon: Target, label: "Direction" },
                  { icon: Layers, label: "Structure" },
                ].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/20 rounded-lg p-6 text-center">
                    <item.icon className="w-7 h-7 text-accent mx-auto mb-3" />
                    <p className="text-sm font-bold text-charcoal-black/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-charcoal-black/70 text-base">Most people are trying to fight spiritual battles without a system.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Not Motivation */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>This Is Not <span className="text-accent">Motivation</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">The Victory Assistant is not here to hype you up.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-8">
                <div className="bg-red-950/30 border border-red-500/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-red-400 mb-5">It's not:</h3>
                  <ul className="space-y-3">
                    {["Surface encouragement", "Emotional reassurance", "Generic advice"].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-warm-white/80 text-base">
                        <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-accent mb-5">It is built on one thing:</h3>
                  <p className="text-accent font-bold text-2xl mb-3">Truth.</p>
                  <p className="text-warm-white/70 text-base">Applied directly to your life.</p>
                </div>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Understand What You're Facing */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Understand What You're <span className="text-accent">Facing</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">You can't overcome what you don't understand. The Victory Assistant helps you:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                {[
                  "Identify patterns in your life",
                  "Recognize cycles you may not see",
                  "Understand what's happening beneath the surface",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>
              <div className="bg-charcoal-black/5 rounded-lg p-8">
                <p className="text-charcoal-black/70 text-base mb-2">Because most struggles are not random.</p>
                <p className="text-accent font-bold text-lg">They follow patterns.</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* From Reaction to Direction */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>From Reaction to <span className="text-accent">Direction</span></Heading>
              <p className="text-base text-warm-white/70 mb-4">Most people live reactively.</p>
              <p className="text-warm-white/50 text-base mb-8">Something happens → you respond → repeat.</p>
              <p className="text-base text-warm-white/70 mb-6">The Victory Assistant shifts you into direction. It helps you:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { icon: Eye, label: "Pause and assess" },
                  { icon: Target, label: "Understand the root" },
                  { icon: BookOpen, label: "Apply truth intentionally" },
                  { icon: ArrowRight, label: "Move forward with clarity" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                    <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-warm-white/80 text-sm font-medium">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Scripture-Based Response */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Scripture-Based <span className="text-accent">Response</span></Heading>
              <div className="space-y-2 text-charcoal-black/60 text-base mb-8">
                <p>Not opinions. Not feelings. Not guesses.</p>
              </div>
              <p className="text-accent font-bold text-lg mb-8">Every pathway is built on scripture.</p>
              <p className="text-base text-charcoal-black/80 mb-6">You receive:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                {[
                  "Relevant biblical direction",
                  "Targeted truth for your situation",
                  "Structured steps to apply what you know",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Because victory comes from truth — lived out.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Build Your Pathway */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Build Your Pathway to <span className="text-accent">Victory</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">You don't just get advice. You build a plan. The system helps you:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
                {[
                  { icon: Layers, label: "Create intentional steps" },
                  { icon: BookOpen, label: "Apply truth daily" },
                  { icon: BarChart3, label: "Track your progress" },
                  { icon: Shield, label: "Stay consistent" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                    <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-warm-white/80 text-sm font-medium">{item.label}</span>
                  </div>
                ))}
              </div>
              <div className="bg-medium-grey border border-accent/20 rounded-lg p-8 text-center">
                <p className="text-warm-white/50 text-base mb-2">This turns: "I know what to do"</p>
                <p className="text-accent font-bold text-lg">into: "I'm actually doing it"</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Track Your Battles */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Track Your <span className="text-accent">Battles</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">Your growth should not feel random. With the Victory Assistant, you can:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  "Track struggles over time",
                  "See recurring patterns",
                  "Recognize progress",
                  "Identify areas that need attention",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">What was once unclear becomes visible.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Real Change + Transformation */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <Fade>
            <div className="text-warm-white text-center">
              <Heading>Real Change Happens <span className="text-accent">Over Time</span></Heading>
              <p className="text-base text-warm-white/70 mb-6">Victory is not a moment. It's a process.</p>
              <p className="text-base text-warm-white/60 mb-6">This system helps you stay consistent, stay focused, and stay grounded in truth.</p>
              <p className="text-base text-warm-white/50 mb-8">Even when emotions shift, pressure increases, and challenges arise.</p>

              <div className="border-t border-warm-white/10 pt-12 mt-12">
                <Heading>This Is About <span className="text-accent">Transformation</span></Heading>
                <div className="space-y-2 text-warm-white/50 text-base mb-6">
                  <p>Not temporary relief.</p>
                  <p>Not emotional highs.</p>
                  <p>Not surface-level change.</p>
                </div>
                <p className="text-warm-white/70 text-base mb-4">The goal is a life that is:</p>
                <div className="flex flex-wrap justify-center gap-3 mb-8">
                  {["Consistent", "Grounded", "Strengthened", "Aligned with truth"].map((item, i) => (
                    <span key={i} className="bg-accent/10 text-accent font-semibold text-sm px-4 py-2 rounded-full">{item}</span>
                  ))}
                </div>
                <p className="text-accent font-bold text-lg">A life where patterns are broken and new ones are built.</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* What You'll Experience + For You If + Real Goal */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>What You'll <span className="text-accent">Experience</span></Heading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-14">
                {[
                  "Clarity in your struggles",
                  "Direction in your decisions",
                  "Consistency in your growth",
                  "Strength in your walk with God",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>

              <Heading>This Is For You <span className="text-accent">If…</span></Heading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-14">
                {[
                  "You're tired of repeating the same cycles",
                  "You want real direction — not just encouragement",
                  "You want to understand what you're dealing with",
                  "You're ready to apply truth consistently",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-charcoal-black/5 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>

              <Heading>The Real <span className="text-accent">Goal</span></Heading>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { before: "Not just to feel better.", after: "But to become stronger." },
                  { before: "Not just to escape struggles.", after: "But to overcome them." },
                  { before: "Not just to manage life.", after: "But to live with clarity, strength, and consistency." },
                ].map((item, i) => (
                  <div key={i} className="bg-charcoal-black/5 rounded-lg p-6">
                    <p className="text-charcoal-black/50 text-sm mb-2">{item.before}</p>
                    <p className="text-accent font-bold text-base">{item.after}</p>
                  </div>
                ))}
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-dark-grey">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Start Building Real <span className="text-accent">Victory</span>
            </h2>
            <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">Step into a system designed to help you walk in truth and overcome with clarity.</p>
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
