import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Mic2, Library, Brain, ChevronRight, Sparkles, Users, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import flameLogo from "@/assets/flame-logo.webp";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  }),
};

const features = [
  {
    icon: BookOpen,
    title: "Deep Bible Study",
    desc: "Commentary, Greek/Hebrew tools, cross-references, and verse-linked notes in one seamless reader.",
  },
  {
    icon: Mic2,
    title: "Sermon Builder",
    desc: "Generate outlines, illustrations, and altar-call closings from a topic or scripture — shaped by your voice.",
  },
  {
    icon: Brain,
    title: "A System That Knows You",
    desc: "Upload your sermons. The system learns your cadence, theology, and style for personalized assistance.",
  },
  {
    icon: Library,
    title: "Apostolic Library",
    desc: "Curated doctrinal resources, sermon archives, and author collections rooted in Apostolic truth.",
  },
  {
    icon: Sparkles,
    title: "Topics & Illustrations",
    desc: "Explore ideas by theme, audience, and moment. Find the perfect story for your next message.",
  },
  {
    icon: Users,
    title: "Victory Assistant",
    desc: "Pattern-aware spiritual guidance. Track battles, find scripture, and walk through challenges with intention.",
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-primary/95 backdrop-blur-md border-b border-border/10">
        <div className="container mx-auto flex items-center justify-between h-16 px-6 lg:px-12">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={flameLogo} alt="Apostolic Ministry Hub" className="h-8 w-8 object-contain" />
            <span className="font-display text-lg font-medium text-primary-foreground">Apostolic Ministry Hub</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-primary-foreground/50">
            <a href="#features" className="hover:text-primary-foreground transition-colors duration-200">Features</a>
            <a href="#ministers" className="hover:text-primary-foreground transition-colors duration-200">For Ministers</a>
            <a href="#pricing" className="hover:text-primary-foreground transition-colors duration-200">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10">Sign In</Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" variant="accent">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-40 pb-28 px-6 lg:px-12">
        <div className="container mx-auto text-center max-w-3xl">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
            <span className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-xs font-medium tracking-wide mb-8">
              Study · Preach · Prepare
            </span>
          </motion.div>
          <motion.h1
            className="font-display text-4xl md:text-6xl lg:text-7xl font-medium text-foreground leading-[1.1] mb-8 tracking-tight"
            initial="hidden" animate="visible" variants={fadeUp} custom={1}
          >
            Your Ministry{" "}
            <span className="text-gradient-gold">Operating System</span>
          </motion.h1>
          <motion.p
            className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto mb-12 leading-relaxed"
            initial="hidden" animate="visible" variants={fadeUp} custom={2}
          >
            Deep Bible study, sermon-building tools, and an Apostolic resource library — built for everyday readers and ministers alike.
          </motion.p>
          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            initial="hidden" animate="visible" variants={fadeUp} custom={3}
          >
            <Link to="/dashboard">
              <Button size="lg" variant="accent" className="px-10 text-base shadow-md shadow-accent/15">
                Start Free <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button size="lg" variant="outline" className="px-10 text-base">
                See Features
              </Button>
            </a>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 lg:px-12">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-20">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50 mb-4">Features</p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-foreground mb-4 tracking-tight">
              Everything You Need
            </h2>
            <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
              From daily devotion to Sunday morning — one platform for your entire ministry workflow.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="group p-7 rounded-2xl border border-border/30 bg-card/50 hover:border-accent/20 hover:-translate-y-1 transition-all duration-300"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
              >
                <div className="h-11 w-11 rounded-2xl bg-muted/50 flex items-center justify-center mb-5 group-hover:bg-accent/15 transition-all duration-300">
                  <f.icon className="h-5 w-5 text-muted-foreground group-hover:text-accent transition-colors duration-300" />
                </div>
                <h3 className="font-display text-base font-medium text-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Minister CTA */}
      <section id="ministers" className="py-24 px-6 lg:px-12">
        <div className="container mx-auto max-w-4xl">
          <div className="rounded-3xl bg-primary p-12 md:p-20 text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-primary-foreground/30 mb-6">For Ministers</p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-primary-foreground mb-5 tracking-tight">
              Built for Ministers
            </h2>
            <p className="text-primary-foreground/50 text-sm max-w-md mx-auto mb-10 leading-relaxed">
              Upload your past sermons and let the system learn your voice. Build outlines, illustrations, and closings that sound like you.
            </p>
            <Link to="/dashboard">
              <Button size="lg" variant="accent" className="px-10 shadow-md shadow-accent/15">
                Start Building Sermons
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 lg:px-12">
        <div className="container mx-auto max-w-4xl text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50 mb-4">Pricing</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-foreground mb-4 tracking-tight">Simple Pricing</h2>
          <p className="text-muted-foreground text-sm mb-16">Start free. Upgrade when you're ready.</p>
          <div className="grid md:grid-cols-3 gap-6">
            {/* Free */}
            <div className="p-8 rounded-2xl border border-border/30 bg-card/50 text-left">
              <h3 className="font-display text-lg font-medium mb-2">Free</h3>
              <p className="text-3xl font-display font-medium text-foreground mb-1">$0</p>
              <p className="text-muted-foreground text-xs mb-8">Get started with the essentials</p>
              <ul className="text-sm text-muted-foreground space-y-2.5 mb-8">
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Basic sermon builder</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Bible reader access</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Notes workspace</li>
              </ul>
              <Link to="/dashboard"><Button variant="outline" className="w-full">Get Started</Button></Link>
            </div>
            {/* Pro */}
            <div className="p-8 rounded-2xl border-2 border-accent/40 bg-card text-left relative shadow-card">
              <span className="absolute -top-3 left-6 text-[10px] font-medium uppercase tracking-[0.15em] bg-accent text-accent-foreground px-3 py-1 rounded-full">Most Popular</span>
              <h3 className="font-display text-lg font-medium mb-2 mt-2">Pro</h3>
              <p className="text-3xl font-display font-medium text-foreground mb-1">$14.99<span className="text-sm font-sans font-normal text-muted-foreground">/mo</span></p>
              <p className="text-muted-foreground text-xs mb-8">Everything you need for powerful messages</p>
              <ul className="text-sm text-muted-foreground space-y-2.5 mb-8">
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Unlimited sermon generations</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Full rich-text editor</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> All enhancement tools</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Topic & illustration generator</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Version history</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Preaching mode</li>
              </ul>
              <Link to="/pricing"><Button variant="accent" className="w-full">Upgrade to Pro</Button></Link>
            </div>
            {/* Minister+ */}
            <div className="p-8 rounded-2xl border border-border/30 bg-card/50 text-left">
              <h3 className="font-display text-lg font-medium mb-2">Minister+</h3>
              <p className="text-3xl font-display font-medium text-foreground mb-1">$29.99<span className="text-sm font-sans font-normal text-muted-foreground">/mo</span></p>
              <p className="text-muted-foreground text-xs mb-8">The complete ministry preparation system</p>
              <ul className="text-sm text-muted-foreground space-y-2.5 mb-8">
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Everything in Pro</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Knowledge Base & Voice Profile</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Voice-matched generation</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Apostolic doctrine insights</li>
                <li className="flex items-center gap-2"><span className="text-accent text-xs">✓</span> Priority support</li>
              </ul>
              <Link to="/pricing"><Button variant="outline" className="w-full">Upgrade to Minister+</Button></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 lg:px-12 border-t border-border/30">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between text-sm text-muted-foreground/50">
          <div className="flex items-center gap-2.5 mb-4 md:mb-0">
            <img src={flameLogo} alt="Apostolic Ministry Hub" className="h-5 w-5 object-contain opacity-50" />
            <span className="font-display font-medium text-foreground/50">Apostolic Ministry Hub</span>
          </div>
          <p className="text-xs">© 2026 Apostolic Ministry Hub. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
