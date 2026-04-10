import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import WarriorVisual, { type WarriorState } from "@/components/victory/WarriorVisual";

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
  brightness = 1.15,
  scale = 1.05,
  warriorHeight = "h-[400px]",
}: VictoryHeroProps) {
  return (
    <div className="relative rounded-2xl overflow-hidden bg-[hsl(220,25%,12%)] p-8 md:p-12">
      {/* Subtle radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 75% 50%, hsl(var(--accent) / 0.08) 0%, transparent 60%)" }}
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-8 items-center min-h-[340px]">
        {/* Left: Text */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-5 z-10"
        >
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack} className="text-white/40 -ml-2">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          )}

          {label && (
            <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-white/40">
              {label}
            </div>
          )}

          <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.1]">
            {title}
          </h1>

          <p className="text-white/60 text-sm max-w-sm leading-relaxed">
            {subtitle}
          </p>

          {scripture && (
            <div className="border-l-2 border-accent/30 pl-5 py-1">
              <blockquote className="font-display text-base md:text-lg text-white/80 italic leading-relaxed">
                "{scripture.text}"
              </blockquote>
              <p className="text-xs text-white/40 mt-2 font-medium">— {scripture.ref}</p>
            </div>
          )}

          {cta}
        </motion.div>

        {/* Right: Warrior */}
        <div className="hidden lg:flex items-center justify-center">
          <WarriorVisual
            state={warriorState}
            height={warriorHeight}
            opacity={0.9}
            brightness={brightness}
            scale={scale}
          />
        </div>
      </div>
    </div>
  );
}
