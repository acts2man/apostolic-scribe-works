import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import warriorIdle from "@/assets/warrior-idle.png";
import warriorEngaged from "@/assets/warrior-engaged.png";
import warriorVictory from "@/assets/warrior-victory.png";
import { cn } from "@/lib/utils";

export type WarriorState = "idle" | "engaged" | "victory";

const WARRIOR_IMAGES: Record<WarriorState, string> = {
  idle: warriorIdle,
  engaged: warriorEngaged,
  victory: warriorVictory,
};

const GLOW_CONFIG: Record<WarriorState, { color: string; size: string; opacity: number }> = {
  idle: { color: "hsl(var(--accent))", size: "260px", opacity: 0.2 },
  engaged: { color: "hsl(var(--accent))", size: "340px", opacity: 0.3 },
  victory: { color: "hsl(var(--accent))", size: "440px", opacity: 0.45 },
};

const BREATHING: Record<WarriorState, { y: number[]; scale: number[]; duration: number }> = {
  idle: { y: [0, -6, 0], scale: [1, 1.008, 1], duration: 4.5 },
  engaged: { y: [0, -8, 0], scale: [1, 1.012, 1], duration: 3.2 },
  victory: { y: [0, -10, 0], scale: [1, 1.015, 1], duration: 3.8 },
};

function Particles({ state }: { state: WarriorState }) {
  const count = state === "victory" ? 22 : state === "engaged" ? 14 : 7;
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: 15 + Math.random() * 70,
        delay: Math.random() * 4,
        duration: 3 + Math.random() * 3,
        size: 2 + Math.random() * 3.5,
        opacity: 0.4 + Math.random() * 0.5,
      })),
    [count]
  );

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            bottom: "8%",
            width: p.size,
            height: p.size,
            background: `hsl(var(--accent) / ${p.opacity})`,
          }}
          animate={{ y: [0, -350, -550], opacity: [0, p.opacity, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

function LightRays({ state }: { state: WarriorState }) {
  const intensity = state === "victory" ? 0.3 : state === "engaged" ? 0.2 : 0.12;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <motion.div
        className="absolute top-0 left-1/2 -translate-x-1/2"
        style={{
          width: "140%",
          height: "80%",
          background: `radial-gradient(ellipse at 50% 0%, hsl(var(--accent) / ${intensity}) 0%, transparent 65%)`,
        }}
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

interface WarriorVisualProps {
  state?: WarriorState;
  className?: string;
  height?: string;
  /** Opacity 0–1. Defaults to 0.9 for clear visibility. */
  opacity?: number;
  /** Extra brightness boost (1 = normal, 1.2 = brighter). */
  brightness?: number;
  /** Scale multiplier (1 = default). */
  scale?: number;
}

export default function WarriorVisual({
  state = "idle",
  className,
  height = "h-[400px]",
  opacity = 0.9,
  brightness = 1.1,
  scale = 1,
}: WarriorVisualProps) {
  const [currentState, setCurrentState] = useState<WarriorState>(state);
  const breathing = BREATHING[currentState];
  const glow = GLOW_CONFIG[currentState];

  useEffect(() => {
    setCurrentState(state);
  }, [state]);

  return (
    <div className={cn("relative select-none pointer-events-none", height, className)}>
      <LightRays state={currentState} />
      <Particles state={currentState} />

      {/* Drop shadow behind warrior */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full blur-[60px]"
        style={{
          width: "60%",
          height: "80px",
          background: "hsl(0 0% 0% / 0.5)",
        }}
      />

      {/* Atmospheric golden glow */}
      <motion.div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full blur-3xl"
        animate={{
          width: [glow.size, `calc(${glow.size} + 60px)`, glow.size],
          opacity: [glow.opacity * 0.7, glow.opacity, glow.opacity * 0.7],
        }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        style={{ height: "180px", background: glow.color }}
      />

      {/* Warrior image with crossfade — NO heavy mask, high visibility */}
      <AnimatePresence mode="wait">
        <motion.img
          key={currentState}
          src={WARRIOR_IMAGES[currentState]}
          alt=""
          className="absolute bottom-0 left-1/2 max-h-full object-contain"
          style={{
            opacity,
            filter: `brightness(${brightness}) contrast(1.15) drop-shadow(0 4px 20px hsl(var(--accent) / 0.35)) drop-shadow(0 0 40px hsl(var(--accent) / 0.15))`,
            transform: `translateX(-50%) scale(${scale})`,
            /* Soft feather only at very bottom edge — no top fade */
            maskImage: "linear-gradient(to bottom, black 0%, black 90%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 90%, transparent 100%)",
          }}
          initial={{ opacity: 0 }}
          animate={{
            opacity,
            y: breathing.y,
            scale: breathing.scale.map(s => s * scale),
          }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.8 },
            y: { duration: breathing.duration, repeat: Infinity, ease: "easeInOut" },
            scale: { duration: breathing.duration, repeat: Infinity, ease: "easeInOut" },
          }}
        />
      </AnimatePresence>
    </div>
  );
}
