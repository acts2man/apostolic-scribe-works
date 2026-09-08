import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, BookOpen, Mic, Brain, Anchor, Ungroup, Waypoints, HandHeart, Zap, Layers, BarChart3, FileText, Search, Languages } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import InlineCTA from "@/components/marketing/InlineCTA";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgSermonPrep from "@/assets/img-sermon-prep.jpg";
import imgMinisterBible from "@/assets/img-minister-bible.jpg";
import imgMinisterStudying from "@/assets/img-minister-studying.jpg";
import imgModernPreaching from "@/assets/img-modern-preaching.jpg";
import imgMinisterPulpit from "@/assets/img-minister-pulpit.jpg";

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

export default function ForMinisters() {
  return (
    <div className="mos-subpage min-h-screen bg-white">
      <SiteNav />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgPreaching} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/70" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Built for Ministers</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5 tracking-tight">
              Clarity in Preparation. <br className="hidden md:block" />Strength in <span className="text-accent">Delivery</span>.
            </h1>
            <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">Depth in understanding.</p>
          </motion.div>
        </div>
      </section>

      {/* §1 Ministry Requires More — image right */}
      <TwoCol image={imgSermonPrep} imageAlt="Sermon preparation">
        <SectionTitle>Ministry Requires More Than <span className="text-accent">Good Intentions</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Every minister knows the reality. You can feel a burden but not know how to structure it. You can receive revelation
          but struggle to communicate it clearly. You can study but still feel like there's more depth you're not reaching.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          The challenge is not access to scripture. The challenge is organizing what you receive, building it with clarity,
          and delivering it with strength. That's where Ministry OS comes in — providing the structure your preparation needs.
        </p>
        <p className="text-accent font-bold text-lg">Structure. Clarity. Strength.</p>
      </TwoCol>

      {/* Early CTA */}
      <InlineCTA variant="secondary" label="EXPLORE FEATURES" to="/features" secondary={{ label: "SEE HOW IT WORKS", to: "/features" }} microcopy="No credit card required" />

      {/* §2 Not a Generator — image left */}
      <TwoCol bg="gray" reverse image={imgMinisterBible} imageAlt="Minister with Bible">
        <SectionTitle>This Is Not a <span className="text-accent">Sermon Generator</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This system does not replace your calling. It does not seek God for you, give you revelation, or stand in the pulpit for you.
          You still pray, study, receive, and preach. What this does is help you build with what you've received.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Think of it the way a concordance helps you find scripture — this platform helps you organize, structure, and refine what God has placed
          in your heart so that when you stand before people, you're prepared, confident, and clear.
        </p>
        <p className="text-accent font-bold text-lg">It helps you build with what you've received.</p>
      </TwoCol>

      {/* §3 Sermon Dev — image right */}
      <TwoCol image={imgMinisterStudying} imageAlt="Minister studying">
        <SectionTitle>Sermon Development <span className="text-accent">Engine</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Take what God gives you and build it with structure. Whether you start from a burden, a scripture, a thought, or a previous message,
          the Sermon Development Engine helps you develop clear message flow, structured progression, strong transitions, and intentional buildup.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          From opening to altar call, everything becomes clearer. Not artificial. Not templated. Structured — in a way that preserves
          the authenticity of what God gave you while bringing clarity to how you deliver it.
        </p>
        <p className="text-accent font-bold text-lg">Structured, not generated.</p>
      </TwoCol>

      {/* §4 Revelation-Driven — image left */}
      <TwoCol bg="gray" reverse image={imgModernPreaching} imageAlt="Modern preaching">
        <SectionTitle>Revelation-Driven <span className="text-accent">Message Building</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Not just what the text says. But what it means. And more importantly — what God is revealing through it.
          Ministry OS helps you identify the governing truth of a passage, uncover the tension inside the message,
          build around real spiritual insight, and move beyond surface-level preaching.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Good messages inform. But real messages transform. This system helps you build the kind of messages
          that don't just teach people something — they change them.
        </p>
        <p className="text-accent font-bold text-lg">Because real messages transform.</p>
      </TwoCol>

      {/* Mid-page CTA */}
      <InlineCTA label="START BUILDING YOUR NEXT MESSAGE" microcopy="Start free in seconds" />

      {/* §5 Voice — image right */}
      <TwoCol image={imgMinisterPulpit} imageAlt="Minister at pulpit">
        <SectionTitle>Voice Intelligence <span className="text-accent">System</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Sound like you — not a system. Upload your past sermons and teachings. The platform learns your cadence,
          your flow, your structure, and your emphasis. So when you build messages, they align with how you naturally
          think and preach.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          This is not imitation. It's refinement. Over time, the system understands your voice deeply enough to help you
          maintain consistency while identifying areas where your delivery can grow even stronger.
        </p>
        <p className="text-accent font-bold text-lg">Refinement, not imitation.</p>
      </TwoCol>

      {/* §6 Study Engine — image left */}
      <TwoCol bg="gray" reverse image={imgSermonPrep} imageAlt="Deep study">
        <SectionTitle>Deep Study <span className="text-accent">Engine</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Go beyond surface-level understanding. Study with context-driven breakdowns, structured passage flow,
          word-level insight, original language support, and revelation-focused interpretation.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-3">Not just: "What does this say?"</p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          But: "What is God doing here?" "What is He trying to produce?" "What is the center of this text?"
          These are the questions that move preparation from adequate to anointed.
        </p>
        <p className="text-accent font-bold text-lg">Depth that changes how you preach.</p>
      </TwoCol>

      {/* §7 From Burden to Pulpit */}
      <BurdenToPulpitSection />

      {/* Pre-footer CTA */}
      <InlineCTA label="START BUILDING WITH CLARITY" microcopy="Access immediately — no credit card required" />

      {/* §8 Real Goal — image right */}
      <TwoCol image={imgPreaching} imageAlt="Preaching with confidence">
        <SectionTitle>The Real <span className="text-accent">Goal</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Not more messages. Better ones. Not more content. Stronger impact. Not just speaking — but communicating truth in a way
          that is clear, structured, reaches people, and produces response.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          If you're serious about ministry, this system was built for you. Not to replace what you do — but to help you do it
          clearer, stronger, and more effectively than ever before.
        </p>
        <p className="text-accent font-bold text-lg">Clearer. Stronger. More effectively.</p>
      </TwoCol>

      {/* CTA */}
      <section className="py-24 md:py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white tracking-tight mb-4">
              Start Building With <span className="text-accent">Clarity</span>
            </h2>
            <p className="text-warm-white/60 max-w-2xl mx-auto mb-12">Step into a better way to prepare, structure, and deliver.</p>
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

function BurdenToPulpitSection() {
  const { ref, isInView } = useSection();
  const steps = [
    { num: "01", label: "Start with what God gave you", desc: "A burden, a scripture, a thought — whatever He placed on your heart." },
    { num: "02", label: "Clarify direction and structure", desc: "Organize your approach, identify your audience, and set your intent." },
    { num: "03", label: "Build and refine your message", desc: "Develop full flow, strengthen transitions, and refine every section." },
    { num: "04", label: "Preach with confidence and clarity", desc: "Step into the pulpit prepared, organized, and ready to deliver." },
  ];
  return (
    <section ref={ref} className="py-24 md:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <SectionTitle>From Burden <span className="text-accent">to Pulpit</span></SectionTitle>
          <p className="text-charcoal-black/60 max-w-2xl mx-auto">A simple, clear process:</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 40 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: i * 0.1 }}
              className="relative bg-stone-50 border border-stone-200 rounded-2xl p-8 shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all duration-300">
              <div className="absolute -top-5 left-8 w-10 h-10 luxury-gradient rounded-full flex items-center justify-center">
                <span className="text-charcoal-black font-bold text-sm">{step.num}</span>
              </div>
              <div className="pt-6">
                <p className="text-charcoal-black font-bold text-sm mb-2">{step.label}</p>
                <p className="text-charcoal-black/50 text-xs leading-relaxed">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
