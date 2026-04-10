import { Link } from "react-router-dom";
import flameLogo from "@/assets/flame-logo.webp";

export default function SiteFooter() {
  return (
    <footer className="bg-charcoal-black border-t border-accent/20 pt-16 pb-8">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 luxury-gradient rounded flex items-center justify-center">
                <img src={flameLogo} alt="" className="h-6 w-6 object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-warm-white font-bold text-lg tracking-wider">APOSTOLIC</span>
                <span className="text-accent text-xs tracking-widest">MINISTRY HUB</span>
              </div>
            </div>
            <p className="text-warm-white/40 text-sm leading-relaxed">A complete ministry operating system for Apostolic ministers and believers.</p>
          </div>
          <div>
            <h3 className="text-accent font-bold text-sm tracking-widest mb-4">PAGES</h3>
            <ul className="space-y-2">
              {[
                { n: "Home", p: "/" },
                { n: "Features", p: "/features" },
                { n: "For Ministers", p: "/for-ministers" },
                { n: "For Believers", p: "/for-believers" },
                { n: "Victory Assistant", p: "/victory-assistant" },
                { n: "About", p: "/about" },
                { n: "Pricing", p: "/pricing" },
              ].map(l => (
                <li key={l.p}><Link to={l.p} className="text-warm-white/40 hover:text-accent transition-colors duration-300 text-sm">{l.n}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-accent font-bold text-sm tracking-widest mb-4">ACCOUNT</h3>
            <ul className="space-y-2">
              {[{ n: "Sign In", p: "/auth" }, { n: "Get Started Free", p: "/auth" }].map(l => (
                <li key={l.n}><Link to={l.p} className="text-warm-white/40 hover:text-accent transition-colors duration-300 text-sm">{l.n}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-accent/20 text-center">
          <p className="text-warm-white/30 text-sm">© {new Date().getFullYear()} Apostolic Ministry Hub. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
