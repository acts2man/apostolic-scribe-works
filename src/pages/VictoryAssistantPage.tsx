import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import WarriorVisual from "@/components/victory/WarriorVisual";
import type { WarriorState } from "@/components/victory/WarriorVisual";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function Section({ bg, textColor, children }: { bg: string; textColor: string; children: React.ReactNode }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-20 md:py-24 bg-${bg}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className={`text-${textColor}`}>
          {children}
        </motion.div>
      </div>
    </section>
  );
}

export default function VictoryAssistantPage() {
  const [heroState, setHeroState] = useState<WarriorState>("idle");

  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero with warrior */}
      <section
        className="relative pt-32 pb-20 overflow-hidden"
        onMouseEnter={() => setHeroState("engaged")}
        onMouseLeave={() => setHeroState("idle")}
      >
        <div className="absolute inset-0 bg-charcoal-black" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-4">
                Walk in <span className="text-accent">Victory</span>
              </h1>
              <p className="text-lg text-warm-white/50 max-w-lg">
                A scripture-first system designed to help you overcome real battles and grow in your walk with God.
              </p>
            </motion.div>
            <div className="hidden lg:flex items-center justify-center">
              <WarriorVisual state={heroState} height="h-[480px]" opacity={0.95} brightness={1.15} scale={1.05} />
            </div>
          </div>
        </div>
      </section>

      {/* Core Message */}
      <Section bg="warm-white" textColor="charcoal-black">
        <div className="space-y-3 text-xl text-charcoal-black/80">
          <p>The Word isn't just something you study.</p>
          <p className="text-accent font-bold text-2xl">It's something you live.</p>
        </div>
      </Section>

      {/* What It Does with warrior */}
      <section className="py-20 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="text-warm-white">
              <h2 className="text-3xl md:text-4xl font-bold mb-8">What It <span className="text-accent">Does</span></h2>
              <ul className="space-y-3">
                {["Identify spiritual patterns", "Track struggles and growth", "Provide scripture-based direction", "Build consistency in your walk"].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-base text-warm-white/80"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
                ))}
              </ul>
            </motion.div>
            <div className="hidden lg:flex items-center justify-center">
              <WarriorVisual state="engaged" height="h-[420px]" opacity={0.9} brightness={1.1} />
            </div>
          </div>
        </div>
      </section>

      {/* What Makes It Different */}
      <Section bg="warm-white" textColor="charcoal-black">
        <h2 className="text-3xl md:text-4xl font-bold mb-10">What Makes It <span className="text-accent">Different</span></h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h3 className="text-xl font-bold text-red-500/80 mb-6">Not:</h3>
            <ul className="space-y-3">
              {["Generic advice", "Motivational content", "Opinion-based responses"].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-base"><XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" /><span>{item}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-bold text-accent mb-6">But:</h3>
            <ul className="space-y-3">
              {["Scripture", "Principle", "Truth"].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-base"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* How It Works */}
      <Section bg="dark-grey" textColor="warm-white">
        <h2 className="text-3xl md:text-4xl font-bold mb-10">How It <span className="text-accent">Works</span></h2>
        <div className="space-y-8">
          {[
            { step: "01", title: "Check in with what you're facing" },
            { step: "02", title: "Identify patterns and struggles" },
            { step: "03", title: "Receive focused scripture" },
            { step: "04", title: "Apply it consistently" },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="flex items-center gap-6">
              <div className="w-12 h-12 luxury-gradient rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-charcoal-black font-bold text-sm">{s.step}</span>
              </div>
              <p className="text-base text-warm-white/80">{s.title}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <section className="py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white">
              Ready to Walk in <span className="text-accent">Victory?</span>
            </h2>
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
