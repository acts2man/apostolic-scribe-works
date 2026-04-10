import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { CheckCircle, X as XIcon, ArrowRight } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgBibleStudy from "@/assets/img-bible-study.jpg";
import imgPreaching from "@/assets/img-preaching.jpg";
import imgPrayer from "@/assets/img-prayer.jpg";
import imgChurch from "@/assets/img-church-interior.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-8">{children}</h2>;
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

      {/* Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgChurch} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/80" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-4">
              About <span className="text-accent">Apostolic Ministry Hub</span>
            </h1>
            <p className="text-lg text-warm-white/50 max-w-2xl mx-auto">
              A ministry operating system built to support your calling — not replace it.
            </p>
          </motion.div>
        </div>
      </section>

      {/* §1 — MISSION */}
      <SectionWithImage bg="warm-white" textColor="charcoal-black" image={imgBibleStudy} imageAlt="Bible study">
        <SectionHeading>Built to Strengthen the Work of <span className="text-accent">the Kingdom</span></SectionHeading>
        <p className="text-base text-charcoal-black/80 mb-6">Apostolic Ministry Hub exists to help ministers and believers:</p>
        <BulletList items={["Study the Word more deeply", "Prepare messages with clarity and structure", "Grow stronger in their walk with God"]} />
        <div className="mt-8 space-y-2 text-charcoal-black/70">
          <p>This platform was not created to replace the calling, the burden, or the leading of the Spirit.</p>
          <p className="text-accent font-bold text-lg">It was created to support it.</p>
        </div>
      </SectionWithImage>

      {/* §2 — WHY */}
      <Section bg="charcoal-black" textColor="warm-white">
        <SectionHeading>Why Build <span className="text-accent">Something Like This?</span></SectionHeading>
        <p className="text-base text-warm-white/70 mb-6">Every generation has used tools to help them study and teach the Word. There was a time when preparation meant stacks of books, concordances, and handwritten notes.</p>
        <p className="text-base text-warm-white/70 mb-6">Then came digital tools — Bible software, online search, and commentaries at your fingertips.</p>
        <p className="text-accent font-bold text-lg">This platform is simply the next step in that progression.</p>
      </Section>

      {/* §3 — WHAT THIS IS */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>What This Is — <span className="text-accent">And What It Is Not</span></SectionHeading>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h3 className="text-xl font-bold text-red-500/80 mb-6">This is NOT:</h3>
            <BulletList icon="x" items={["A replacement for prayer", "A replacement for revelation", "A system that preaches for you", "A substitute for time with God"]} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-accent mb-6">This IS:</h3>
            <BulletList items={["A study tool", "A preparation system", "A way to organize and structure what God gives you", "A resource to help you grow and apply the Word"]} />
          </div>
        </div>
        <p className="text-accent font-bold text-lg mt-8">This simply helps you steward it more effectively.</p>
      </Section>

      {/* §4 — HOW IT HELPS */}
      <SectionWithImage bg="dark-grey" textColor="warm-white" image={imgPreaching} imageAlt="Minister preaching" reverse>
        <SectionHeading>Designed to Assist, <span className="text-accent">Not Replace</span></SectionHeading>
        <p className="text-base text-warm-white/70 mb-6">This platform helps by:</p>
        <BulletList items={["Organizing your study in one place", "Helping structure your thoughts clearly", "Providing tools to refine and strengthen your message", "Giving you access to deeper insight faster"]} />
        <p className="text-accent font-bold text-lg mt-6">It supports the work.</p>
      </SectionWithImage>

      {/* §5-§8 simplified */}
      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>For Those Called <span className="text-accent">to Preach</span></SectionHeading>
        <p className="text-base text-charcoal-black/80 mb-6">Preparing to preach requires clarity, structure, consistency, and time. This system helps you build messages, develop outlines, refine delivery, and stay consistent.</p>
        <p className="text-accent font-bold">Not by replacing your voice — but by helping you sharpen it.</p>
      </Section>

      <SectionWithImage bg="charcoal-black" textColor="warm-white" image={imgPrayer} imageAlt="Person praying">
        <SectionHeading>For Those Who Want <span className="text-accent">to Grow</span></SectionHeading>
        <p className="text-base text-warm-white/70 mb-6">This platform is for anyone who wants to understand the Bible more clearly, study with intention, and grow spiritually in a real way.</p>
        <p className="text-warm-white/70">From Bible study tools to the Victory Assistant, everything is built to help you <span className="text-accent font-semibold">live what you believe</span>.</p>
      </SectionWithImage>

      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>Truth Applied to <span className="text-accent">Real Life</span></SectionHeading>
        <p className="text-base text-charcoal-black/80 mb-6">The Victory Assistant helps you identify areas of struggle, track patterns, receive scripture-based direction, and build consistency in spiritual disciplines.</p>
        <p className="text-accent font-bold">Focused, scripture-based guidance designed to help you walk in victory.</p>
      </Section>

      <Section bg="deep-graphite" textColor="warm-white">
        <SectionHeading>Rooted in <span className="text-accent">Apostolic Truth</span></SectionHeading>
        <p className="text-base text-warm-white/70 mb-6">This platform is built with a clear doctrinal foundation. We believe:</p>
        <BulletList items={["In the oneness of God", "In the power of the new birth", "In the authority of the Word of God", "In a life of holiness and transformation"]} />
      </Section>

      <Section bg="warm-white" textColor="charcoal-black">
        <SectionHeading>A Tool <span className="text-accent">in Your Hands</span></SectionHeading>
        <p className="text-base text-charcoal-black/80 mb-6">At the end of the day, this is a tool. It simply helps you do what you are already called to do — <span className="text-accent font-bold">with greater clarity, structure, and consistency.</span></p>
      </Section>

      {/* CTA */}
      <section className="py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white">
              Ready to <span className="text-accent">Begin?</span>
            </h2>
            <p className="text-base text-warm-white/70 max-w-2xl mx-auto">Start exploring the tools, study deeper, and strengthen your preparation.</p>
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

function SectionWithImage({ bg, textColor, image, imageAlt, reverse, children }: { bg: string; textColor: string; image: string; imageAlt: string; reverse?: boolean; children: React.ReactNode }) {
  const { ref, isInView } = useSection();
  return (
    <section ref={ref} className={`py-20 md:py-24 bg-${bg}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <div className={`grid grid-cols-1 lg:grid-cols-2 gap-16 items-center ${reverse ? "lg:flex-row-reverse" : ""}`}>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className={`text-${textColor} ${reverse ? "lg:order-2" : ""}`}>
            {children}
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.7, delay: 0.2 }} className={reverse ? "lg:order-1" : ""}>
            <div className="rounded-lg overflow-hidden shadow-2xl">
              <img src={image} alt={imageAlt} className="w-full h-72 object-cover" loading="lazy" width={640} height={640} />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
