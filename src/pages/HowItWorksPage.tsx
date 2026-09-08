import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import HowItWorks from "@/components/marketing/HowItWorks";

export default function HowItWorksPage() {
  return (
    <div className="mos-subpage min-h-screen bg-white">
      <SiteNav />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative pt-36 pb-20 md:pt-44 md:pb-28 bg-charcoal-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <p className="text-accent tracking-[0.2em] uppercase text-sm font-semibold mb-4">Getting Started</p>
          <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-5 tracking-tight">
            How <span className="text-accent">Ministry OS</span> Works
          </h1>
          <p className="text-lg text-warm-white/60 max-w-2xl mx-auto">
            A clear, simple process — from idea to impact.
          </p>
        </div>
      </section>

      <HowItWorks standalone />

      <SiteFooter />
    </div>
  );
}
