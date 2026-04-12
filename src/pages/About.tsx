import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, BookOpen, Layers, Target, Heart, Users, Crown, Sparkles } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import aboutHeroChurch from "@/assets/about-hero-church.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-8" style={{ fontFamily: "'Playfair Display', serif" }}>{children}</h2>;
}

function Fade({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, isInView } = useSection();
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay }} className={className}>
      {children}
    </motion.div>
  );
}

export default function About() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={aboutHeroChurch} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/75" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">About Kingdom OS</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
              A System Built to <span className="text-accent">Assist</span>
            </h1>
            <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">
              Not replace — what God is already doing in your life.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Why Kingdom OS Exists */}
      <WhyExistsSection />

      {/* What This Is — And What It Is Not */}
      <WhatThisIsSection />

      {/* What This Platform Actually Does */}
      <WhatItDoesSection />

      {/* The Real Problem This Solves */}
      <RealProblemSection />

      {/* The Core + Foundation */}
      <CoreFoundationSection />

      {/* Ministry and Technology */}
      <MinistryTechSection />

      {/* The Real Goal + Who This Is For */}
      <GoalAndAudienceSection />

      {/* Final Word */}
      <FinalWordSection />

      {/* CTA */}
      <section className="py-24 bg-dark-grey">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Start Your <span className="text-accent">Journey</span>
            </h2>
            <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">Step into a better way to study, build, and grow.</p>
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

