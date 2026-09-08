import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetClose } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import flameLogo from "@/assets/flame-logo.webp";

const pages = [
  ["Home", "/"], ["The platform", "/features"], ["How it works", "/how-it-works"],
  ["For ministers", "/for-ministers"], ["For believers", "/for-believers"],
  ["Victory Assistant", "/victory-assistant"], ["Our purpose", "/about"], ["Contact", "/contact"],
];
export function MinistryBrand() {
  return <Link to="/" className="mos-brand" aria-label="MinistryOS home"><img src={flameLogo} alt="" /><span>Ministry<b>OS</b></span></Link>;
}
export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { const onScroll = () => setScrolled(window.scrollY > 20); onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); return () => window.removeEventListener("scroll", onScroll); }, []);
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only fixed top-3 left-3 z-[100] rounded-lg bg-white px-5 py-3 text-black">Skip to content</a>
    <nav className={`mos-nav ${scrolled ? "is-scrolled" : ""}`} aria-label="Main navigation">
      <div className="mos-container mos-nav-inner">
        <MinistryBrand />
        <div className="mos-desktop-nav">
          <Link to="/features">The platform</Link><Link to="/how-it-works">How it works</Link>
          <DropdownMenu><DropdownMenuTrigger className="mos-nav-menu">Explore <ChevronDown size={13} /></DropdownMenuTrigger>
            <DropdownMenuContent className="mos-nav-dropdown" align="center">{pages.slice(3).map(([name, path]) => <DropdownMenuItem key={path} asChild><Link to={path}>{name}</Link></DropdownMenuItem>)}</DropdownMenuContent>
          </DropdownMenu>
          <Link to="/about">Our purpose</Link>
        </div>
        <div className="mos-nav-actions"><Link to="/auth" className="mos-nav-signin">Sign in</Link><Link to="/auth" className="mos-btn mos-btn-gold">Begin your journey <ArrowRight /></Link><button className="mos-mobile-toggle" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={20} /></button></div>
      </div>
    </nav>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="right" className="w-full sm:max-w-md border-l border-white/10 bg-[#11151b] p-7 flex flex-col [&>button]:hidden">
      <SheetTitle className="sr-only">MinistryOS navigation</SheetTitle>
      <div className="flex items-center justify-between mb-9"><MinistryBrand /><SheetClose aria-label="Close navigation" className="p-2 text-white/70"><X size={22} /></SheetClose></div>
      <div className="flex-1 overflow-y-auto">{pages.map(([name,path]) => <Link className="mos-mobile-link" onClick={() => setOpen(false)} to={path} key={path}>{name}<ArrowRight /></Link>)}</div>
      <Link to="/auth" onClick={() => setOpen(false)} className="mos-btn mos-btn-gold mt-6">Get started free <ArrowRight /></Link>
      <Link to="/auth" onClick={() => setOpen(false)} className="text-center text-sm text-white/60 py-3">Already a member? Sign in</Link>
    </SheetContent></Sheet></>;
}
