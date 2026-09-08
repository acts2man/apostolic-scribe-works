import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import WarriorVisual, { type WarriorState } from "@/components/victory/WarriorVisual";
import warriorIdle from "@/assets/warrior-idle.png";
import warriorEngaged from "@/assets/warrior-engaged.png";
import warriorVictory from "@/assets/warrior-victory.png";

const MOBILE_WARRIOR_IMAGES: Record<WarriorState, string> = {
  idle: warriorIdle,
  engaged: warriorEngaged,
  victory: warriorVictory,
};

interface VictoryHeroProps {
  title: string;
  subtitle: string;
  warriorState?: WarriorState;
  scripture?: { text: string; ref: string };
  label?: string;
  onBack?: () => void;
  cta?: React.ReactNode;
  brightness?: number;
  scale?: number;
  warriorHeight?: string;
}

export default function VictoryHero({
  title,
  subtitle,
  warriorState = "idle",
  scripture,
  label,
  onBack,
  cta,
  brightness = 1.08,
  scale = 1.02,
  warriorHeight = "h-[400px]",
}: VictoryHeroProps) {
  const mobileImage = MOBILE_WARRIOR_IMAGES[warriorState];

  return (
    <div
      className="mos-victory-hero relative overflow-hidden rounded-2xl bg-charcoal-black p-6 md:p-9"
      style={{
        backgroundImage: `url(${mobileImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center top",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Mobile-only dark gradient overlay so text remains readable over warrior image */}
      <div
        className="absolute inset-0 pointer-events-none lg:hidden"
        style={{
          background:
            "linear-gradient(to bottom, hsl(0 0% 0% / 0.30) 0%, hsl(0 0% 0% / 0.70) 60%, hsl(0 0% 0% / 0.92) 100%)",
        }}
      />
      {/* Desktop solid bg overlay (covers the bg image since desktop renders WarriorVisual instead) */}
      <div className="absolute inset-0 hidden bg-charcoal-black lg:block" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 75% 50%, hsl(var(--accent) / 0.08) 0%, transparent 60%)" }}
      />

      <div className="mos-victory-hero-grid relative grid min-h-[230px] grid-cols-1 items-center gap-6 lg:grid-cols-[1.45fr_1fr]">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-4 z-10"
        >
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 text-warm-white/40 hover:text-warm-white">
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
          )}

          {label && (
            <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-warm-white/40">
              {label}
            </div>
          )}

          <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight text-warm-white md:text-4xl lg:text-5xl">
            {title}
          </h1>

          <p className="max-w-sm text-sm leading-relaxed text-warm-white/65">
            {subtitle}
          </p>

          {scripture && (
            <div className="border-l-2 border-accent/30 pl-5 py-1">
              <blockquote className="font-display text-base italic leading-relaxed text-warm-white/85 md:text-lg">
                "{scripture.text}"
              </blockquote>
              <p className="mt-2 text-xs font-medium text-warm-white/45">— {scripture.ref}</p>
            </div>
          )}

          {cta}
        </motion.div>

        <div className="mos-victory-figure hidden items-center justify-center lg:flex">
          <WarriorVisual
            state={warriorState}
            height={warriorHeight}
            opacity={0.82}
            brightness={brightness}
            scale={scale}
          />
        </div>
      </div>
    </div>
  );
}
