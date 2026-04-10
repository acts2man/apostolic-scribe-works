import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle } from "lucide-react";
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

export default function ForMinisters() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-deep-graphite to-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto mb-10" />
            <h1 className="text-5xl md:text-7xl font-bold text-warm-white mb-6">
              Built for Those Called <span className="text-accent gold-glow">to Preach</span>
            </h1>
          </motion.div>
        </div>
      </section>

      {/* §1 — Opening */}
      <Section bg="warm-white" textColor="charcoal-black">
        <p className="text-xl text-charcoal-black/80 mb-8">Preparing to preach is more than putting together points. It requires:</p>
        <ul className="space-y-3">
          {["Clarity", "Structure", "Consistency", "Time"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="text-xl text-charcoal-black/80 mt-8">This platform helps you bring all of that together.</p>
      </Section>

      {/* §2 — What You Get */}
      <Section bg="charcoal-black" textColor="warm-white">
        <h2 className="text-4xl md:text-5xl font-bold mb-8">What You <span className="text-accent">Get</span></h2>
        <ul className="space-y-3">
          {[
            "Build messages from a burden or scripture",
            "Structure your message clearly",
            "Refine flow and delivery",
            "Stay consistent in preparation",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg text-warm-white/80">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* §3 — Voice-Aware */}
      <Section bg="warm-white" textColor="charcoal-black">
        <h2 className="text-4xl md:text-5xl font-bold mb-8">Voice-Aware <span className="text-accent">Assistance</span></h2>
        <p className="text-lg text-charcoal-black/80 mb-6">Upload your past sermons and the system learns:</p>
        <ul className="space-y-3">
          {["Your cadence", "Your structure", "Your doctrinal patterns"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-10 space-y-2 text-lg text-charcoal-black/70">
          <p>Not to replace your voice —</p>
          <p className="text-accent font-bold text-xl">but to help you stay consistent in it.</p>
        </div>
      </Section>

      {/* §4 — Final */}
      <Section bg="dark-grey" textColor="warm-white">
        <div className="space-y-3 text-xl text-warm-white/80">
          <p>You still hear from God.</p>
          <p>You still carry the burden.</p>
        </div>
        <p className="text-accent font-bold text-2xl mt-8">This system helps you prepare what you've been given.</p>
      </Section>

      {/* CTA */}
      <section className="py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-10">
            <h2 className="text-5xl md:text-6xl font-bold text-warm-white">
              Ready to <span className="text-accent gold-glow">Sharpen Your Preparation?</span>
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
