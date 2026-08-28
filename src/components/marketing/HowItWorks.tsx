import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { Lightbulb, Compass, Layers, Mic, ArrowRight, CheckCircle, X as XIcon } from "lucide-react";
import InlineCTA from "./InlineCTA";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

const steps = [
  {
    number: "01",
    icon: Lightbulb,
    title: "Start With What You Have",
    short: "Begin with a burden, scripture, topic, or thought.",
    detail: "You don't need a finished idea. Just start with what God has already given you.",
  },
  {
    number: "02",
    icon: Compass,
    title: "Clarify Direction",
    short: "The system helps you identify direction, structure, and flow.",
    detail: "Understand what you're building and where it's going.",
  },
  {
    number: "03",
    icon: Layers,
    title: "Build and Refine",
    short: "Develop your message or study with structure, depth, and clarity.",
    detail: "Refine your thoughts, strengthen your flow, and organize everything in one place.",
  },
  {
    number: "04",
    icon: Mic,
    title: "Preach, Teach, or Apply",
    short: "Use what you've built in real life.",
    detail: "Preach with clarity. Study with depth. Grow with consistency.",
  },
];

/**
 * Reusable "How It Works" section — used on the homepage and as a standalone page.
 * When `standalone` is true it renders a full page with the reinforcement section + CTA.
 */
export default function HowItWorks({ standalone = false }: { standalone?: boolean }) {
  const { ref, isInView } = useSection();

  return (
    <div>
      {/* ── Steps ── */}
      <section ref={ref} className="py-24 md:py-32 bg-stone-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-3">How It Works</p>
            <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-charcoal-black tracking-tight mb-4">
              A Simple Process From <span className="text-accent">Idea to Impact</span>
            </h2>
            <p className="text-charcoal-black/60 max-w-2xl mx-auto leading-relaxed">
              Whether you're preparing a message, studying scripture, or growing in your walk with God —
              the process is clear, structured, and built around you.
            </p>
          </motion.div>

          {/* Desktop: horizontal cards with connector lines */}
          <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-6">
            {/* Connector line (desktop only) */}
            <div className="hidden lg:block absolute top-[60px] left-[12%] right-[12%] h-px bg-accent/20" />

            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: 0.1 + i * 0.12 }}
                className="relative flex flex-col items-center text-center"
              >
                {/* Number badge */}
                <div className="relative z-10 w-[72px] h-[72px] luxury-gradient rounded-2xl flex items-center justify-center mb-6 shadow-lg">
                  <step.icon className="w-7 h-7 text-charcoal-black" />
                </div>

                {/* Card */}
                <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all duration-300 w-full">
                  <span className="text-accent font-bold text-xs tracking-widest">{step.number}</span>
                  <h3 className="text-charcoal-black font-bold text-base mt-2 mb-3 tracking-tight">{step.title}</h3>
                  <p className="text-charcoal-black/70 text-sm leading-relaxed mb-2">{step.short}</p>
                  <p className="text-charcoal-black/50 text-xs leading-relaxed">{step.detail}</p>
                </div>

                {/* Mobile connector arrow */}
                {i < steps.length - 1 && (
                  <div className="flex lg:hidden justify-center py-3 text-accent/40">
                    <ArrowRight className="w-5 h-5 rotate-90" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Reinforcement: Built to Work With You ── */}
      <ReinforcementSection />

      {/* ── CTA ── */}
      <div className="bg-white">
        <InlineCTA
          label="START BUILDING WITH CLARITY"
          microcopy="Begin using Ministry OS in minutes — no credit card required"
        />
      </div>
    </div>
  );
}

function ReinforcementSection() {
  const { ref, isInView } = useSection();

  return (
    <section ref={ref} className="py-24 md:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <div className="max-w-3xl mx-auto text-center mb-14">
            <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-charcoal-black tracking-tight mb-4">
              Built to Work <span className="text-accent">With You</span> — Not Replace You
            </h2>
            <p className="text-charcoal-black/60 leading-relaxed">
              Ministry OS does not replace your relationship with God.
              It supports the work you're already called to do.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-4xl mx-auto">
            {/* Does NOT */}
            <div className="bg-stone-50 border border-red-200/60 rounded-2xl p-8">
              <h3 className="text-red-600 font-bold text-sm tracking-wider mb-5">IT DOES NOT:</h3>
              <ul className="space-y-3">
                {[
                  "Seek God for you",
                  "Give you revelation",
                  "Remove the need for prayer or study",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-charcoal-black/60 text-sm">
                    <XIcon className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* DOES */}
            <div className="bg-stone-50 border border-accent/30 rounded-2xl p-8">
              <h3 className="text-accent font-bold text-sm tracking-wider mb-5">IT HELPS YOU:</h3>
              <ul className="space-y-3">
                {[
                  "Organize what you receive",
                  "Build with clarity and structure",
                  "Grow with consistency",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-charcoal-black/70 text-sm">
                    <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-center mt-10 text-charcoal-black/50 text-sm italic">
            This is assistance — not replacement.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