/* ═══ WHY EXISTS ═══ */
function WhyExistsSection() {
  return (
    <section className="py-20 md:py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-charcoal-black">
            <SectionHeading>Why <span className="text-accent">Kingdom OS</span> Exists</SectionHeading>
            <p className="text-base text-charcoal-black/80 mb-6 leading-relaxed">
              There has always been a need in ministry and in the life of every believer:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {["Clarity in study", "Structure in preparation", "Consistency in spiritual growth"].map((item, i) => (
                <div key={i} className="bg-accent/5 border border-accent/20 rounded-lg p-6 text-center">
                  <p className="text-accent font-bold text-lg">{item}</p>
                </div>
              ))}
            </div>

            <p className="text-base text-charcoal-black/80 mb-4 leading-relaxed">For generations, people relied on concordances, lexicons, commentaries, and handwritten notes.</p>
            <p className="text-base text-charcoal-black/80 mb-4 leading-relaxed">Then came digital tools — Bible apps, search engines, and online resources.</p>
            <p className="text-base text-charcoal-black/80 mb-4 leading-relaxed">Each step made study more accessible.</p>

            <div className="bg-charcoal-black/5 rounded-lg p-8 mt-8 space-y-3">
              <p className="text-charcoal-black/70 text-base leading-relaxed">But accessibility never guaranteed <span className="font-bold text-charcoal-black">depth</span>.</p>
              <p className="text-charcoal-black/70 text-base leading-relaxed">And speed never guaranteed <span className="font-bold text-charcoal-black">understanding</span>.</p>
              <p className="text-accent font-bold text-lg mt-4">Kingdom OS was built to solve that problem.</p>
            </div>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ WHAT THIS IS ═══ */
function WhatThisIsSection() {
  const notItems = [
    "A replacement for prayer",
    "A replacement for study",
    "A replacement for revelation",
    "A replacement for preaching",
  ];
  const doesNotItems = [
    "Seek God for you",
    "Walk with God for you",
    "Give you a relationship with God",
  ];

  return (
    <section className="py-20 md:py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-warm-white">
            <SectionHeading>What This Is — <span className="text-accent">And What It Is Not</span></SectionHeading>
            <p className="text-base text-warm-white/70 mb-8 leading-relaxed">Let's be clear.</p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-10">
              <div className="bg-red-950/30 border border-red-500/20 rounded-lg p-8">
                <h3 className="text-xl font-bold text-red-400 mb-6">This platform is not:</h3>
                <ul className="space-y-3">
                  {notItems.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-base text-warm-white/80">
                      <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-red-950/30 border border-red-500/20 rounded-lg p-8">
                <h3 className="text-xl font-bold text-red-400 mb-6">It does not:</h3>
                <ul className="space-y-3">
                  {doesNotItems.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-base text-warm-white/80">
                      <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-warm-white/60 text-base text-center">
              That responsibility remains where it has always been: <span className="text-accent font-bold">With you.</span>
            </p>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ WHAT IT DOES ═══ */
function WhatItDoesSection() {
  const capabilities = [
    { icon: Layers, label: "Organizing what God gives you" },
    { icon: Target, label: "Structuring what you are building" },
    { icon: BookOpen, label: "Accessing deeper understanding of scripture" },
    { icon: Sparkles, label: "Refining how you communicate truth" },
    { icon: Heart, label: "Applying truth to your life consistently" },
  ];

  return (
    <section className="py-20 md:py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-charcoal-black">
            <SectionHeading>What This Platform <span className="text-accent">Actually Does</span></SectionHeading>
            <p className="text-base text-charcoal-black/80 mb-8 leading-relaxed">Kingdom OS exists to assist you in:</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
              {capabilities.map((item, i) => (
                <div key={i} className="flex items-start gap-4 bg-accent/5 border border-accent/15 rounded-lg p-5">
                  <item.icon className="w-6 h-6 text-accent flex-shrink-0 mt-0.5" />
                  <span className="text-base font-medium text-charcoal-black/90">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="bg-charcoal-black/5 rounded-lg p-8">
              <p className="text-charcoal-black/70 text-base leading-relaxed mb-2">It does not create the message.</p>
              <p className="text-accent font-bold text-lg">It helps you build it.</p>
            </div>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ THE REAL PROBLEM ═══ */
function RealProblemSection() {
  const struggles = [
    "They don't know how to structure what they receive",
    "They don't know how to go deeper in their study",
    "They don't know how to apply truth consistently",
    "They don't see the patterns in their own spiritual life",
  ];
  const consequences = [
    "Revelation gets lost",
    "Messages stay unrefined",
    "Growth becomes inconsistent",
    "Cycles repeat",
  ];

  return (
    <section className="py-20 md:py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-warm-white">
            <SectionHeading>The Real Problem <span className="text-accent">This Solves</span></SectionHeading>
            <p className="text-base text-warm-white/70 mb-8 leading-relaxed">
              Most people don't struggle because they lack access to scripture. They struggle because:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
              {struggles.map((item, i) => (
                <div key={i} className="flex items-start gap-3 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                  <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <span className="text-warm-white/80 text-base">{item}</span>
                </div>
              ))}
            </div>

            <p className="text-warm-white/60 text-base mb-6">So what happens?</p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              {consequences.map((item, i) => (
                <div key={i} className="bg-red-950/20 border border-red-500/15 rounded-lg p-4 text-center">
                  <p className="text-red-400/80 text-sm font-medium">{item}</p>
                </div>
              ))}
            </div>

            <p className="text-accent font-bold text-lg text-center">Kingdom OS was built to bring structure to all of that.</p>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ CORE + FOUNDATION ═══ */
function CoreFoundationSection() {
  const flow = ["Study must lead to clarity", "Clarity must lead to structure", "Structure must lead to application", "Application must lead to transformation"];
  const principles = [
    "Scripture is the authority",
    "Truth must remain clear",
    "Jesus Christ is central",
    "Revelation must lead to transformation",
  ];

  return (
    <section className="py-20 md:py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-charcoal-black">
            <SectionHeading>The Core of <span className="text-accent">the Platform</span></SectionHeading>
            <p className="text-base text-charcoal-black/80 mb-4 leading-relaxed">
              Everything inside Kingdom OS is built around one central idea:
            </p>
            <p className="text-accent font-bold text-xl mb-8">Truth is meant to be lived, not just understood.</p>

            <div className="flex flex-col md:flex-row gap-4 mb-14">
              {flow.map((item, i) => (
                <div key={i} className="flex-1 flex items-center gap-3">
                  <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 flex-1 text-center">
                    <p className="text-sm font-medium text-charcoal-black/80">{item}</p>
                  </div>
                  {i < flow.length - 1 && <ArrowRight className="w-5 h-5 text-accent flex-shrink-0 hidden md:block" />}
                </div>
              ))}
            </div>

            <h3 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>Our <span className="text-accent">Foundation</span></h3>
            <p className="text-base text-charcoal-black/80 mb-6">This platform is built on a few non-negotiable principles:</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {principles.map((item, i) => (
                <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span className="text-base font-medium text-charcoal-black/90">{item}</span>
                </div>
              ))}
            </div>

            <div className="bg-charcoal-black/5 rounded-lg p-8">
              <p className="text-charcoal-black/70 text-base mb-2">We do not aim to produce content.</p>
              <p className="text-accent font-bold text-lg">We aim to help people grow.</p>
            </div>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ MINISTRY + TECH ═══ */
function MinistryTechSection() {
  return (
    <section className="py-20 md:py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-warm-white text-center max-w-3xl mx-auto">
            <SectionHeading>Ministry and <span className="text-accent">Technology</span></SectionHeading>
            <p className="text-base text-warm-white/70 mb-6 leading-relaxed">
              There will always be questions when new tools are introduced.
              But the reality is simple:
            </p>
            <p className="text-accent font-bold text-xl mb-8">Technology has always assisted ministry.</p>
            <p className="text-base text-warm-white/60 mb-6 leading-relaxed">
              From printed Bibles to study tools to digital platforms — each advancement made preparation easier.
            </p>
            <p className="text-base text-warm-white/60 mb-4 leading-relaxed">Kingdom OS is no different.</p>
            <div className="bg-medium-grey border border-accent/20 rounded-lg p-8 mt-8">
              <p className="text-warm-white/70 text-base mb-2">This system does not just give information.</p>
              <p className="text-accent font-bold text-lg">It helps you work with it.</p>
            </div>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ GOAL + AUDIENCE ═══ */
function GoalAndAudienceSection() {
  return (
    <section className="py-20 md:py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <Fade>
          <div className="text-charcoal-black">
            <SectionHeading>The Real <span className="text-accent">Goal</span></SectionHeading>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-14">
              <div className="bg-red-50 border border-red-200 rounded-lg p-8">
                <h3 className="text-lg font-bold text-red-600 mb-4">This platform is not about:</h3>
                <ul className="space-y-2 text-charcoal-black/70">
                  <li>More sermons</li>
                  <li>More notes</li>
                  <li>More content</li>
                </ul>
              </div>
              <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
                <h3 className="text-lg font-bold text-accent mb-4">The goal is:</h3>
                <ul className="space-y-2">
                  {["Stronger ministers", "Grounded believers", "Clearer understanding", "Consistent spiritual growth"].map((item, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-accent" />
                      <span className="text-charcoal-black/80 font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-accent font-bold text-lg text-center mb-14">Lives that reflect the nature of God.</p>

            <h3 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>Who This Is <span className="text-accent">For</span></h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { icon: Crown, label: "Ministers who want clarity and structure in their preparation" },
                { icon: Heart, label: "Believers who want to grow deeper in their walk with God" },
                { icon: Users, label: "Anyone who desires to move beyond surface-level understanding" },
              ].map((item, i) => (
                <div key={i} className="bg-accent/5 border border-accent/15 rounded-lg p-6 text-center">
                  <item.icon className="w-8 h-8 text-accent mx-auto mb-3" />
                  <p className="text-sm text-charcoal-black/80 font-medium">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Fade>
      </div>
    </section>
  );
}

/* ═══ FINAL WORD ═══ */
function FinalWordSection() {
  return (
    <section className="py-20 md:py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
        <Fade>
          <div className="text-warm-white text-center">
            <SectionHeading>Final <span className="text-accent">Word</span></SectionHeading>
            <p className="text-base text-warm-white/70 mb-4">Kingdom OS is a tool. Nothing more. Nothing less.</p>
            <div className="space-y-2 text-warm-white/50 text-base mb-8">
              <p>It will not replace your relationship with God.</p>
              <p>It will not replace the leading of His Spirit.</p>
              <p>It will not replace the work that must happen in your life.</p>
            </div>
            <p className="text-warm-white/70 text-base mb-6">But if used correctly —</p>
            <div className="space-y-3">
              {["See clearer", "Build stronger", "Grow deeper"].map((item, i) => (
                <p key={i} className="text-accent font-bold text-xl">{item}</p>
              ))}
            </div>
            <p className="text-warm-white/60 text-base mt-8">And walk with greater consistency in truth.</p>
          </div>
        </Fade>
      </div>
    </section>
  );
}
