import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import flameLogo from "@/assets/flame-logo.webp";

const navLinks = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Features", path: "/features" },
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
            <div className="w-10 h-10 luxury-gradient rounded flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
              <img src={flameLogo} alt="" className="h-6 w-6 object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="text-warm-white font-bold text-lg tracking-wider">APOSTOLIC</span>
              <span className="text-accent text-xs tracking-widest">MINISTRY HUB</span>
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

          <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden text-warm-white">
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden pb-6 space-y-3 animate-fade-in">
            {navLinks.map((link) => (
              <Link key={link.name} to={link.path} onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm text-warm-white/70 hover:text-accent transition-colors">{link.name}</Link>
            ))}
            <div className="flex gap-3 pt-3">
              <Link to="/auth" className="px-4 py-2 border border-accent text-accent text-sm font-medium">SIGN IN</Link>
              <Link to="/auth" className="px-4 py-2 luxury-gradient text-charcoal-black text-sm font-medium">GET STARTED</Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
