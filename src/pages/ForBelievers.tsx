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

export default function ForBelievers() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-deep-graphite to-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto mb-10" />
            <h1 className="text-5xl md:text-7xl font-bold text-warm-white mb-6">
              For Those Who Want <span className="text-accent gold-glow">to Grow</span>
            </h1>
          </motion.div>
        </div>
      </section>

      {/* §1 — Opening */}
      <Section bg="warm-white" textColor="charcoal-black">
        <p className="text-xl text-charcoal-black/80 mb-8">The Word of God is meant to be understood and lived. This platform helps you:</p>
        <ul className="space-y-3">
          {["Study deeper", "Learn more clearly", "Apply truth to your life"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* §2 — Tools */}
      <Section bg="charcoal-black" textColor="warm-white">
        <h2 className="text-4xl md:text-5xl font-bold mb-8">Your <span className="text-accent">Tools</span></h2>
        <ul className="space-y-3">
          {[
            "Bible reader with study tools",
            "Notes and learning workspace",
            "Scripture tracking and organization",
            "Guided spiritual growth tools",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg text-warm-white/80">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* §3 — Victory */}
      <Section bg="warm-white" textColor="charcoal-black">
        <h2 className="text-4xl md:text-5xl font-bold mb-8">Growth Isn't Just <span className="text-accent">Knowledge</span></h2>
        <p className="text-lg text-charcoal-black/80 mb-6">It's:</p>
        <ul className="space-y-3">
          {["Overcoming struggles", "Building consistency", "Walking in truth"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-lg">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="text-lg text-charcoal-black/80 mt-8">
          The Victory Assistant helps you apply what you learn — with focused, scripture-based guidance for <span className="text-accent font-bold">real life</span>.
        </p>
      </Section>

      {/* CTA */}
      <section className="py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-10">
            <h2 className="text-5xl md:text-6xl font-bold text-warm-white">
              Ready to <span className="text-accent gold-glow">Go Deeper?</span>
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
