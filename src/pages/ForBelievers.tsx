import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, BookOpen, Search, Sparkles, Target, Heart, Shield, Eye, PenTool, BarChart3, Layers } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgBelieverStudy from "@/assets/img-believer-study.jpg";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function Heading({ children }: { children: React.ReactNode }) {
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

export default function ForBelievers() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgBelieverStudy} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/75" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Built for Believers</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
              Grow Deeper. Walk Stronger. <br className="hidden md:block" />
              Live With <span className="text-accent">Clarity</span>.
            </h1>
          </motion.div>
        </div>
      </section>

      {/* Spiritual Growth Is Not Automatic */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Spiritual Growth Is Not <span className="text-accent">Automatic</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6">Every believer faces the same reality.</p>
              <div className="space-y-3 text-charcoal-black/70 text-base leading-relaxed mb-8">
                <p>You can hear the Word…</p>
                <p>You can read the Bible…</p>
                <p>You can even feel conviction…</p>
                <p className="font-semibold text-charcoal-black">But still struggle to grow consistently.</p>
              </div>
              <p className="text-base text-charcoal-black/80 mb-6">Why? Because growth is not just about hearing truth. It's about:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                {[
                  { icon: BookOpen, label: "Understanding it" },
                  { icon: Target, label: "Applying it" },
                  { icon: Heart, label: "Living it" },
                ].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/20 rounded-lg p-6 text-center">
                    <item.icon className="w-7 h-7 text-accent mx-auto mb-3" />
                    <p className="text-sm font-bold text-charcoal-black/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-charcoal-black/70 text-base">And most people don't have a system to do that.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Not Just a Bible Tool */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>This Is Not Just a <span className="text-accent">Bible Tool</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Kingdom OS is not just for reading scripture. It's built to help you:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  { icon: BookOpen, label: "Understand what you're reading" },
                  { icon: Eye, label: "See what God is revealing" },
                  { icon: Target, label: "Apply truth to your life" },
                  { icon: BarChart3, label: "Grow in consistency and strength" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                    <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-warm-white/80 text-sm font-medium">{item.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">This is about your walk with God.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Study With Depth */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Study With Depth and <span className="text-accent">Clarity</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">Stop skimming scripture. Start understanding it. With the Study Engine, you can:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
                {[
                  "Break down verses and passages",
                  "Understand context and meaning",
                  "Explore deeper insights",
                  "See how scripture connects",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>
              <div className="bg-charcoal-black/5 rounded-lg p-8">
                <p className="text-charcoal-black/60 text-base mb-2">Not just: "What does this say?"</p>
                <p className="text-accent font-semibold text-base mb-1">But: "What is God showing me?"</p>
                <p className="text-accent font-semibold text-base">"What is He trying to produce in my life?"</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Real Spiritual Growth */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white text-center max-w-3xl mx-auto">
              <Heading>Real Spiritual <span className="text-accent">Growth</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Truth is not meant to stay in your mind. It's meant to change your life.</p>
              <p className="text-base text-warm-white/60 mb-6">Kingdom OS helps you move from:</p>
              <div className="space-y-4 mb-8">
                {[
                  { from: "Hearing", to: "Understanding" },
                  { from: "Understanding", to: "Application" },
                  { from: "Application", to: "Transformation" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-center gap-4">
                    <span className="text-warm-white/50 text-base">{item.from}</span>
                    <ArrowRight className="w-5 h-5 text-accent" />
                    <span className="text-accent font-bold text-base">{item.to}</span>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Because growth is intentional.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Victory Assistant */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Victory <span className="text-accent">Assistant</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6">This is where your walk becomes real.</p>
              <p className="text-base text-charcoal-black/70 mb-4">Everyone faces struggles, patterns, cycles, and battles.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-10">
                <div className="bg-charcoal-black/5 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-charcoal-black/60 mb-5">The problem is most people:</h3>
                  <ul className="space-y-3">
                    {["Don't recognize patterns", "Don't know what to do next", "Rely on feelings instead of truth"].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-charcoal-black/60 text-base">
                        <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-accent mb-5">The Victory Assistant helps you:</h3>
                  <ul className="space-y-3">
                    {[
                      "Identify what you're dealing with",
                      "Understand why it keeps happening",
                      "Apply scripture to your situation",
                      "Build real, consistent victory",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-charcoal-black/80 text-base">
                        <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="text-charcoal-black/60 text-base mb-2">Not temporary motivation.</p>
              <p className="text-accent font-bold text-lg">Real direction.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Track Your Growth */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Track Your <span className="text-accent">Growth</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Your walk with God shouldn't feel random. With Kingdom OS, you can:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  { icon: Shield, label: "Track spiritual battles" },
                  { icon: BarChart3, label: "See patterns over time" },
                  { icon: Sparkles, label: "Capture what God shows you" },
                  { icon: Layers, label: "Build consistency in your life" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                    <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-warm-white/80 text-sm font-medium">{item.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Growth becomes visible.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Capture What God Gives You */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Capture What God <span className="text-accent">Gives You</span></Heading>
              <div className="space-y-3 text-charcoal-black/70 text-base mb-8 leading-relaxed">
                <p>Have you ever read something and felt it hit you… but forgot it later?</p>
                <p>Had a moment of clarity… but didn't hold onto it?</p>
              </div>
              <p className="text-base text-charcoal-black/80 mb-6">Now you can:</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: BookOpen, label: "Highlight scripture" },
                  { icon: Sparkles, label: "Save insights" },
                  { icon: PenTool, label: "Write notes" },
                  { icon: Layers, label: "Build understanding" },
                ].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/15 rounded-lg p-5 text-center">
                    <item.icon className="w-6 h-6 text-accent mx-auto mb-2" />
                    <p className="text-sm font-medium text-charcoal-black/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Nothing gets lost.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* From Truth to Transformation */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <Fade>
            <div className="text-warm-white text-center">
              <Heading>From Truth to <span className="text-accent">Transformation</span></Heading>
              <p className="text-base text-warm-white/70 mb-6">This platform is built around one simple idea:</p>
              <p className="text-accent font-bold text-xl mb-8">Truth is meant to be lived.</p>
              <div className="space-y-2 text-warm-white/50 text-base">
                <p>Not just read.</p>
                <p>Not just heard.</p>
                <p>Not just understood.</p>
                <p className="text-accent font-bold text-lg pt-2">Lived.</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* What You'll Experience */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>What You'll <span className="text-accent">Experience</span></Heading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-14">
                {[
                  "Clarity in what you're reading",
                  "Direction in what you're facing",
                  "Consistency in how you grow",
                  "Strength in your walk with God",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>

              <Heading>This Is For You <span className="text-accent">If…</span></Heading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-14">
                {[
                  "You want to understand scripture deeper",
                  "You want to grow in your relationship with God",
                  "You're tired of repeating the same cycles",
                  "You want real direction, not just encouragement",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-charcoal-black/5 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>

              <Heading>The Real <span className="text-accent">Goal</span></Heading>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {[
                  { before: "Not more knowledge.", after: "Transformation." },
                  { before: "Not just information.", after: "Formation." },
                ].map((item, i) => (
                  <div key={i} className="bg-charcoal-black/5 rounded-lg p-6">
                    <p className="text-charcoal-black/50 text-base mb-1">{item.before}</p>
                    <p className="text-accent font-bold text-lg">{item.after}</p>
                  </div>
                ))}
              </div>
              <p className="text-charcoal-black/70 text-base mb-3">A life that reflects:</p>
              <div className="flex flex-wrap gap-3">
                {["Truth", "Consistency", "Strength", "The nature of God"].map((item, i) => (
                  <span key={i} className="bg-accent/10 text-accent font-semibold text-sm px-4 py-2 rounded-full">{item}</span>
                ))}
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-dark-grey">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-warm-white mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Start Growing With <span className="text-accent">Intention</span>
            </h2>
            <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">Step into a better way to study, apply, and walk in truth.</p>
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
