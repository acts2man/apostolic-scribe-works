import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, X as XIcon, BookOpen, Mic, Layers, Target, Sparkles, PenTool, FileText, BarChart3, Headphones, Brain, Zap, Search, Languages, CrossIcon, Heart } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgPreaching from "@/assets/img-preaching.jpg";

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

function FeatureCard({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-start gap-4 bg-accent/5 border border-accent/15 rounded-lg p-5">
      <Icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export default function ForMinisters() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="relative pt-36 pb-32 md:pt-44 md:pb-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgPreaching} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/75" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Built for Ministers</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
              Clarity in Preparation. <br className="hidden md:block" />
              Strength in <span className="text-accent">Delivery</span>.
            </h1>
            <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">
              Depth in understanding.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Ministry Requires More */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Ministry Requires More Than <span className="text-accent">Good Intentions</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6 leading-relaxed">Every minister knows the reality.</p>
              <div className="space-y-3 text-charcoal-black/70 text-base leading-relaxed mb-8">
                <p>You can feel a burden… but not know how to structure it.</p>
                <p>You can receive revelation… but struggle to communicate it clearly.</p>
                <p>You can study… but still feel like there's more depth you're not reaching.</p>
              </div>
              <p className="text-base text-charcoal-black/80 mb-6">The challenge is not access to scripture. The challenge is:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                {[
                  { icon: Layers, label: "Organizing what you receive" },
                  { icon: Target, label: "Building it with clarity" },
                  { icon: Sparkles, label: "Delivering it with strength" },
                ].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/20 rounded-lg p-6 text-center">
                    <item.icon className="w-7 h-7 text-accent mx-auto mb-3" />
                    <p className="text-sm font-bold text-charcoal-black/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">That's where Kingdom OS comes in.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Not a Sermon Generator */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>This Is Not a <span className="text-accent">Sermon Generator</span></Heading>
              <p className="text-base text-warm-white/70 mb-6">This system does not replace your calling.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-8">
                <div className="bg-red-950/30 border border-red-500/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-red-400 mb-5">It does not:</h3>
                  <ul className="space-y-3">
                    {["Seek God for you", "Give you revelation", "Stand in the pulpit for you"].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-warm-white/80 text-base">
                        <XIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-accent mb-5">You still:</h3>
                  <ul className="space-y-3">
                    {["Pray", "Study", "Receive", "Preach"].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-warm-white/80 text-base">
                        <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="text-accent font-bold text-lg text-center">What this does is help you build with what you've received.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Sermon Development Engine */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Sermon Development <span className="text-accent">Engine</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">Take what God gives you and build it with structure.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div>
                  <h3 className="text-lg font-bold mb-4 text-charcoal-black/90">Start from:</h3>
                  <div className="grid grid-cols-2 gap-3 mb-8">
                    {[
                      { icon: Heart, label: "A burden" },
                      { icon: BookOpen, label: "A scripture" },
                      { icon: Brain, label: "A thought" },
                      { icon: FileText, label: "A previous message" },
                    ].map((item, i) => <FeatureCard key={i} icon={item.icon} label={item.label} />)}
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold mb-4 text-charcoal-black/90">Develop:</h3>
                  <div className="grid grid-cols-2 gap-3 mb-8">
                    {[
                      { icon: Layers, label: "Clear message flow" },
                      { icon: BarChart3, label: "Structured progression" },
                      { icon: Zap, label: "Strong transitions" },
                      { icon: Target, label: "Intentional buildup" },
                    ].map((item, i) => <FeatureCard key={i} icon={item.icon} label={item.label} />)}
                  </div>
                </div>
              </div>
              <p className="text-charcoal-black/70 text-base mb-2">From opening to altar call, everything becomes clearer.</p>
              <p className="text-charcoal-black/70 text-base mb-2">Not artificial. Not templated.</p>
              <p className="text-accent font-bold text-lg">Structured.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Revelation-Driven */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Revelation-Driven <span className="text-accent">Message Building</span></Heading>
              <div className="space-y-2 text-warm-white/70 text-base mb-8">
                <p>Not just what the text says.</p>
                <p>But what it <span className="text-warm-white font-semibold">means</span>.</p>
                <p>And more importantly — what God is <span className="text-accent font-semibold">revealing</span> through it.</p>
              </div>
              <p className="text-base text-warm-white/70 mb-6">Kingdom OS helps you:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
                {[
                  "Identify the governing truth of a passage",
                  "Uncover the tension inside the message",
                  "Build around real spiritual insight",
                  "Move beyond surface-level preaching",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-warm-white/80 text-sm">{item}</span>
                  </div>
                ))}
              </div>
              <div className="bg-medium-grey border border-accent/20 rounded-lg p-8 text-center">
                <p className="text-warm-white/60 text-base mb-2">Because good messages inform.</p>
                <p className="text-accent font-bold text-lg">But real messages transform.</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Voice Intelligence */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Voice Intelligence <span className="text-accent">System</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-4">Sound like you — not a system.</p>
              <p className="text-base text-charcoal-black/70 mb-8">Upload your past sermons and teachings. The platform learns:</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: Mic, label: "Your cadence" },
                  { icon: Zap, label: "Your flow" },
                  { icon: Layers, label: "Your structure" },
                  { icon: Target, label: "Your emphasis" },
                ].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/15 rounded-lg p-5 text-center">
                    <item.icon className="w-6 h-6 text-accent mx-auto mb-2" />
                    <p className="text-sm font-medium text-charcoal-black/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-base text-charcoal-black/70 mb-2">So when you build messages, they align with how you naturally think and preach.</p>
              <p className="text-charcoal-black/70 text-base mb-2">This is not imitation.</p>
              <p className="text-accent font-bold text-lg">It's refinement.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Deep Study Engine */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Deep Study <span className="text-accent">Engine</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Go beyond surface-level understanding. Study with:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
                {[
                  { icon: Layers, label: "Context-driven breakdowns" },
                  { icon: BarChart3, label: "Structured passage flow" },
                  { icon: Search, label: "Word-level insight" },
                  { icon: Languages, label: "Original language support" },
                  { icon: Sparkles, label: "Revelation-focused interpretation" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-medium-grey border border-warm-white/10 rounded-lg p-5">
                    <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-warm-white/80 text-sm">{item.label}</span>
                  </div>
                ))}
              </div>
              <div className="bg-medium-grey border border-accent/20 rounded-lg p-8">
                <div className="space-y-2 text-warm-white/60 text-base">
                  <p>Not just: <span className="text-warm-white/80">"What does this say?"</span></p>
                  <p>But: <span className="text-accent font-semibold">"What is God doing here?"</span></p>
                  <p><span className="text-accent font-semibold">"What is He trying to produce?"</span></p>
                  <p><span className="text-accent font-semibold">"What is the center of this text?"</span></p>
                </div>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Build From Your Own Revelation */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Build From Your Own <span className="text-accent">Revelation</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6 leading-relaxed">
                Your study doesn't stay separate from your preaching.
              </p>
              <p className="text-base text-charcoal-black/70 mb-6">Highlight. Take notes. Capture insight.</p>
              <div className="bg-accent/5 border border-accent/20 rounded-lg p-8 mb-6">
                <p className="text-accent font-bold text-lg mb-3">Then build a message directly from what you've discovered.</p>
                <p className="text-charcoal-black/70 text-base">Not starting from scratch. Not pulling from templates.</p>
                <p className="text-charcoal-black/80 font-semibold text-base mt-2">But building from your own understanding.</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* From Burden to Pulpit */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>From Burden <span className="text-accent">to Pulpit</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">A simple, clear process:</p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-10">
                {[
                  { num: "01", label: "Start with what God gave you" },
                  { num: "02", label: "Clarify direction and structure" },
                  { num: "03", label: "Build and refine your message" },
                  { num: "04", label: "Preach with confidence and clarity" },
                ].map((step, i) => (
                  <div key={i} className="bg-medium-grey border border-accent/20 rounded-lg p-6 text-center">
                    <div className="w-10 h-10 luxury-gradient rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-charcoal-black font-bold text-sm">{step.num}</span>
                    </div>
                    <p className="text-warm-white/80 text-sm">{step.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-warm-white/60 text-base text-center mb-2">No confusion. No scattered thoughts.</p>
              <p className="text-accent font-bold text-lg text-center">Just clarity.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* More Than Messages + Real Goal */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>This Is About More Than <span className="text-accent">Messages</span></Heading>
              <div className="space-y-2 text-charcoal-black/70 text-base mb-8">
                <p>You don't just preach sermons. You shape lives. You carry responsibility.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-14">
                <div className="bg-charcoal-black/5 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-charcoal-black/60 mb-4">This is not just about:</h3>
                  <ul className="space-y-2 text-charcoal-black/60 text-base">
                    <li>Writing better outlines</li>
                    <li>Organizing thoughts</li>
                  </ul>
                </div>
                <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-accent mb-4">This is about:</h3>
                  <ul className="space-y-2">
                    {["Preaching with clarity", "Teaching with depth", "Communicating truth effectively"].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-charcoal-black/80 text-base">
                        <CheckCircle className="w-4 h-4 text-accent" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <Heading>The Real <span className="text-accent">Goal</span></Heading>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { before: "Not more messages.", after: "Better ones." },
                  { before: "Not more content.", after: "Stronger impact." },
                ].map((item, i) => (
                  <div key={i} className="bg-charcoal-black/5 rounded-lg p-6">
                    <p className="text-charcoal-black/50 text-base mb-1">{item.before}</p>
                    <p className="text-accent font-bold text-lg">{item.after}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 bg-accent/5 border border-accent/20 rounded-lg p-8">
                <p className="text-charcoal-black/70 text-base mb-2">Not just speaking. But communicating truth in a way that:</p>
                <div className="flex flex-wrap gap-3 mt-4">
                  {["Is clear", "Is structured", "Reaches people", "Produces response"].map((item, i) => (
                    <span key={i} className="bg-accent/10 text-accent font-semibold text-sm px-4 py-2 rounded-full">{item}</span>
                  ))}
                </div>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* If You're Serious */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <Fade>
            <div className="text-warm-white text-center">
              <Heading>If You're Serious About <span className="text-accent">Ministry</span></Heading>
              <p className="text-base text-warm-white/70 mb-4">This system was built for you.</p>
              <p className="text-base text-warm-white/60 mb-8">Not to replace what you do. But to help you do it:</p>
              <div className="space-y-3">
                {["Clearer", "Stronger", "More effectively"].map((item, i) => (
                  <p key={i} className="text-accent font-bold text-xl">{item}</p>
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
              Start Building With <span className="text-accent">Clarity</span>
            </h2>
            <p className="text-base text-warm-white/70 max-w-2xl mx-auto mb-12">Step into a better way to prepare, structure, and deliver.</p>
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
