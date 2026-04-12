import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CheckCircle, BookOpen, Mic, Brain, Shield, Sparkles, PenTool, Layers, Target, Eye, BarChart3, FileText, Heart, Zap, Search, Languages } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

function useSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return { ref, isInView };
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-8" style={{ fontFamily: "'Playfair Display', serif" }}>{children}</h2>;
}

function Fade({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { ref, isInView } = useSection();
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className={className}>
      {children}
    </motion.div>
  );
}

function FeatureCard({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-4">
      <Icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section className="pt-36 pb-32 md:pt-44 md:pb-40 bg-gradient-to-b from-deep-graphite to-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Features</p>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
              Everything You Need in <span className="text-accent">One System</span>
            </h1>
            <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">
              Study, build, grow, and walk in truth.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Complete System */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>A Complete <span className="text-accent">Kingdom System</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">Kingdom OS is not a collection of disconnected tools. It is a fully integrated system designed to help you:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  { icon: BookOpen, label: "Study scripture with depth" },
                  { icon: Layers, label: "Build messages with clarity" },
                  { icon: Heart, label: "Grow in your personal walk" },
                  { icon: Target, label: "Apply truth consistently" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Every feature is connected.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Sermon Development Engine */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Sermon Development <span className="text-accent">Engine</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Build messages with clarity, structure, and purpose.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-8">
                <div>
                  <h3 className="text-lg font-bold text-warm-white/90 mb-4">Start from:</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: Heart, label: "A burden" },
                      { icon: BookOpen, label: "A scripture" },
                      { icon: Brain, label: "A topic" },
                      { icon: FileText, label: "A previous message" },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3 bg-medium-grey border border-warm-white/10 rounded-lg p-4">
                        <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <span className="text-warm-white/80 text-sm">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-warm-white/90 mb-4">Develop:</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: Layers, label: "Clear message flow" },
                      { icon: BarChart3, label: "Structured progression" },
                      { icon: Zap, label: "Strong transitions" },
                      { icon: Target, label: "Intentional buildup" },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3 bg-medium-grey border border-warm-white/10 rounded-lg p-4">
                        <item.icon className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <span className="text-warm-white/80 text-sm">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-warm-white/60 text-base mb-2">This is not about generating sermons.</p>
              <p className="text-accent font-bold text-lg">It's about building them better.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Revelation Engine */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Revelation <span className="text-accent">Engine</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">Go beyond surface-level understanding. This system helps uncover:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  "The governing truth of a passage",
                  "The deepest spiritual tension",
                  "What God is revealing",
                  "What the text is trying to produce",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-charcoal-black/60 text-base mb-2">Not just explanation.</p>
              <p className="text-accent font-bold text-lg">Revelation.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Voice Intelligence */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Voice Intelligence <span className="text-accent">System</span></Heading>
              <p className="text-base text-warm-white/70 mb-4">Your voice — refined, not replaced.</p>
              <p className="text-base text-warm-white/60 mb-8">Upload past sermons and teachings. The system learns:</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: Mic, label: "Your cadence" },
                  { icon: Layers, label: "Your structure" },
                  { icon: Zap, label: "Your flow" },
                  { icon: Target, label: "Your emphasis" },
                ].map((item, i) => (
                  <div key={i} className="bg-medium-grey border border-warm-white/10 rounded-lg p-5 text-center">
                    <item.icon className="w-6 h-6 text-accent mx-auto mb-2" />
                    <p className="text-sm font-medium text-warm-white/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-warm-white/60 text-base mb-2">No templates. No artificial tone.</p>
              <p className="text-accent font-bold text-lg">Just clarity in your own voice.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Study Engine */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Study <span className="text-accent">Engine</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">A structured approach to understanding scripture. Study with multiple modes:</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-10">
                {["Verse Study", "Word Study", "Passage Study", "Context Study", "Theme Study", "Character Study"].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/15 rounded-lg p-4 text-center">
                    <p className="text-sm font-bold text-charcoal-black/80">{item}</p>
                  </div>
                ))}
              </div>
              <p className="text-base text-charcoal-black/80 mb-6">Go deeper with:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  { icon: Layers, label: "Context and structure" },
                  { icon: Languages, label: "Greek and Hebrew insights" },
                  { icon: Search, label: "Cross-references" },
                  { icon: Sparkles, label: "Revelation-focused interpretation" },
                ].map((item, i) => (
                  <FeatureCard key={i} icon={item.icon} label={item.label} />
                ))}
              </div>
              <div className="bg-charcoal-black/5 rounded-lg p-8">
                <p className="text-charcoal-black/60 text-base mb-2">Not just: "What does this say?"</p>
                <p className="text-accent font-bold text-lg">But: "What is God revealing?"</p>
              </div>
            </div>
          </Fade>
        </div>
      </section>

      {/* Notes + Notes-to-Message */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Notes & Highlight <span className="text-accent">System</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Capture what God gives you — in real time.</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: Sparkles, label: "Highlight key insights" },
                  { icon: BookOpen, label: "Save important passages" },
                  { icon: PenTool, label: "Write personal notes" },
                  { icon: Layers, label: "Organize everything" },
                ].map((item, i) => (
                  <div key={i} className="bg-medium-grey border border-warm-white/10 rounded-lg p-5 text-center">
                    <item.icon className="w-6 h-6 text-accent mx-auto mb-2" />
                    <p className="text-sm font-medium text-warm-white/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg mb-14">Everything is connected.</p>

              <Heading>Notes-to-Message <span className="text-accent">Workflow</span></Heading>
              <p className="text-base text-warm-white/70 mb-6">Turn your study into structured messages.</p>
              <p className="text-base text-warm-white/60 mb-6">Take your notes, highlights, and captured insights and build:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {["Message outlines", "Structured flows", "Full sermons"].map((item, i) => (
                  <div key={i} className="bg-medium-grey border border-accent/20 rounded-lg p-5 text-center">
                    <p className="text-accent font-bold text-sm">{item}</p>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Built from your understanding — not from scratch.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Victory Assistant + Growth Tracking */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Victory <span className="text-accent">Assistant</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-8">A system for real spiritual growth and consistency.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {[
                  "Identify patterns in your life",
                  "Track struggles over time",
                  "Receive scripture-based direction",
                  "Build intentional pathways forward",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-accent/5 border border-accent/15 rounded-lg p-5">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-charcoal-black/80">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-charcoal-black/60 text-base mb-2">Not surface-level encouragement.</p>
              <p className="text-accent font-bold text-lg mb-14">Truth applied to real life.</p>

              <Heading>Growth <span className="text-accent">Tracking</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6">Make your spiritual growth visible. Track:</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: Shield, label: "Struggles" },
                  { icon: BarChart3, label: "Progress" },
                  { icon: Eye, label: "Patterns" },
                  { icon: Target, label: "Consistency" },
                ].map((item, i) => (
                  <div key={i} className="bg-accent/5 border border-accent/15 rounded-lg p-5 text-center">
                    <item.icon className="w-6 h-6 text-accent mx-auto mb-2" />
                    <p className="text-sm font-medium text-charcoal-black/80">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-accent font-bold text-lg">Growth becomes clear.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Revelation-Level Tools + Seamless Workflow */}
      <section className="py-20 md:py-24 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-warm-white">
              <Heading>Revelation-Level <span className="text-accent">Study Tools</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Designed to go deeper than traditional tools.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-14">
                <div className="bg-medium-grey border border-warm-white/10 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-warm-white/60 mb-4">Not just:</h3>
                  <ul className="space-y-2 text-warm-white/50 text-base">
                    <li>Definitions</li>
                    <li>Summaries</li>
                    <li>Commentary</li>
                  </ul>
                </div>
                <div className="bg-accent/5 border border-accent/20 rounded-lg p-8">
                  <h3 className="text-lg font-bold text-accent mb-4">But:</h3>
                  <ul className="space-y-2">
                    {["Divine intent", "Formation focus", "Transformation pathways"].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-warm-white/80 text-base">
                        <CheckCircle className="w-4 h-4 text-accent" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="text-accent font-bold text-lg mb-14">Because scripture is not just information. It is revelation.</p>

              <Heading>Seamless <span className="text-accent">Workflow</span></Heading>
              <p className="text-base text-warm-white/70 mb-8">Everything works together.</p>
              <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-8">
                {["Study", "Capture", "Build", "Apply"].map((step, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="bg-medium-grey border border-accent/20 rounded-lg px-6 py-4 text-center">
                      <p className="text-accent font-bold text-sm">{step}</p>
                    </div>
                    {i < 3 && <ArrowRight className="w-5 h-5 text-accent hidden md:block" />}
                  </div>
                ))}
              </div>
              <p className="text-warm-white/60 text-base text-center mb-2">No switching between tools. No disconnected processes.</p>
              <p className="text-accent font-bold text-lg text-center">One system.</p>
            </div>
          </Fade>
        </div>
      </section>

      {/* Built For + The Difference */}
      <section className="py-20 md:py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Fade>
            <div className="text-charcoal-black">
              <Heading>Built for Ministers and <span className="text-accent">Believers</span></Heading>
              <p className="text-base text-charcoal-black/80 mb-6">Whether you're preparing a message, studying scripture, working through struggles, or growing in your walk with God — this system adapts to you.</p>

              <div className="mb-14" />

              <Heading>The <span className="text-accent">Difference</span></Heading>
              <p className="text-base text-charcoal-black/70 mb-6">Most tools give you information. Kingdom OS gives you:</p>
              <div className="flex flex-wrap gap-3">
                {["Structure", "Clarity", "Direction", "Consistency", "Transformation"].map((item, i) => (
                  <span key={i} className="bg-accent/10 text-accent font-semibold text-sm px-5 py-2.5 rounded-full">{item}</span>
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
              Start Using the Full <span className="text-accent">System</span>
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
