import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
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
  idle: { color: "hsl(var(--accent))", size: "240px", opacity: 0.12 },
  engaged: { color: "hsl(var(--accent))", size: "300px", opacity: 0.18 },
  victory: { color: "hsl(var(--accent))", size: "380px", opacity: 0.24 },
};

const BREATHING: Record<WarriorState, { y: number[]; scale: number[]; duration: number }> = {
  idle: { y: [0, -4, 0], scale: [1, 1.01, 1], duration: 4.6 },
  engaged: { y: [0, -6, 0], scale: [1, 1.016, 1], duration: 3.4 },
  victory: { y: [0, -8, 0], scale: [1, 1.02, 1], duration: 3.8 },
};

function Particles({ state }: { state: WarriorState }) {
  const count = state === "victory" ? 18 : state === "engaged" ? 12 : 6;
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: 18 + Math.random() * 64,
        delay: Math.random() * 4,
        duration: 3.2 + Math.random() * 2.2,
        size: 2 + Math.random() * 3,
        opacity: 0.22 + Math.random() * 0.28,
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
          animate={{ y: [0, -240, -420], opacity: [0, p.opacity, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

function LightRays({ state }: { state: WarriorState }) {
  const intensity = state === "victory" ? 0.18 : state === "engaged" ? 0.13 : 0.08;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <motion.div
        className="absolute top-0 left-1/2 -translate-x-1/2"
        style={{
          width: "135%",
          height: "78%",
          background: `radial-gradient(ellipse at 50% 0%, hsl(var(--accent) / ${intensity}) 0%, transparent 65%)`,
        }}
        animate={{ opacity: [0.55, 0.9, 0.55] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

interface WarriorVisualProps {
  state?: WarriorState;
  className?: string;
  height?: string;
  opacity?: number;
  brightness?: number;
  scale?: number;
}

export default function WarriorVisual({
  state = "idle",
  className,
  height = "h-[400px]",
  opacity = 0.84,
  brightness = 1.06,
  scale = 1,
}: WarriorVisualProps) {
  const [currentState, setCurrentState] = useState<WarriorState>(state);
  const [imageLoaded, setImageLoaded] = useState(false);
  const breathing = BREATHING[currentState];
  const glow = GLOW_CONFIG[currentState];

  useEffect(() => {
    setCurrentState(state);
  }, [state]);

  // Preload all warrior images on mount so transitions are instant
  useEffect(() => {
    Object.values(WARRIOR_IMAGES).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const handleImageLoad = useCallback(() => {
    setImageLoaded(true);
  }, []);

  return (
    <div className={cn("relative w-full overflow-visible select-none pointer-events-none", height, className)}>
      <LightRays state={currentState} />
      <Particles state={currentState} />

      <div
        className="absolute bottom-4 left-1/2 h-16 w-[58%] -translate-x-1/2 rounded-full blur-[56px]"
        style={{ background: "hsl(0 0% 0% / 0.42)" }}
      />

      <motion.div
        className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full blur-3xl"
        animate={{
          width: [glow.size, `calc(${glow.size} + 48px)`, glow.size],
          opacity: [glow.opacity * 0.78, glow.opacity, glow.opacity * 0.78],
        }}
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        style={{ height: "160px", background: glow.color }}
      />

      <div className="absolute inset-x-0 bottom-0 flex h-full items-end justify-center overflow-visible">
        <div className="relative h-full">
          {/* Always-visible image — no AnimatePresence, starts fully opaque */}
          <motion.img
            key={currentState}
            src={WARRIOR_IMAGES[currentState]}
            alt=""
            onLoad={handleImageLoad}
            className="h-full w-auto max-w-none object-contain"
            style={{
              opacity: imageLoaded ? opacity : 0,
              filter: `brightness(${brightness}) contrast(1.08) saturate(1.05) drop-shadow(0 10px 28px hsl(var(--accent) / 0.2)) drop-shadow(0 0 48px hsl(var(--accent) / 0.08))`,
              transformOrigin: "center bottom",
              maskImage: "linear-gradient(to bottom, black 0%, black 88%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 88%, transparent 100%)",
              transition: "opacity 0.4s ease-out",
            }}
            animate={{
              y: breathing.y,
              scale: breathing.scale.map((value) => value * scale),
            }}
            transition={{
              y: { duration: breathing.duration, repeat: Infinity, ease: "easeInOut" },
              scale: { duration: breathing.duration, repeat: Infinity, ease: "easeInOut" },
            }}
          />
        </div>
      </div>
    </div>
  );
}