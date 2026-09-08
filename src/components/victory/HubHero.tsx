import { motion } from "framer-motion";

interface HubHeroProps {
  label?: string;
  title: string;
  subtitle: string;
  cta?: React.ReactNode;
}

/**
 * Dark gradient hero used by Victory hub pages (My Walk, My Foundation,
 * My Resources). Same dark aesthetic as VictoryHero but without the
 * Roman soldier figure — keeps the section visually consistent.
 */
export default function HubHero({ label, title, subtitle, cta }: HubHeroProps) {
  return (
    <div className="mos-hub-hero relative overflow-hidden rounded-2xl bg-charcoal-black p-7 md:p-9">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 80% 30%, hsl(var(--accent) / 0.12) 0%, transparent 55%), radial-gradient(ellipse at 20% 80%, hsl(var(--accent) / 0.06) 0%, transparent 50%)",
        }}
      />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 max-w-2xl space-y-4"
      >
        {label && (
          <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.22em] text-warm-white/45">
            {label}
          </div>
        )}
        <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight text-warm-white md:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-warm-white/65 md:text-base">
          {subtitle}
        </p>
        {cta && <div className="pt-2">{cta}</div>}
      </motion.div>
    </div>
  );
}
