import { cn } from "@/lib/utils";

interface HeroPromptSceneProps {
  headline: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export default function HeroPromptScene({ headline, subtitle, children, className }: HeroPromptSceneProps) {
  return (
    <div className={cn("relative isolate flex min-h-[520px] w-full flex-col items-center justify-center overflow-hidden bg-charcoal-black", className)}>
      <div className="absolute inset-0 bg-charcoal-black" />

      {/* White arc line — the bright half-circle edge */}
      <div
        className="pointer-events-none absolute inset-x-[-40%] bottom-[-42%] h-[120%]"
        style={{
          borderRadius: "50%",
          border: "2px solid hsl(var(--warm-white) / 0.85)",
          boxShadow:
            "0 0 12px hsl(var(--warm-white) / 0.6), 0 0 40px hsl(var(--warm-white) / 0.25), 0 0 80px hsl(var(--gold) / 0.2)",
        }}
      />

      {/* Gold glow layer — radiates outward from the arc and dissolves */}
      <div
        className="pointer-events-none absolute inset-x-[-30%] bottom-[-30%] h-[100%]"
        style={{
          background: [
            "radial-gradient(ellipse 70% 55% at 50% 100%, hsl(var(--gold) / 0.32) 0%, hsl(var(--gold) / 0.18) 22%, hsl(var(--gold) / 0.08) 40%, hsl(var(--gold) / 0.02) 58%, transparent 74%)",
          ].join(","),
        }}
      />

      {/* Inner warm-white core glow just inside the arc */}
      <div
        className="pointer-events-none absolute inset-x-[-20%] bottom-[-20%] h-[78%]"
        style={{
          background:
            "radial-gradient(ellipse 50% 38% at 50% 100%, hsl(var(--warm-white) / 0.10) 0%, hsl(var(--warm-white) / 0.04) 35%, transparent 68%)",
        }}
      />

      {/* Outermost soft gold haze that bleeds into the black */}
      <div
        className="pointer-events-none absolute inset-x-[-10%] bottom-[-8%] h-[58%]"
        style={{
          background:
            "radial-gradient(ellipse 68% 70% at 50% 100%, hsl(var(--gold) / 0.10) 0%, hsl(var(--gold) / 0.04) 30%, transparent 68%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center space-y-6 px-6 py-16 text-center">
        <h1 className="text-3xl md:text-4xl lg:text-[44px] font-bold text-white tracking-tight leading-tight">
          {headline}
        </h1>

        {subtitle && (
          <p className="text-white/40 text-sm md:text-base max-w-md">
            {subtitle}
          </p>
        )}

        <div className="w-full mt-4">
          {children}
        </div>
      </div>
    </div>
  );
}
