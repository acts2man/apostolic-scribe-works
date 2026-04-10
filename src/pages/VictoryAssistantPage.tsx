import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, Shield, BarChart3 } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function Section({ bg, textColor, children }: { bg: string; textColor: string; children: React.ReactNode }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-24 md:py-32 bg-${bg}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className={`text-${textColor}`}>
          {children}
        </motion.div>
      </div>
    </section>
  );
}

export default function VictoryAssistantPage() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-deep-graphite to-charcoal-black relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto mb-10" />
            <h1 className="text-5xl md:text-7xl font-bold text-warm-white mb-6">
              Walk in <span className="text-accent gold-glow">Victory</span>
            </h1>
            <p className="text-xl text-warm-white/50 max-w-3xl mx-auto leading-relaxed">
              A scripture-first system designed to help you overcome real battles and grow in your walk with God.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Core Message */}
      <Section bg="warm-white" textColor="charcoal-black">
        <div className="space-y-3 text-2xl text-charcoal-black/80">
          <p>The Word isn't just something you study.</p>
          <p className="text-accent font-bold text-3xl">It's something you live.</p>
        </div>
      </Section>

      {/* What It Does */}
      <Section bg="charcoal-black" textColor="warm-white">
        <h2 className="text-4xl md:text-5xl font-bold mb-8">What It <span className="text-accent">Does</span></h2>
        <ul className="space-y-3">
          {[
            "Identify spiritual patterns",
            "Track struggles and growth",
            "Provide scripture-based direction",
            "Build consistency in your walk",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg text-warm-white/80">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* What Makes It Different */}
      <Section bg="warm-white" textColor="charcoal-black">
        <h2 className="text-4xl md:text-5xl font-bold mb-10">What Makes It <span className="text-accent">Different</span></h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h3 className="text-2xl font-bold text-red-500/80 mb-6">Not:</h3>
            <ul className="space-y-3">
              {["Generic advice", "Motivational content", "Opinion-based responses"].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-lg">
                  <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-accent mb-6">But:</h3>
            <ul className="space-y-3">
              {["Scripture", "Principle", "Truth"].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-lg">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* Experience Flow */}
      <Section bg="dark-grey" textColor="warm-white">
        <h2 className="text-4xl md:text-5xl font-bold mb-10">How It <span className="text-accent">Works</span></h2>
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
              <p className="text-lg text-warm-white/80">{s.title}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <section className="py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-10">
            <h2 className="text-5xl md:text-6xl font-bold text-warm-white">
              Ready to Walk in <span className="text-accent gold-glow">Victory?</span>
            </h2>
            <Link to="/auth">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group inline-flex items-center gap-3 px-10 py-5 luxury-gradient text-charcoal-black text-sm tracking-widest font-bold transition-all duration-300 hover:shadow-[0_0_60px_rgba(199,167,74,0.6)]">
                GET STARTED FREE <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-2" />
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
