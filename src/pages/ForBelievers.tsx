import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgBelieverStudy from "@/assets/img-believer-study.jpg";
import imgVictoryWorship from "@/assets/img-victory-worship.jpg";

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

export default function ForBelievers() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero with image */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgBelieverStudy} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/75" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-4">
              For Those Who Want <span className="text-accent">to Grow</span>
            </h1>
          </motion.div>
        </div>
      </section>

      <Section bg="warm-white" textColor="charcoal-black">
        <p className="text-lg text-charcoal-black/80 mb-8">The Word of God is meant to be understood and lived. This platform helps you:</p>
        <ul className="space-y-3">
          {["Study deeper", "Learn more clearly", "Apply truth to your life"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-base"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
          ))}
        </ul>
      </Section>

      <section className="py-20 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <div className="rounded-lg overflow-hidden shadow-2xl">
                <img src={imgVictoryWorship} alt="Worship" className="w-full h-72 object-cover" loading="lazy" width={640} height={640} />
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="text-warm-white">
              <h2 className="text-3xl md:text-4xl font-bold mb-8">Your <span className="text-accent">Tools</span></h2>
              <ul className="space-y-3">
                {["Bible reader with study tools", "Notes and learning workspace", "Scripture tracking and organization", "Guided spiritual growth tools"].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-base text-warm-white/80"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      <Section bg="warm-white" textColor="charcoal-black">
        <h2 className="text-3xl md:text-4xl font-bold mb-8">Growth Isn't Just <span className="text-accent">Knowledge</span></h2>
        <p className="text-base text-charcoal-black/80 mb-6">It's:</p>
        <ul className="space-y-3">
          {["Overcoming struggles", "Building consistency", "Walking in truth"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-base"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
          ))}
        </ul>
        <p className="text-base text-charcoal-black/80 mt-8">
          The Victory Assistant helps you apply what you learn — with focused, scripture-based guidance for <span className="text-accent font-bold">real life</span>.
        </p>
      </Section>

      <section className="py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white">
              Ready to <span className="text-accent">Go Deeper?</span>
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
