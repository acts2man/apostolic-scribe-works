import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { CheckCircle, X as XIcon, ArrowRight, BookOpen, Cpu, Smartphone } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgGroupStudy from "@/assets/img-group-study.jpg";
import imgMinisterTablet from "@/assets/img-minister-tablet-pulpit.jpg";
import aboutHeroChurch from "@/assets/about-hero-church.jpg";
import imgMinisterDeskStudy from "@/assets/img-minister-desk-study.jpg";
import imgModernChurchPreach from "@/assets/img-modern-church-preach.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-8" style={{ fontFamily: "'Playfair Display', serif" }}>{children}</h2>;
}

function BulletList({ items, icon = "check" }: { items: string[]; icon?: "check" | "x" }) {
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 text-base">
          {icon === "check" ? <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" /> : <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function About() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero — taller */}
      <section className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={aboutHeroChurch} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/75" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              About <span className="text-accent">Apostolic Ministry Hub</span>
            </h1>
            <p className="text-lg text-warm-white/50 max-w-2xl mx-auto">
              A ministry operating system built to support your calling — not replace it.
            </p>
          </motion.div>
        </div>
      </section>

      {/* §1 — MISSION — image floated right, text wraps */}
      <MissionSection />

      {/* §2 — WHY */}
      <WhyBuildSection />

      {/* §3 — WHAT THIS IS AND ISN'T */}
      <WhatThisIsSection />

      {/* §4 — DESIGNED TO ASSIST — image on left, content on right */}
      <SectionWithImage bg="dark-grey" textColor="warm-white" image={imgMinisterTablet} imageAlt="Young minister preaching with tablet at pulpit" reverse>
        <SectionHeading>Designed to Assist, <span className="text-accent">Not Replace</span></SectionHeading>
        <p className="text-base text-warm-white/70 mb-6">
          Think of this as the next generation of ministry preparation tools. The same way a concordance helps you find scripture, 
          this system helps you organize, structure, and refine what God has already placed in your heart.
        </p>
        <BulletList items={["Organizing your study in one place", "Helping structure your thoughts clearly", "Providing tools to refine and strengthen your message", "Giving you access to deeper insight faster"]} />
        <p className="text-accent font-bold text-lg mt-6">It supports the work — your work.</p>
      </SectionWithImage>

      {/* §5 — FOR THOSE CALLED TO PREACH — image LEFT, content RIGHT */}
      <SectionWithImage bg="warm-white" textColor="charcoal-black" image={imgModernChurchPreach} imageAlt="Modern Pentecostal church" reverse>
        <SectionHeading>For Those Called <span className="text-accent">to Preach</span></SectionHeading>
        <p className="text-base text-charcoal-black/80 mb-6">
          Preparing to preach requires clarity, structure, consistency, and time. This system helps you build messages, 
          develop outlines, refine delivery, and stay consistent week after week.
        </p>
        <BulletList items={[
          "Build messages from a burden, scripture, or topic",
          "Develop structured outlines with guided steps",
          "Refine flow, delivery, and altar call moments",
          "Voice-aware tools that learn your style and keep you consistent"
        ]} />
        <p className="text-accent font-bold mt-6">Not by replacing your voice — but by helping you sharpen it.</p>
      </SectionWithImage>

      {/* §6 — FOR THOSE WHO WANT TO GROW — image RIGHT, content LEFT */}
      <SectionWithImage bg="charcoal-black" textColor="warm-white" image={imgGroupStudy} imageAlt="Bible study group">
        <SectionHeading>For Those Who Want <span className="text-accent">to Grow</span></SectionHeading>
        <p className="text-base text-warm-white/70 mb-6">
          This platform is for anyone who wants to understand the Bible more clearly, study with intention, and grow spiritually in a real way.
        </p>
        <BulletList items={[
          "Bible reader with study tools and cross-references",
          "Notes and learning workspace for deeper engagement",
          "Victory Assistant for applying scripture to real life",
          "Track your growth and build spiritual consistency"
        ]} />
        <p className="text-warm-white/70 mt-6">From Bible study tools to the Victory Assistant, everything is built to help you <span className="text-accent font-semibold">live what you believe</span>.</p>
      </SectionWithImage>

      {/* §7 — TRUTH APPLIED / VICTORY */}
      <VictorySection />

      {/* CTA */}
      <section className="py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Ready to <span className="text-accent">Begin?</span>
            </h2>
            <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">Start exploring the tools, study deeper, and strengthen your preparation.</p>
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

/* ═══ MISSION SECTION ═══ */
function MissionSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-20 md:py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-charcoal-black">
          <img
            src={imgMinisterDeskStudy}
            alt="Young minister studying Bible at desk"
            className="float-right ml-8 mb-6 rounded-lg shadow-2xl w-full sm:w-[45%] object-cover aspect-[4/5]"
            loading="lazy"
            width={640}
            height={800}
          />
          <SectionHeading>Built to Strengthen the Work of <span className="text-accent">the Kingdom</span></SectionHeading>
          <p className="text-base text-charcoal-black/80 mb-6">Apostolic Ministry Hub exists to help ministers and believers:</p>
          <BulletList items={["Study the Word more deeply", "Prepare messages with clarity and structure", "Grow stronger in their walk with God"]} />
          <div className="mt-8 space-y-4 text-charcoal-black/70 leading-relaxed">
            <p>This platform was not created to replace the calling, the burden, or the leading of the Spirit.</p>
            <p>
              We believe that every minister carries a God-given responsibility to study, prepare, and deliver the Word with excellence. 
              The challenge has never been the lack of calling — it's the lack of tools that truly understand the weight of ministry. 
              That's why we built this.
            </p>
            <p>
              Whether you're a seasoned pastor preparing your weekly message or a young minister stepping into your first pulpit assignment, 
              this platform meets you where you are. It helps you organize your study, structure your thoughts, and refine your delivery — 
              so that when you stand before the people, you're not scrambling for notes. You're prepared, confident, and ready to deliver 
              what God has placed on your heart.
            </p>
            <p>
              For believers, it's just as powerful. Not everyone is called to preach, but everyone is called to grow. 
              This platform gives you the tools to study scripture intentionally, apply it to your daily life, 
              and build the kind of consistency that transforms your walk with God from routine into relationship.
            </p>
            <p className="text-accent font-bold text-lg">It was created to support the work — your work, your growth, your calling.</p>
          </div>
          <div className="clear-both" />
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ WHY BUILD THIS ═══ */
function WhyBuildSection() {
  const { ref, isInView } = useSection();
  const timeline = [
    { icon: BookOpen, era: "Traditional", desc: "Stacks of books, concordances, and handwritten notes" },
    { icon: Cpu, era: "Digital", desc: "Bible software, online search, and digital commentaries" },
    { icon: Smartphone, era: "Today", desc: "Intelligent tools that organize, structure, and assist your preparation" },
  ];

  return (
    <section ref={ref} className="py-20 md:py-24 bg-charcoal-black">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-warm-white">
            <SectionHeading>Why Build <span className="text-accent">Something Like This?</span></SectionHeading>
            <p className="text-base text-warm-white/70 mb-6">Every generation has used tools to help them study and teach the Word. There was a time when preparation meant stacks of books, concordances, and handwritten notes.</p>
            <p className="text-base text-warm-white/70 mb-6">Then came digital tools — Bible software, online search, and commentaries at your fingertips.</p>
            <p className="text-accent font-bold text-lg">This platform is simply the next step in that progression.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 40 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.7, delay: 0.2 }} className="space-y-6">
            {timeline.map((item, i) => (
              <div key={i} className="flex items-start gap-5 relative">
                {i < timeline.length - 1 && (
                  <div className="absolute left-6 top-14 w-px h-8 bg-accent/30" />
                )}
                <div className={`w-12 h-12 flex-shrink-0 rounded-lg flex items-center justify-center ${i === 2 ? 'luxury-gradient' : 'bg-accent/10'}`}>
                  <item.icon className={`w-6 h-6 ${i === 2 ? 'text-charcoal-black' : 'text-accent'}`} />
                </div>
                <div>
                  <h4 className={`text-lg font-bold ${i === 2 ? 'text-accent' : 'text-warm-white'}`}>{item.era}</h4>
                  <p className="text-warm-white/60 text-sm">{item.desc}</p>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══ WHAT THIS IS ═══ */
function WhatThisIsSection() {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className="py-20 md:py-24 bg-warm-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-charcoal-black">
          <SectionHeading>What This Is — <span className="text-accent">And What It Is Not</span></SectionHeading>
          
          <p className="text-base text-charcoal-black/80 mb-8 leading-relaxed">
            We understand the hesitation. When people hear the word "technology" and "ministry" in the same sentence, 
            questions come up — and they should. So let us be clear about what this platform is and what it is not.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-10">
            <div className="bg-red-50 border border-red-200 rounded-lg p-8">
              <h3 className="text-xl font-bold text-red-600 mb-6">This is NOT:</h3>
              <BulletList icon="x" items={[
                "A replacement for prayer or time with God",
                "A substitute for revelation or the leading of the Spirit",
                "A system that preaches for you or writes your messages",
                "A shortcut that bypasses the work of ministry",
              ]} />
            </div>
            <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
              <h3 className="text-xl font-bold text-accent mb-6">This IS:</h3>
              <BulletList items={[
                "A study tool that helps you dig deeper into the Word",
                "A preparation system that organizes your thoughts",
                "A way to structure and refine what God gives you",
                "A resource to help you grow and apply the Word consistently",
              ]} />
            </div>
          </div>

          <div className="bg-charcoal-black/5 rounded-lg p-8 space-y-4 text-charcoal-black/80 leading-relaxed">
            <p>
              The burden to preach still comes from God. The revelation still comes through prayer and study. 
              The anointing is still the Holy Ghost.
            </p>
            <p>
              But just like a concordance helps you find scripture, and a commentary gives historical context — 
              this platform helps you organize, prepare, and deliver with greater clarity and consistency.
            </p>
            <p className="text-accent font-bold text-lg">This simply helps you steward it more effectively.</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══ VICTORY SECTION ═══ */
function VictorySection() {
  const { ref, isInView } = useSection();
  const steps = [
    { num: "01", title: "Check In", desc: "Share what you're facing — struggles, patterns, or areas where you need direction." },
    { num: "02", title: "Identify Patterns", desc: "The system helps you recognize recurring struggles and spiritual patterns over time." },
    { num: "03", title: "Receive Scripture", desc: "Get focused, scripture-based direction tailored to your specific situation." },
    { num: "04", title: "Apply Consistently", desc: "Build habits, track growth, and walk in victory over time — not just in a moment." },
  ];

  return (
    <section ref={ref} className="py-20 md:py-24 bg-dark-grey">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-warm-white">
          <div className="text-center mb-12">
            <SectionHeading>Truth Applied to <span className="text-accent">Real Life</span></SectionHeading>
            <p className="text-base text-warm-white/70 max-w-3xl mx-auto">
              The Victory Assistant helps you identify areas of struggle, track patterns, receive scripture-based direction, 
              and build consistency in spiritual disciplines. It's not generic advice — it's the Word applied to your life.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 + i * 0.1 }}
                className="bg-medium-grey border border-accent/20 p-6 text-center transition-all duration-300 hover:border-accent">
                <div className="w-10 h-10 luxury-gradient rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-charcoal-black font-bold text-sm">{step.num}</span>
                </div>
                <h4 className="text-lg font-bold text-warm-white mb-2">{step.title}</h4>
                <p className="text-warm-white/50 text-sm">{step.desc}</p>
              </motion.div>
            ))}
          </div>

          <p className="text-accent font-bold text-lg text-center mt-10">Focused, scripture-based guidance designed to help you walk in victory.</p>
        </motion.div>
      </div>
    </section>
  );
}

function SectionWithImage({ bg, textColor, image, imageAlt, reverse, children }: { bg: string; textColor: string; image: string; imageAlt: string; reverse?: boolean; children: React.ReactNode }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-20 md:py-24 bg-${bg}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className={`text-${textColor} ${reverse ? "lg:order-2" : ""}`}>
            {children}
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.2 }} className={reverse ? "lg:order-1" : ""}>
            <div className="rounded-lg overflow-hidden shadow-2xl">
              <img src={image} alt={imageAlt} className="w-full h-80 object-cover" loading="lazy" width={640} height={640} />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
