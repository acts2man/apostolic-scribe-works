import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { BookOpen, Mic2, Brain, Shield, ArrowRight, CheckCircle } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

const features = [
  {
    emoji: "🧠",
    title: "Deep Bible Study",
    desc: "Study the Word with clarity and depth using powerful research tools.",
    items: ["Multiple Bible translations", "Cross-references", "Original language insights", "Notes and study workspace"],
    cta: "Explore Study Tools",
    link: "/bible",
  },
  {
    emoji: "🎙️",
    title: "Sermon Builder",
    desc: "Build structured, impactful messages with guided assistance.",
    items: ["Start from topic, scripture, or burden", "Generate outlines and flow", "Add illustrations and altar calls", "Refine and organize your message"],
    cta: "Explore Sermon Builder",
    link: "/sermons",
  },
  {
    emoji: "🧬",
    title: "Knowledge Base & Voice Profile",
    desc: "A system that learns your style and helps you stay consistent.",
    items: ["Upload past sermons", "Analyze tone, structure, and cadence", "Build a personalized preaching profile", "Maintain consistency across messages"],
    cta: "Explore Knowledge Base",
    link: "/knowledge",
  },
  {
    emoji: "🛡️",
    title: "Victory Assistant",
    desc: "Apply the Word to your life with scripture-based guidance.",
    items: ["Track struggles and patterns", "Receive focused biblical direction", "Build consistency in your walk", "Grow intentionally over time"],
    cta: "Explore Victory Assistant",
    link: "/victory",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      <section className="pt-32 pb-20 bg-gradient-to-b from-deep-graphite to-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto mb-10" />
            <h1 className="text-5xl md:text-7xl font-bold text-warm-white mb-6">
              Everything You Need for <span className="text-accent gold-glow">Ministry and Growth</span>
            </h1>
            <p className="text-xl text-warm-white/50 max-w-3xl mx-auto leading-relaxed">
              A complete system designed to help you study deeper, prepare with clarity, and walk in victory.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((f, i) => (
              <FeatureBlock key={i} feature={f} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-10">
            <h2 className="text-5xl md:text-6xl font-bold text-warm-white">
              Ready to <span className="text-accent gold-glow">Get Started?</span>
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

function FeatureBlock({ feature, index }: { feature: typeof features[0]; index: number }) {
  const { ref, isInView } = useSection();
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.1 }}
      className="group bg-white border border-accent/20 p-10 transition-all duration-300 hover:border-accent hover:gold-border-glow hover:-translate-y-2">
      <span className="text-4xl mb-4 block">{feature.emoji}</span>
      <h3 className="text-2xl font-bold text-charcoal-black mb-3">{feature.title}</h3>
      <p className="text-charcoal-black/60 mb-6">{feature.desc}</p>
      <ul className="space-y-3 mb-8">
        {feature.items.map((item, i) => (
          <li key={i} className="flex items-center gap-3 text-sm text-charcoal-black/70">
            <CheckCircle className="w-4 h-4 text-accent flex-shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <Link to={feature.link} className="inline-flex items-center gap-2 text-accent font-bold text-sm tracking-wider hover:gap-3 transition-all duration-300">
        {feature.cta} <ArrowRight className="w-4 h-4" />
      </Link>
    </motion.div>
  );
}
