import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { BookOpen, Mic2, Brain, Shield, ArrowRight, CheckCircle } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgSermonPrep from "@/assets/img-sermon-prep.jpg";
import imgVictoryWorship from "@/assets/img-victory-worship.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

const features = [
  {
    icon: BookOpen,
    title: "Deep Bible Study",
    desc: "Study the Word with clarity and depth using powerful research tools.",
    items: ["Multiple Bible translations", "Cross-references", "Original language insights", "Notes and study workspace"],
    cta: "Explore Study Tools",
    link: "/bible",
    image: imgBibleStudy,
  },
  {
    icon: Mic2,
    title: "Sermon Builder",
    desc: "Build structured, impactful messages with guided assistance.",
    items: ["Start from topic, scripture, or burden", "Generate outlines and flow", "Add illustrations and altar calls", "Refine and organize your message"],
    cta: "Explore Sermon Builder",
    link: "/sermons",
    image: imgSermonPrep,
  },
  {
    icon: Brain,
    title: "Knowledge Base & Voice Profile",
    desc: "A system that learns your style and helps you stay consistent.",
    items: ["Upload past sermons", "Analyze tone, structure, and cadence", "Build a personalized preaching profile", "Maintain consistency across messages"],
    cta: "Explore Knowledge Base",
    link: "/knowledge",
    image: imgPreaching,
  },
  {
    icon: Shield,
    title: "Victory Assistant",
    desc: "Apply the Word to your life with scripture-based guidance.",
    items: ["Track struggles and patterns", "Receive focused biblical direction", "Build consistency in your walk", "Grow intentionally over time"],
    cta: "Explore Victory Assistant",
    link: "/victory",
    image: imgVictoryWorship,
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      <section className="pt-32 pb-20 bg-gradient-to-b from-deep-graphite to-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-6">
              Everything You Need for <span className="text-accent">Ministry and Growth</span>
            </h1>
            <p className="text-lg text-warm-white/50 max-w-3xl mx-auto leading-relaxed">
              A complete system designed to help you study deeper, prepare with clarity, and walk in victory.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          <div className="space-y-16">
            {features.map((f, i) => (
              <FeatureRow key={i} feature={f} index={i} reverse={i % 2 === 1} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white">
              Ready to <span className="text-accent">Get Started?</span>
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

function FeatureRow({ feature, index, reverse }: { feature: typeof features[0]; index: number; reverse: boolean }) {
  const { ref, isInView } = useSection();
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: index * 0.1 }}
      className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${reverse ? "" : ""}`}>
      <div className={reverse ? "lg:order-2" : ""}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
            <feature.icon className="w-5 h-5 text-accent" />
          </div>
          <h3 className="text-2xl font-bold text-charcoal-black">{feature.title}</h3>
        </div>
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
      </div>
      <div className={reverse ? "lg:order-1" : ""}>
        <div className="rounded-lg overflow-hidden shadow-xl">
          <img src={feature.image} alt={feature.title} className="w-full h-64 object-cover" loading="lazy" width={640} height={640} />
        </div>
      </div>
    </motion.div>
  );
}
