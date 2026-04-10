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
  idle: { color: "hsl(var(--accent))", size: "200px", opacity: 0.06 },
  engaged: { color: "hsl(var(--accent))", size: "280px", opacity: 0.12 },
  victory: { color: "hsl(var(--accent))", size: "360px", opacity: 0.2 },
};

const BREATHING: Record<WarriorState, { y: number[]; duration: number }> = {
  idle: { y: [0, -4, 0], duration: 5 },
  engaged: { y: [0, -6, 0], duration: 3.5 },
  victory: { y: [0, -8, 0], duration: 4 },
};

function Particles({ state }: { state: WarriorState }) {
  const count = state === "victory" ? 18 : state === "engaged" ? 10 : 5;
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: 20 + Math.random() * 60,
        delay: Math.random() * 4,
        duration: 3 + Math.random() * 3,
        size: 1.5 + Math.random() * 2.5,
        opacity: 0.2 + Math.random() * 0.4,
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
            bottom: "10%",
            width: p.size,
            height: p.size,
            background: `hsl(var(--accent) / ${p.opacity})`,
          }}
          animate={{ y: [0, -300, -500], opacity: [0, p.opacity, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

function LightRays({ state }: { state: WarriorState }) {
  const intensity = state === "victory" ? 0.15 : state === "engaged" ? 0.08 : 0.04;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <motion.div
        className="absolute top-0 left-1/2 -translate-x-1/2"
        style={{
          width: "120%",
          height: "70%",
          background: `radial-gradient(ellipse at 50% 0%, hsl(var(--accent) / ${intensity}) 0%, transparent 70%)`,
        }}
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

interface WarriorVisualProps {
  state?: WarriorState;
  className?: string;
  height?: string;
  opacity?: number;
}

export default function WarriorVisual({
  state = "idle",
  className,
  height = "h-[400px]",
  opacity = 0.15,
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

      {/* Atmospheric glow */}
      <motion.div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full blur-3xl"
        animate={{
          width: [glow.size, `calc(${glow.size} + 40px)`, glow.size],
          opacity: [glow.opacity * 0.7, glow.opacity, glow.opacity * 0.7],
        }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        style={{ height: "120px", background: glow.color }}
      />

      {/* Warrior image with crossfade */}
      <AnimatePresence mode="wait">
        <motion.img
          key={currentState}
          src={WARRIOR_IMAGES[currentState]}
          alt=""
          width={380}
          height={520}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 max-h-full object-contain mix-blend-luminosity"
          style={{ opacity }}
          initial={{ opacity: 0 }}
          animate={{
            opacity,
            y: breathing.y,
          }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.8 },
            y: { duration: breathing.duration, repeat: Infinity, ease: "easeInOut" },
          }}
        />
      </AnimatePresence>
    </div>
  );
}
