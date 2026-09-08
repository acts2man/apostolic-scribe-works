import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, BookOpen, Eye, Waypoints, HandHeart, Anchor, BarChart3, Ungroup, Layers, PenLine } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import InlineCTA from "@/components/marketing/InlineCTA";
import imgBelieverStudy from "@/assets/img-believer-study.jpg";
import imgPrayer from "@/assets/img-prayer.jpg";
import imgGroupStudy from "@/assets/img-group-study.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgVictoryWorship from "@/assets/img-victory-worship.jpg";
import imgModernWorship from "@/assets/img-modern-worship.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold leading-tight tracking-tight mb-6">{children}</h2>;
}

function TwoCol({ bg = "white", reverse = false, image, imageAlt, children }: {
  bg?: "white" | "gray"; reverse?: boolean; image: string; imageAlt: string; children: React.ReactNode;
}) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-24 md:py-32 ${bg === "gray" ? "bg-stone-50" : "bg-white"}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
            className={`text-charcoal-black ${reverse ? "lg:order-2" : ""}`}>
            {children}
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.15 }}
            className={reverse ? "lg:order-1" : ""}>
            <div className="rounded-2xl overflow-hidden shadow-elevated">
              <img src={image} alt={imageAlt} className="w-full h-[420px] object-cover" loading="lazy" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default function ForBelievers() {
  return (
    <div className="mos-subpage min-h-screen bg-white">
      <SiteNav />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgBelieverStudy} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/70" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Built for Believers</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5 tracking-tight">
              Grow Deeper. Walk Stronger. <br className="hidden md:block" />Live With <span className="text-accent">Clarity</span>.
            </h1>
          </motion.div>
        </div>
      </section>

      {/* §1 Growth Not Automatic — image right */}
      <TwoCol image={imgPrayer} imageAlt="Prayer and reflection">
        <SectionTitle>Spiritual Growth Is Not <span className="text-accent">Automatic</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Every believer faces the same reality. You can hear the Word, read the Bible, even feel conviction —
          but still struggle to grow consistently. Why? Because growth is not just about hearing truth.
          It's about understanding it, applying it, and living it.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          And most people don't have a system to do that. They read sporadically, study without direction,
          and wonder why their walk with God feels inconsistent. Ministry OS was built to change that.
        </p>
        <p className="text-accent font-bold text-lg">Growth requires intention — and tools that support it.</p>
      </TwoCol>

      {/* Early CTA */}
      <InlineCTA variant="secondary" label="SEE HOW IT WORKS" to="/features" microcopy="No credit card required" />

      {/* §2 Not Just Bible Tool — image left */}
      <TwoCol bg="gray" reverse image={imgBibleStudy} imageAlt="Bible study materials">
        <SectionTitle>This Is Not Just a <span className="text-accent">Bible Tool</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Ministry OS is not just for reading scripture. It's built to help you understand what you're reading,
          see what God is revealing, apply truth to your life, and grow in consistency and strength.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Most Bible tools give you access to scripture. This system helps you work with it — breaking it down,
          connecting it to your life, and building the kind of understanding that produces real change.
        </p>
        <p className="text-accent font-bold text-lg">This is about your walk with God.</p>
      </TwoCol>

      {/* §3 Study With Depth — image right */}
      <TwoCol image={imgGroupStudy} imageAlt="Group Bible study">
        <SectionTitle>Study With Depth and <span className="text-accent">Clarity</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Stop skimming scripture. Start understanding it. With the Study Engine, you can break down verses and passages,
          understand context and meaning, explore deeper insights, and see how scripture connects across the Bible.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-3">Not just: "What does this say?"</p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          But: "What is God showing me?" "What is He trying to produce in my life?" These questions transform
          how you engage with scripture — from passive reading to active discovery.
        </p>
        <p className="text-accent font-bold text-lg">Depth that changes how you live.</p>
      </TwoCol>

      {/* §4 Real Growth — image left */}
      <TwoCol bg="gray" reverse image={imgModernWorship} imageAlt="Worship and growth">
        <SectionTitle>Real Spiritual <span className="text-accent">Growth</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Truth is not meant to stay in your mind. It's meant to change your life. Ministry OS helps you move from
          hearing to understanding, from understanding to application, and from application to transformation.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Because growth is intentional. It doesn't happen by accident. It happens when you have the right tools,
          the right structure, and the right consistency to turn knowledge into lived experience.
        </p>
        <p className="text-accent font-bold text-lg">Because growth is intentional.</p>
      </TwoCol>

      {/* Mid-page CTA */}
      <InlineCTA label="START GROWING WITH CLARITY" microcopy="Start free in seconds" />

      {/* §5 Victory Assistant — image right */}
      <TwoCol image={imgVictoryWorship} imageAlt="Victory and worship">
        <SectionTitle>Victory <span className="text-accent">Assistant</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This is where your walk becomes real. Everyone faces struggles, patterns, cycles, and battles. The problem is most people
          don't recognize patterns, don't know what to do next, and rely on feelings instead of truth.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          The Victory Assistant helps you identify what you're dealing with, understand why it keeps happening,
          apply scripture to your situation, and build real, consistent victory — not temporary motivation, but real direction.
        </p>
        <p className="text-accent font-bold text-lg">Real direction. Not temporary motivation.</p>
      </TwoCol>

      {/* §6 Track + Capture — image left */}
      <TwoCol bg="gray" reverse image={imgPrayer} imageAlt="Journaling and reflection">
        <SectionTitle>Track Your Growth. Capture What <span className="text-accent">God Gives You</span>.</SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Your walk with God shouldn't feel random. With Ministry OS, you can track spiritual battles, see patterns over time,
          capture what God shows you, and build consistency in your life. Growth becomes visible.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Have you ever read something and felt it hit you — but forgot it later? Had a moment of clarity but didn't hold onto it?
          Now you can highlight scripture, save insights, write notes, and build understanding over time. Nothing gets lost.
        </p>
        <p className="text-accent font-bold text-lg">Nothing gets lost. Growth becomes visible.</p>
      </TwoCol>

      {/* Pre-footer CTA */}
      <InlineCTA label="START GROWING WITH INTENTION" microcopy="Access immediately — no credit card required" />

      {/* §7 Transformation — image right */}
      <TwoCol image={imgBelieverStudy} imageAlt="Personal study">
        <SectionTitle>From Truth to <span className="text-accent">Transformation</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This platform is built around one simple idea: truth is meant to be lived. Not just read. Not just heard.
          Not just understood. Lived. Every feature is designed to move you from knowledge to experience,
          from information to formation.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-4">The real goal:</p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Not more knowledge — transformation. Not just information — formation. A life that reflects truth,
          consistency, strength, and the nature of God.
        </p>
        <p className="text-accent font-bold text-lg">Formation, not just information.</p>
      </TwoCol>

      {/* CTA */}
      <section className="py-24 md:py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white tracking-tight mb-4">
              Start Growing With <span className="text-accent">Intention</span>
            </h2>
            <p className="text-warm-white/60 max-w-2xl mx-auto mb-12">Step into a better way to study, apply, and walk in truth.</p>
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
