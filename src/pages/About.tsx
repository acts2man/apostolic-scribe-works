import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { CheckCircle, X as XIcon, ArrowRight } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-8">
      {children}
    </h2>
  );
}

function BulletList({ items, icon = "check" }: { items: string[]; icon?: "check" | "x" }) {
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 text-lg">
          {icon === "check" ? (
            <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
          ) : (
            <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-1" />
          )}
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

      {/* ══ PAGE HERO ══ */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-deep-graphite to-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.div initial={{ width: 0 }} animate={{ width: 100 }} transition={{ duration: 0.8, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto mb-10" />
            <h1 className="text-5xl md:text-7xl font-bold text-warm-white mb-6">
              About <span className="text-accent gold-glow">Apostolic Ministry Hub</span>
            </h1>
            <p className="text-xl text-warm-white/50 max-w-3xl mx-auto leading-relaxed">
              A ministry operating system built to support your calling — not replace it.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ══ §1 — MISSION ══ */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>
          Built to Strengthen the Work of <span className="text-accent">the Kingdom</span>
        </SectionHeading>
        <p className="text-lg text-charcoal-black/80 mb-8">Apostolic Ministry Hub exists to help ministers and believers:</p>
        <BulletList items={[
          "Study the Word more deeply",
          "Prepare messages with clarity and structure",
          "Grow stronger in their walk with God",
        ]} />
        <div className="mt-10 space-y-2 text-lg text-charcoal-black/70">
          <p>This platform was not created to replace the calling, the burden, or the leading of the Spirit.</p>
          <p className="text-accent font-bold text-xl">It was created to support it.</p>
        </div>
      </Section>

      {/* ══ §2 — WHY THIS EXISTS ══ */}
      <Section bg="charcoal-black" textColor="warm-white">
        <SectionHeading>
          Why Build <span className="text-accent">Something Like This?</span>
        </SectionHeading>
        <p className="text-lg text-warm-white/70 mb-8">Every generation has used tools to help them study and teach the Word.</p>
        <p className="text-lg text-warm-white/70 mb-6">There was a time when preparation meant:</p>
        <BulletList items={["Stacks of books", "Concordances and lexicons", "Handwritten notes and outlines"]} />
        <p className="text-lg text-warm-white/70 mt-8 mb-6">Then came digital tools:</p>
        <BulletList items={["Bible software", "Online search", "Commentaries at your fingertips"]} />
        <p className="text-lg text-warm-white/70 mt-8">Each step made it easier to access truth, organize thoughts, and prepare effectively.</p>
        <p className="text-accent font-bold text-xl mt-4">This platform is simply the next step in that progression.</p>
      </Section>

      {/* ══ §3 — WHAT THIS IS / IS NOT ══ */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>
          What This Is — <span className="text-accent">And What It Is Not</span>
        </SectionHeading>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h3 className="text-2xl font-bold text-red-500/80 mb-6">This is NOT:</h3>
            <BulletList icon="x" items={[
              "A replacement for prayer",
              "A replacement for revelation",
              "A system that preaches for you",
              "A substitute for time with God",
            ]} />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-accent mb-6">This IS:</h3>
            <BulletList items={[
              "A study tool",
              "A preparation system",
              "A way to organize and structure what God gives you",
              "A resource to help you grow and apply the Word",
            ]} />
          </div>
        </div>
        <div className="mt-12 space-y-2 text-lg text-charcoal-black font-medium">
          <p>You still seek God.</p>
          <p>You still receive the burden.</p>
          <p>You still preach the message.</p>
          <p className="text-accent font-bold text-xl pt-2">This simply helps you steward it more effectively.</p>
        </div>
      </Section>

      {/* ══ §4 — HOW IT HELPS ══ */}
      <Section bg="dark-grey" textColor="warm-white">
        <SectionHeading>
          Designed to Assist, <span className="text-accent">Not Replace</span>
        </SectionHeading>
        <p className="text-lg text-warm-white/70 mb-8">With the amount of information available today, preparation can become overwhelming.</p>
        <p className="text-lg text-warm-white/70 mb-6">This platform helps by:</p>
        <BulletList items={[
          "Organizing your study in one place",
          "Helping structure your thoughts clearly",
          "Providing tools to refine and strengthen your message",
          "Giving you access to deeper insight faster",
        ]} />
        <div className="mt-10 space-y-2 text-lg text-warm-white/60">
          <p>It does not create the calling.</p>
          <p className="text-accent font-bold text-xl">It supports the work.</p>
        </div>
      </Section>

      {/* ══ §5 — FOR MINISTERS ══ */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>
          For Those Called <span className="text-accent">to Preach</span>
        </SectionHeading>
        <p className="text-lg text-charcoal-black/80 mb-6">Preparing to preach is more than assembling points. It requires:</p>
        <BulletList items={["Clarity", "Structure", "Consistency", "And time"]} />
        <p className="text-lg text-charcoal-black/80 mt-8 mb-6">This system helps you:</p>
        <BulletList items={[
          "Build messages from a burden or scripture",
          "Develop clear outlines",
          "Refine delivery and flow",
          "Stay consistent in preparation",
        ]} />
        <div className="mt-10 space-y-2 text-lg text-charcoal-black/70">
          <p>Not by replacing your voice —</p>
          <p className="text-accent font-bold text-xl">but by helping you sharpen it.</p>
        </div>
      </Section>

      {/* ══ §6 — FOR BELIEVERS ══ */}
      <Section bg="charcoal-black" textColor="warm-white">
        <SectionHeading>
          For Those Who Want <span className="text-accent">to Grow</span>
        </SectionHeading>
        <p className="text-lg text-warm-white/70 mb-6">This platform isn't only for ministers. It's for anyone who wants to:</p>
        <BulletList items={[
          "Understand the Bible more clearly",
          "Study with intention",
          "Apply scripture to their life",
          "Grow spiritually in a real way",
        ]} />
        <p className="text-lg text-warm-white/70 mt-8">From Bible study tools to the Victory Assistant, everything is built to help you <span className="text-accent font-semibold">live what you believe</span>.</p>
      </Section>

      {/* ══ §7 — VICTORY ASSISTANT ══ */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>
          Truth Applied to <span className="text-accent">Real Life</span>
        </SectionHeading>
        <div className="space-y-2 text-lg text-charcoal-black/80 mb-8">
          <p>The Word of God is not just meant to be studied.</p>
          <p className="font-semibold text-charcoal-black">It's meant to be lived.</p>
        </div>
        <p className="text-lg text-charcoal-black/80 mb-6">The Victory Assistant is designed to help you:</p>
        <BulletList items={[
          "Identify areas of struggle",
          "Track patterns in your walk with God",
          "Receive scripture-based direction",
          "Build consistency in spiritual disciplines",
        ]} />
        <div className="mt-10 space-y-2 text-lg text-charcoal-black/70">
          <p>This isn't generic advice.</p>
          <p className="text-accent font-bold text-xl">It is focused, scripture-based guidance designed to help you walk in victory.</p>
        </div>
      </Section>

      {/* ══ §8 — FOUNDATION ══ */}
      <Section bg="deep-graphite" textColor="warm-white">
        <SectionHeading>
          Rooted in <span className="text-accent">Apostolic Truth</span>
        </SectionHeading>
        <p className="text-lg text-warm-white/70 mb-8">This platform is built with a clear doctrinal foundation. We believe:</p>
        <BulletList items={[
          "In the oneness of God",
          "In the power of the new birth",
          "In the authority of the Word of God",
          "In a life of holiness and transformation",
        ]} />
        <p className="text-lg text-warm-white/70 mt-8">Everything within this system is designed to align with and support those principles.</p>
      </Section>

      {/* ══ §9 — FINAL STATEMENT ══ */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>
          A Tool <span className="text-accent">in Your Hands</span>
        </SectionHeading>
        <p className="text-lg text-charcoal-black/80 mb-6">At the end of the day, this is a tool. It does not replace:</p>
        <BulletList items={[
          "Your walk with God",
          "Your time in prayer",
          "Your responsibility to study the Word",
        ]} />
        <p className="text-lg text-charcoal-black/80 mt-8">
          It simply helps you do what you are already called to do —{" "}
          <span className="text-accent font-bold">with greater clarity, structure, and consistency.</span>
        </p>
      </Section>

      {/* ══ CTA ══ */}
      <section className="relative py-32 bg-charcoal-black overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-black/90 via-charcoal-black/85 to-charcoal-black/90" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="text-center space-y-10">
            <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.3 }} className="h-0.5 luxury-gradient mx-auto max-w-xs" />
            <h2 className="text-5xl md:text-7xl font-bold text-warm-white leading-tight">
              Ready to <span className="text-accent gold-glow">Begin?</span>
            </h2>
            <p className="text-xl text-warm-white/70 max-w-2xl mx-auto">
              Start exploring the tools, study deeper, and strengthen your preparation.
            </p>
            <Link to="/auth">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="group inline-flex items-center gap-3 px-10 py-5 luxury-gradient text-charcoal-black text-sm tracking-widest font-bold transition-all duration-300 hover:shadow-[0_0_60px_rgba(199,167,74,0.6)]">
                GET STARTED FREE <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-2" />
              </motion.button>
            </Link>
            <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.5 }} className="h-0.5 luxury-gradient mx-auto max-w-xs" />
          </motion.div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

/* ── Reusable section wrapper ── */
function Section({ bg, textColor, children }: { bg: string; textColor: string; children: React.ReactNode }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-24 md:py-32 bg-${bg}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className={`text-${textColor}`}
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
