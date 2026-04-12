import { useState, useRef } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { Mic2, BookOpen, Shield, AudioLines, ChevronRight, Sparkles, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

/* ── tab data ── */
const tabs = [
  {
    id: "sermon",
    label: "Sermon Builder",
    icon: Mic2,
    desc: "Start with a simple idea and watch it develop into a structured message.",
    preview: <SermonPreview />,
  },
  {
    id: "study",
    label: "Study Engine",
    icon: BookOpen,
    desc: "Go beyond surface-level reading and uncover deeper meaning.",
    preview: <StudyPreview />,
  },
  {
    id: "victory",
    label: "Victory Assistant",
    icon: Shield,
    desc: "Get real, scripture-based direction for real-life struggles.",
    preview: <VictoryPreview />,
  },
  {
    id: "voice",
    label: "Voice Intelligence",
    icon: AudioLines,
    desc: "Build messages that sound like you — not a template.",
    preview: <VoicePreview />,
  },
];

export default function LiveDemoSection() {
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  const current = tabs[active];

  return (
    <section ref={ref} className="py-24 md:py-32 bg-charcoal-black overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-3">See It In Action</p>
          <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-warm-white tracking-tight mb-4">
            A Glimpse Into <span className="text-accent">Kingdom OS</span>
          </h2>
          <p className="text-warm-white/50 max-w-2xl mx-auto leading-relaxed">
            See how the platform helps you study, build, and grow — with real examples.
          </p>
        </motion.div>

        {/* Tabs + Preview */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-8"
        >
          {/* LEFT — tab selector */}
          <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {tabs.map((tab, i) => {
              const isActive = i === active;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActive(i)}
                  className={`group flex items-center gap-3 rounded-xl px-4 py-3.5 text-left transition-all duration-300 flex-shrink-0 ${
                    isActive
                      ? "bg-accent/10 border border-accent/30"
                      : "border border-transparent hover:border-warm-white/10 hover:bg-warm-white/5"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                      isActive ? "bg-accent/20 text-accent" : "bg-warm-white/5 text-warm-white/40 group-hover:text-warm-white/60"
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className={`font-bold text-sm tracking-tight ${isActive ? "text-accent" : "text-warm-white/70"}`}>
                      {tab.label}
                    </p>
                    <p className="text-warm-white/30 text-[11px] leading-snug hidden lg:block">{tab.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT — preview pane */}
          <div className="relative min-h-[480px] bg-medium-grey border border-warm-white/10 rounded-2xl overflow-hidden">
            {/* Fake window chrome */}
            <div className="flex items-center gap-1.5 px-4 py-3 border-b border-warm-white/5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-400/60" />
              <span className="ml-3 text-[10px] text-warm-white/25 tracking-wider">kingdom-os.app</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.35 }}
                className="p-6"
              >
                {current.preview}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* CTA */}
        <div className="flex flex-col items-center gap-4 pt-16">
          <p className="text-warm-white/50 text-sm">Ready to build with clarity?</p>
          <Link to="/auth">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="group inline-flex items-center gap-2 px-7 py-3.5 text-sm tracking-widest font-bold luxury-gradient text-charcoal-black rounded-full transition-all duration-300 hover:shadow-[0_0_40px_rgba(199,167,74,0.5)]"
            >
              TRY KINGDOM OS NOW
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </motion.button>
          </Link>
          <p className="text-warm-white/30 text-xs tracking-wide">Start free in seconds</p>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   Mock preview components
   ═══════════════════════════════════════════════ */

function MockLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-[10px] text-warm-white/30 uppercase tracking-widest font-semibold">{children}</span>;
}

function MockCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-charcoal-black/40 border border-warm-white/8 rounded-xl p-4 ${className}`}>
      {children}
    </div>
  );
}

/* ── Sermon Builder ── */
function SermonPreview() {
  return (
    <div className="space-y-4">
      {/* Input */}
      <MockCard>
        <MockLabel>Your Starting Point</MockLabel>
        <div className="mt-2 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          <p className="text-warm-white/80 text-sm font-medium">"Walking by faith"</p>
        </div>
      </MockCard>

      {/* Output */}
      <MockCard>
        <MockLabel>Generated Message Structure</MockLabel>
        <div className="mt-3 space-y-3">
          <div>
            <p className="text-accent font-bold text-base tracking-tight">Walking by Faith When You Can't See the Outcome</p>
            <p className="text-warm-white/40 text-xs mt-1">Hebrews 11:1 · 2 Corinthians 5:7</p>
          </div>

          <div className="border-t border-warm-white/5 pt-3 space-y-2.5">
            {[
              { num: "I.", title: "Opening", text: "What does it mean to trust what you cannot see?" },
              { num: "II.", title: "Foundation", text: "Faith is not the absence of evidence — it is the confidence in the One who promised." },
              { num: "III.", title: "Tension", text: "We live in a world that demands proof. But faith asks us to move before we see the outcome." },
              { num: "IV.", title: "Application", text: "Three areas where faith requires action: decisions, relationships, and calling." },
              { num: "V.", title: "Altar Call", text: "Today, God is asking you to take one step you've been avoiding." },
            ].map((s, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-accent font-bold text-xs w-6 flex-shrink-0 pt-0.5">{s.num}</span>
                <div>
                  <p className="text-warm-white/70 text-xs font-semibold">{s.title}</p>
                  <p className="text-warm-white/40 text-[11px] leading-relaxed">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </MockCard>
    </div>
  );
}

/* ── Study Engine ── */
function StudyPreview() {
  return (
    <div className="space-y-4">
      <MockCard>
        <MockLabel>Passage</MockLabel>
        <p className="text-warm-white/80 text-sm font-medium mt-2">2 Peter 1:5–7</p>
        <p className="text-warm-white/40 text-xs mt-1 leading-relaxed italic">
          "And beside this, giving all diligence, add to your faith virtue; and to virtue knowledge; and to knowledge temperance…"
        </p>
      </MockCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MockCard>
          <MockLabel>Chain Structure</MockLabel>
          <div className="mt-3 space-y-1.5">
            {["Faith", "Virtue", "Knowledge", "Temperance", "Patience", "Godliness", "Brotherly Kindness", "Charity"].map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full border border-accent/40 flex items-center justify-center">
                  <span className="text-accent text-[9px] font-bold">{i + 1}</span>
                </div>
                <span className="text-warm-white/60 text-xs">{item}</span>
                {i < 7 && <ChevronRight className="w-3 h-3 text-accent/30 ml-auto" />}
              </div>
            ))}
          </div>
        </MockCard>

        <MockCard>
          <MockLabel>Passage Breakdown</MockLabel>
          <div className="mt-3 space-y-2">
            <div>
              <p className="text-warm-white/60 text-[11px] font-semibold">Context</p>
              <p className="text-warm-white/35 text-[10px] leading-relaxed">Peter writes to believers who have already received faith — now he shows how to build on it.</p>
            </div>
            <div>
              <p className="text-warm-white/60 text-[11px] font-semibold">Structure</p>
              <p className="text-warm-white/35 text-[10px] leading-relaxed">Sequential chain — each quality builds on the previous one. Order matters.</p>
            </div>
            <div>
              <p className="text-warm-white/60 text-[11px] font-semibold">Key Word</p>
              <p className="text-warm-white/35 text-[10px] leading-relaxed">"Add" (ἐπιχορηγέω) — to supply generously, with effort and diligence.</p>
            </div>
          </div>
        </MockCard>
      </div>

      <MockCard className="border-accent/20 bg-accent/5">
        <div className="flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-accent font-bold text-xs mb-1">Revealed Insight</p>
            <p className="text-warm-white/60 text-[11px] leading-relaxed">
              This passage is not a list — it is a structure of spiritual development. Each quality creates the
              foundation for the next. Faith without virtue has no direction. Virtue without knowledge has no depth.
            </p>
          </div>
        </div>
      </MockCard>
    </div>
  );
}

/* ── Victory Assistant ── */
function VictoryPreview() {
  return (
    <div className="space-y-4">
      <MockCard>
        <MockLabel>Your Check-In</MockLabel>
        <p className="text-warm-white/80 text-sm font-medium mt-2">"Struggling with consistency"</p>
        <div className="flex gap-2 mt-2">
          {["Discipline", "Routine", "Follow-through"].map((tag) => (
            <span key={tag} className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">{tag}</span>
          ))}
        </div>
      </MockCard>

      <MockCard>
        <MockLabel>Identified Pattern</MockLabel>
        <div className="mt-3 space-y-2">
          <p className="text-warm-white/60 text-xs leading-relaxed">
            You've mentioned consistency-related struggles in 4 of your last 6 check-ins.
            This is not a failure — it's a pattern that can be addressed intentionally.
          </p>
          <div className="flex items-center gap-2 bg-warm-white/5 rounded-lg p-2.5">
            <div className="h-1.5 flex-1 bg-warm-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-accent/60 rounded-full" style={{ width: "67%" }} />
            </div>
            <span className="text-warm-white/40 text-[10px]">4 of 6</span>
          </div>
        </div>
      </MockCard>

      <MockCard>
        <MockLabel>Scripture Direction</MockLabel>
        <div className="mt-3 border-l-2 border-accent/30 pl-4">
          <p className="text-warm-white/70 text-xs italic leading-relaxed">
            "Let us not be weary in well doing: for in due season we shall reap, if we faint not."
          </p>
          <p className="text-warm-white/40 text-[10px] mt-1">— Galatians 6:9</p>
        </div>
      </MockCard>

      <MockCard>
        <MockLabel>Next Steps</MockLabel>
        <div className="mt-3 space-y-2">
          {[
            "Identify one area where consistency broke down this week",
            "Set a specific, small daily commitment for 7 days",
            "Journal your progress each evening",
          ].map((step, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="w-5 h-5 rounded-full luxury-gradient flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-charcoal-black font-bold text-[9px]">{i + 1}</span>
              </div>
              <p className="text-warm-white/55 text-[11px] leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
      </MockCard>
    </div>
  );
}

/* ── Voice Intelligence ── */
function VoicePreview() {
  return (
    <div className="space-y-4">
      <MockCard>
        <MockLabel>Your Preaching Voice — Detected</MockLabel>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[
            { label: "Tone", value: "Direct & Pastoral" },
            { label: "Cadence", value: "Measured build to intensity" },
            { label: "Structure", value: "Point-driven, illustration-heavy" },
            { label: "Emphasis", value: "Repetition for conviction" },
          ].map((trait, i) => (
            <div key={i} className="bg-warm-white/5 rounded-lg p-2.5">
              <p className="text-warm-white/35 text-[10px]">{trait.label}</p>
              <p className="text-warm-white/70 text-xs font-semibold mt-0.5">{trait.value}</p>
            </div>
          ))}
        </div>
      </MockCard>

      <MockCard>
        <MockLabel>Voice-Matched Output</MockLabel>
        <div className="mt-3">
          <p className="text-warm-white/65 text-xs leading-[1.8] italic">
            "Let me tell you something. Faith is not a feeling. It's not a mood. It's not something that comes and goes
            with your circumstances. Faith — real faith — is a decision. It is a choice to stand when everything around you
            says sit down. And I need you to hear me today: God has not brought you this far to leave you."
          </p>
        </div>
      </MockCard>

      <MockCard className="border-accent/20 bg-accent/5">
        <div className="flex items-start gap-3">
          <AudioLines className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-accent font-bold text-xs mb-1">Voice Profile Note</p>
            <p className="text-warm-white/50 text-[11px] leading-relaxed">
              Based on your uploaded messages. The system detected your natural use of direct address,
              measured repetition, and conviction-driven delivery. Messages will align with this voice.
            </p>
          </div>
        </div>
      </MockCard>
    </div>
  );
}
