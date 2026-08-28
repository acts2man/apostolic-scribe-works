import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { X, Facebook, Youtube, Mail } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetClose,
  SheetTitle,
} from "@/components/ui/sheet";
import flameLogo from "@/assets/flame-logo.png";

const navLinks = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Features", path: "/features" },
  { name: "How It Works", path: "/how-it-works" },
  { name: "For Ministers", path: "/for-ministers" },
  { name: "For Believers", path: "/for-believers" },
  { name: "Victory Assistant", path: "/victory-assistant" },
  { name: "Contact", path: "/contact" },
];

export default function SiteNav() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const h = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-charcoal-black/95 backdrop-blur-xl border-b border-accent/20" : "bg-transparent"}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-3 group">
            <img src={flameLogo} alt="" className="h-10 w-10 object-contain transition-transform duration-300 group-hover:scale-110" />
            <div className="flex flex-col">
              <span className="text-warm-white font-bold text-lg tracking-wider">Ministry<span className="text-accent">OS</span></span>
              <span className="text-warm-white/50 text-[10px] tracking-widest uppercase">Study · Preach · Walk in Victory</span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-5">
            {navLinks.map((link) => (
              <Link key={link.name} to={link.path}
                className="relative text-sm tracking-wider font-medium text-warm-white/70 hover:text-accent transition-colors duration-300 after:content-[''] after:absolute after:w-full after:scale-x-0 after:h-0.5 after:bottom-0 after:left-0 after:bg-accent after:origin-bottom-right after:transition-transform after:duration-300 hover:after:scale-x-100 hover:after:origin-bottom-left">
                {link.name}
              </Link>
            ))}
            <Link to="/auth" className="px-4 py-2 border border-accent text-accent text-sm tracking-widest font-medium transition-all duration-300 hover:bg-accent hover:text-charcoal-black hover:scale-105">
              SIGN IN
            </Link>
            <Link to="/auth" className="px-4 py-2 luxury-gradient text-charcoal-black text-sm tracking-widest font-medium transition-all duration-300 hover:scale-105 gold-border-glow">
              GET STARTED
            </Link>
          </div>

          {/* Mobile hamburger trigger */}
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="lg:hidden w-8 h-8 flex flex-col items-center justify-center gap-1.5"
          >
            <span className="w-8 h-0.5 rounded-full bg-warm-white transition-all duration-300" />
            <span className="w-8 h-0.5 rounded-full bg-warm-white transition-all duration-300" />
            <span className="w-8 h-0.5 rounded-full bg-warm-white transition-all duration-300" />
            <span className="sr-only">Open menu</span>
          </button>
        </div>
      </div>

      {/* Mobile off-canvas menu */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="right"
          className="w-full max-w-sm p-0 bg-warm-white border-l-0 flex flex-col [&>button]:hidden"
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>

          {/* Panel header — compact horizontal branding */}
          <div className="relative bg-charcoal-black p-4 border-b border-accent/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={flameLogo} alt="Ministry OS flame logo" className="h-10 w-10 object-contain" />
              <div className="flex flex-col">
                <span className="font-display text-xl font-bold text-warm-white tracking-wide">
                  Ministry <span className="text-accent">OS</span>
                </span>
                <span className="text-warm-white/50 text-[10px] tracking-widest uppercase">Study · Preach · Walk in Victory</span>
              </div>
            </div>
            <SheetClose asChild>
              <button
                aria-label="Close menu"
                className="w-10 h-10 flex items-center justify-center rounded-md text-warm-white hover:bg-warm-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
                <span className="sr-only">Close menu</span>
              </button>
            </SheetClose>
          </div>

          {/* Nav links */}
          <nav className="flex-1 overflow-y-auto">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className="block px-6 py-3 text-lg font-semibold text-charcoal-black border-b border-charcoal-black/10 hover:text-accent transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </nav>

          {/* CTA + socials */}
          <div className="p-4 border-t border-charcoal-black/10 space-y-3">
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center px-4 py-3 border border-accent text-accent text-sm tracking-widest font-semibold transition-all duration-300 hover:bg-accent hover:text-charcoal-black"
            >
              SIGN IN
            </Link>
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center px-4 py-3 luxury-gradient text-charcoal-black text-sm tracking-widest font-semibold transition-all duration-300 gold-border-glow"
            >
              GET STARTED
            </Link>
            <div className="flex items-center justify-center gap-6 pt-1">
              <a href="#" aria-label="Facebook" className="text-charcoal-black/60 hover:text-accent transition-colors">
                <Facebook className="w-6 h-6" />
              </a>
              <a href="#" aria-label="YouTube" className="text-charcoal-black/60 hover:text-accent transition-colors">
                <Youtube className="w-6 h-6" />
              </a>
              <Link to="/contact" onClick={() => setMobileOpen(false)} aria-label="Email us" className="text-charcoal-black/60 hover:text-accent transition-colors">
                <Mail className="w-6 h-6" />
              </Link>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
