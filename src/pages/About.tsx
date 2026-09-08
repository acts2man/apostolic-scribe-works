import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { CheckCircle, X as XIcon, ArrowRight, BookOpen, Layers, Target, Heart, PenLine, Crown, Users } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import InlineCTA from "@/components/marketing/InlineCTA";
import aboutHeroChurch from "@/assets/about-hero-church.jpg";
import imgMinisterDeskStudy from "@/assets/img-minister-studying.jpg";
import imgGroupStudy from "@/assets/img-group-study.jpg";
import imgModernChurchPreach from "@/assets/img-modern-church-preach.jpg";
import imgPrayer from "@/assets/img-prayer.jpg";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgChurchInterior from "@/assets/img-church-interior.jpg";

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

export default function About() {
  return (
    <div className="mos-subpage min-h-screen bg-white">
      <SiteNav />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={aboutHeroChurch} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/70" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">About Ministry OS</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5 tracking-tight">
              A System Built to <span className="text-accent">Assist</span>
            </h1>
            <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">
              Not replace — what God is already doing in your life.
            </p>
          </motion.div>
        </div>
      </section>

      {/* §1 Why Exists — image right */}
      <TwoCol image={imgMinisterDeskStudy} imageAlt="Minister studying at desk">
        <SectionTitle>Why <span className="text-accent">Ministry OS</span> Exists</SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          There has always been a need in ministry and in the life of every believer — clarity in study, structure in preparation,
          and consistency in spiritual growth. For generations, people relied on concordances, lexicons, commentaries, and handwritten notes.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Then came digital tools — Bible apps, search engines, and online resources. Each step made study more accessible.
          But accessibility never guaranteed depth. And speed never guaranteed understanding.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Ministry OS was built to solve that problem — to bridge the gap between access and true comprehension,
          between information and transformation.
        </p>
        <p className="text-accent font-bold text-lg">Depth. Structure. Consistency.</p>
      </TwoCol>

      {/* Early CTA */}
      <InlineCTA variant="secondary" label="EXPLORE FEATURES" to="/features" microcopy="See what Ministry OS can do" />

      {/* §2 What This Is */}
      <WhatThisIsSection />

      {/* §3 What It Does — image right */}
      <TwoCol image={imgGroupStudy} imageAlt="Group studying Bible together">
        <SectionTitle>What This Platform <span className="text-accent">Actually Does</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Ministry OS exists to assist you in the work you're already doing. It doesn't create the message —
          it helps you build it. It doesn't replace your study — it deepens it.
        </p>
        <div className="space-y-3 mb-6">
          {[
            { icon: Layers, label: "Organizing what God gives you" },
            { icon: Target, label: "Structuring what you are building" },
            { icon: BookOpen, label: "Accessing deeper understanding of scripture" },
            { icon: PenLine, label: "Refining how you communicate truth" },
            { icon: Heart, label: "Applying truth to your life consistently" },
          ].map((c, i) => (
            <div key={i} className="flex items-center gap-3 bg-stone-50 border border-stone-200 rounded-xl p-3">
              <c.icon className="w-4 h-4 text-accent flex-shrink-0" />
              <span className="text-charcoal-black/80 text-sm font-medium">{c.label}</span>
            </div>
          ))}
        </div>
        <p className="text-accent font-bold text-lg">It helps you build it.</p>
      </TwoCol>

      {/* §4 Real Problem — image left */}
      <TwoCol bg="gray" reverse image={imgPrayer} imageAlt="Prayer and reflection">
        <SectionTitle>The Real Problem <span className="text-accent">This Solves</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Most people don't struggle because they lack access to scripture. They struggle because they don't know
          how to structure what they receive, how to go deeper in their study, how to apply truth consistently,
          or how to see the patterns in their own spiritual life.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          So revelation gets lost, messages stay unrefined, growth becomes inconsistent, and cycles repeat.
          Ministry OS was built to bring structure, clarity, and intentionality to all of that.
        </p>
        <p className="text-accent font-bold text-lg">Structure where there was chaos. Clarity where there was confusion.</p>
      </TwoCol>

      {/* Mid-page CTA */}
      <InlineCTA label="START USING MINISTRY OS" microcopy="Start free in seconds" />

      {/* §5 Core — image right */}
      <TwoCol image={imgBibleStudy} imageAlt="Bible with study materials">
        <SectionTitle>The Core of <span className="text-accent">the Platform</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Everything inside Ministry OS is built around one central idea: truth is meant to be lived, not just understood.
          That means study must lead to clarity, clarity must lead to structure, structure must lead to application,
          and application must lead to transformation.
        </p>
        <p className="text-charcoal-black/80 font-medium mb-4">Our non-negotiable principles:</p>
        <div className="space-y-3 mb-6">
          {["Scripture is the authority", "Truth must remain clear", "Jesus Christ is central", "Revelation must lead to transformation"].map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
              <span className="text-charcoal-black/80 font-medium">{item}</span>
            </div>
          ))}
        </div>
        <p className="text-charcoal-black/60 mb-1">We do not aim to produce content.</p>
        <p className="text-accent font-bold text-lg">We aim to help people grow.</p>
      </TwoCol>

      {/* §6 Ministry & Tech — image left */}
      <TwoCol bg="gray" reverse image={imgChurchInterior} imageAlt="Modern church interior">
        <SectionTitle>Ministry and <span className="text-accent">Technology</span></SectionTitle>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          There will always be questions when new tools are introduced into ministry. But the reality is simple:
          technology has always assisted ministry. From printed Bibles to study tools to digital platforms —
          each advancement made preparation easier and study more accessible.
        </p>
        <p className="text-charcoal-black/70 leading-relaxed mb-4">
          Ministry OS is no different. The difference is that this system does not just give you information —
          it helps you work with it. It organizes, structures, and refines what you already have.
        </p>
        <p className="text-accent font-bold text-lg">The next step in how ministry prepares.</p>
      </TwoCol>

      {/* §7 Who + Goal */}
      <GoalSection />

      {/* Pre-footer CTA */}
      <InlineCTA label="BEGIN YOUR JOURNEY" microcopy="Access immediately — no credit card required" />

      {/* §8 Final Word */}
      <FinalWordSection />

      {/* CTA */}
      <section className="py-24 md:py-32 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white tracking-tight mb-4">
              Start Your <span className="text-accent">Journey</span>
            </h2>
            <p className="text-warm-white/60 max-w-2xl mx-auto mb-12">Step into a better way to study, build, and grow.</p>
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

function WhatThisIsSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 md:py-32 bg-stone-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <div className="text-center mb-14">
            <SectionTitle>What This Is — <span className="text-accent">And What It Is Not</span></SectionTitle>
            <p className="text-charcoal-black/60 max-w-2xl mx-auto leading-relaxed">
              We understand the hesitation. When people hear the word "technology" and "ministry" in the same sentence,
              questions come up — and they should. So let us be clear.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="bg-white border border-red-200 rounded-2xl p-8 shadow-card">
              <h3 className="text-xl font-bold text-red-600 mb-6">This platform is not:</h3>
              <ul className="space-y-3 mb-6">
                {["A replacement for prayer", "A replacement for study", "A replacement for revelation", "A replacement for preaching"].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-charcoal-black/70">
                    <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-charcoal-black/50 text-sm leading-relaxed">
                It does not seek God for you, walk with God for you, or give you a relationship with God.
                That responsibility remains where it has always been — with you.
              </p>
            </div>
            <div className="bg-white border border-accent/30 rounded-2xl p-8 shadow-card">
              <h3 className="text-xl font-bold text-accent mb-6">This IS:</h3>
              <ul className="space-y-3 mb-6">
                {["A study tool that helps you dig deeper", "A preparation system that organizes your thoughts", "A way to structure and refine what God gives you", "A resource for consistent growth and application"].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-charcoal-black/70">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-charcoal-black/50 text-sm leading-relaxed">
                Just like a concordance helps you find scripture and a commentary gives context —
                this platform helps you organize, prepare, and deliver with greater clarity.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function GoalSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 md:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            <div>
              <SectionTitle>The Real <span className="text-accent">Goal</span></SectionTitle>
              <p className="text-charcoal-black/70 leading-relaxed mb-6">
                This platform is not about more sermons, more notes, or more content. The goal is stronger ministers,
                grounded believers, clearer understanding, and consistent spiritual growth — lives that reflect the nature of God.
              </p>
              <div className="space-y-3">
                {["Stronger ministers", "Grounded believers", "Clearer understanding", "Consistent spiritual growth"].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
                    <span className="text-charcoal-black/80 font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold tracking-tight mb-6">Who This Is <span className="text-accent">For</span></h3>
              <div className="space-y-5">
                {[
                  { icon: Crown, label: "Ministers who want clarity and structure in their preparation" },
                  { icon: Heart, label: "Believers who want to grow deeper in their walk with God" },
                  { icon: Users, label: "Anyone who desires to move beyond surface-level understanding" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-stone-50 border border-stone-200 rounded-xl p-5">
                    <item.icon className="w-6 h-6 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-charcoal-black/70 text-sm leading-relaxed">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function FinalWordSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-24 md:py-32 bg-stone-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}>
          <SectionTitle>Final <span className="text-accent">Word</span></SectionTitle>
          <p className="text-charcoal-black/70 leading-relaxed mb-4">
            Ministry OS is a tool. Nothing more. Nothing less. It will not replace your relationship with God.
            It will not replace the leading of His Spirit. It will not replace the work that must happen in your life.
          </p>
          <p className="text-charcoal-black/60 mb-6">But if used correctly —</p>
          <div className="space-y-2 mb-6">
            {["See clearer", "Build stronger", "Grow deeper"].map((item, i) => (
              <p key={i} className="text-accent font-bold text-xl">{item}</p>
            ))}
          </div>
          <p className="text-charcoal-black/60">And walk with greater consistency in truth.</p>
        </motion.div>
      </div>
    </section>
  );
}
