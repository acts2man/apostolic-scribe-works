import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

interface InlineCTAProps {
  /** "primary" = gold filled, "secondary" = outlined */
  variant?: "primary" | "secondary";
  label: string;
  to?: string;
  microcopy?: string;
  /** optional secondary link beside main */
  secondary?: { label: string; to: string };
  /** dark background version */
  dark?: boolean;
}

export default function InlineCTA({
  variant = "primary",
  label,
  to = "/auth",
  microcopy,
  secondary,
  dark = false,
}: InlineCTAProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-10">
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <Link to={to}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`group inline-flex items-center gap-2 px-7 py-3.5 text-sm tracking-widest font-bold transition-all duration-300 rounded-full ${
              variant === "primary"
                ? "luxury-gradient text-charcoal-black hover:shadow-[0_0_40px_rgba(199,167,74,0.5)]"
                : dark
                ? "border-2 border-accent text-accent hover:bg-accent hover:text-charcoal-black"
                : "border-2 border-charcoal-black/20 text-charcoal-black hover:border-accent hover:text-accent"
            }`}
          >
            {label}
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </motion.button>
        </Link>
        {secondary && (
          <Link to={secondary.to}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`group inline-flex items-center gap-2 px-7 py-3.5 text-sm tracking-widest font-medium transition-all duration-300 rounded-full ${
                dark
                  ? "border-2 border-warm-white/20 text-warm-white/70 hover:border-accent hover:text-accent"
                  : "border-2 border-charcoal-black/15 text-charcoal-black/60 hover:border-accent hover:text-accent"
              }`}
            >
              {secondary.label}
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </motion.button>
          </Link>
        )}
      </div>
      {microcopy && (
        <p className={`text-xs tracking-wide ${dark ? "text-warm-white/40" : "text-charcoal-black/40"}`}>
          {microcopy}
        </p>
      )}
    </div>
  );
}
