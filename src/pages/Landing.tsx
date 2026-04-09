import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Mic2, Library, Brain, ChevronRight, Sparkles, Shield, Users, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import flameLogo from "@/assets/flame-logo.webp";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: "easeOut" },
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
    desc: "Generate outlines, illustrations, and altar-call closings from a topic or scripture—in your voice.",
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
    icon: Shield,
    title: "Ministry Workspace",
    desc: "Notes, outlines, folders, and a knowledge base—everything a minister needs, organized.",
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-black border-b border-white/10">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={flameLogo} alt="Apostolic Ministry Hub" className="h-8 w-8 object-contain" />
            <span className="font-display text-xl font-bold text-white">Apostolic Ministry Hub</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-white/70">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#ministers" className="hover:text-white transition-colors">For Ministers</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="text-white hover:text-white hover:bg-white/10">Sign In</Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
            <span className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-medium mb-6">
              Study · Preach · Prepare
            </span>
          </motion.div>
          <motion.h1
            className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight mb-6"
            initial="hidden" animate="visible" variants={fadeUp} custom={1}
          >
            Your Ministry{" "}
            <span className="text-gradient-gold">Operating System</span>
          </motion.h1>
          <motion.p
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
            initial="hidden" animate="visible" variants={fadeUp} custom={2}
          >
            Deep Bible study, smart sermon-building tools, and an Apostolic resource library — built for everyday readers and ministers alike.
          </motion.p>
          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            initial="hidden" animate="visible" variants={fadeUp} custom={3}
          >
            <Link to="/dashboard">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 px-8 text-base">
                Start Free <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button size="lg" variant="outline" className="px-8 text-base">
                See Features
              </Button>
            </a>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 bg-secondary/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              From daily devotion to Sunday morning—one platform for your entire ministry workflow.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="glass-card p-6 hover:shadow-lg transition-shadow"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
              >
                <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
                  <f.icon className="h-5 w-5 text-accent" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Minister CTA */}
      <section id="ministers" className="py-20 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-2xl bg-primary p-10 md:p-16 text-center">
            <Users className="h-10 w-10 text-accent mx-auto mb-6" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Built for Ministers
            </h2>
            <p className="text-primary-foreground/70 text-lg max-w-xl mx-auto mb-8">
              Upload your past sermons and let the system learn your voice. Build outlines, illustrations, and closings that sound like you.
            </p>
            <Link to="/dashboard">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 px-8">
                Start Building Sermons
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4 bg-secondary/30">
        <div className="container mx-auto max-w-5xl text-center">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">Simple Pricing</h2>
          <p className="text-muted-foreground text-lg mb-12">Start free. Upgrade when you're ready.</p>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* Free */}
            <div className="glass-card p-8">
              <h3 className="font-display text-xl font-semibold mb-2">Free</h3>
              <p className="text-3xl font-bold text-foreground mb-1">$0</p>
              <p className="text-muted-foreground text-sm mb-6">Get started with the essentials</p>
              <ul className="text-sm text-muted-foreground space-y-2 mb-6 text-left">
                <li>✓ Basic sermon builder</li>
                <li>✓ Bible reader access</li>
                <li>✓ Notes workspace</li>
              </ul>
              <Link to="/dashboard"><Button variant="outline" className="w-full">Get Started</Button></Link>
            </div>
            {/* Pro */}
            <div className="glass-card p-8 ring-2 ring-accent">
              <div className="text-xs font-bold text-accent mb-2">Most Popular</div>
              <h3 className="font-display text-xl font-semibold mb-2">Pro</h3>
              <p className="text-3xl font-bold text-foreground mb-1">$14.99<span className="text-base font-normal text-muted-foreground">/mo</span></p>
              <p className="text-muted-foreground text-sm mb-6">Everything you need to prepare powerful messages</p>
              <ul className="text-sm text-muted-foreground space-y-2 mb-6 text-left">
                <li>✓ Unlimited sermon generations</li>
                <li>✓ Full rich-text editor</li>
                <li>✓ All enhancement tools</li>
                <li>✓ Topic & illustration generator</li>
                <li>✓ Version history</li>
                <li>✓ Preaching mode</li>
              </ul>
              <Link to="/pricing"><Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90">Upgrade to Pro</Button></Link>
            </div>
            {/* Minister+ */}
            <div className="glass-card p-8">
              <h3 className="font-display text-xl font-semibold mb-2">Minister+</h3>
              <p className="text-3xl font-bold text-foreground mb-1">$29.99<span className="text-base font-normal text-muted-foreground">/mo</span></p>
              <p className="text-muted-foreground text-sm mb-6">The complete ministry preparation system</p>
              <ul className="text-sm text-muted-foreground space-y-2 mb-6 text-left">
                <li>✓ Everything in Pro</li>
                <li>✓ Knowledge Base & Voice Profile</li>
                <li>✓ Voice-matched sermon generation</li>
                <li>✓ Apostolic doctrine insights</li>
                <li>✓ Priority support</li>
              </ul>
              <Link to="/pricing"><Button variant="outline" className="w-full">Upgrade to Minister+</Button></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 border-t border-border">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <img src={flameLogo} alt="Apostolic Ministry Hub" className="h-5 w-5 object-contain" />
            <span className="font-display font-semibold text-foreground">Apostolic Ministry Hub</span>
          </div>
          <p>© 2026 Apostolic Ministry Hub. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
