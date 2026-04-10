import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgSermonPrep from "@/assets/img-sermon-prep.jpg";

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

export default function ForMinisters() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero with image */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgPreaching} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/75" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-4">
              Built for Those Called <span className="text-accent">to Preach</span>
            </h1>
          </motion.div>
        </div>
      </section>

      <Section bg="warm-white" textColor="charcoal-black">
        <p className="text-lg text-charcoal-black/80 mb-8">Preparing to preach is more than putting together points. It requires:</p>
        <ul className="space-y-3">
          {["Clarity", "Structure", "Consistency", "Time"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-base"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
          ))}
        </ul>
        <p className="text-lg text-charcoal-black/80 mt-8">This platform helps you bring all of that together.</p>
      </Section>

      {/* What You Get with image */}
      <section className="py-20 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="text-warm-white">
              <h2 className="text-3xl md:text-4xl font-bold mb-8">What You <span className="text-accent">Get</span></h2>
              <ul className="space-y-3">
                {["Build messages from a burden or scripture", "Structure your message clearly", "Refine flow and delivery", "Stay consistent in preparation"].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-base text-warm-white/80"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
                ))}
              </ul>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <div className="rounded-lg overflow-hidden shadow-2xl">
                <img src={imgSermonPrep} alt="Sermon preparation" className="w-full h-72 object-cover" loading="lazy" width={640} height={640} />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <Section bg="warm-white" textColor="charcoal-black">
        <h2 className="text-3xl md:text-4xl font-bold mb-8">Voice-Aware <span className="text-accent">Assistance</span></h2>
        <p className="text-base text-charcoal-black/80 mb-6">Upload your past sermons and the system learns:</p>
        <ul className="space-y-3">
          {["Your cadence", "Your structure", "Your doctrinal patterns"].map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-base"><CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /><span>{item}</span></li>
          ))}
        </ul>
        <p className="text-accent font-bold text-lg mt-8">Not to replace your voice — but to help you stay consistent in it.</p>
      </Section>

      <Section bg="dark-grey" textColor="warm-white">
        <div className="space-y-3 text-lg text-warm-white/80">
          <p>You still hear from God.</p>
          <p>You still carry the burden.</p>
        </div>
        <p className="text-accent font-bold text-xl mt-8">This system helps you prepare what you've been given.</p>
      </Section>

      <section className="py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white">
              Ready to <span className="text-accent">Sharpen Your Preparation?</span>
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
