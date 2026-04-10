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

      {/* White arc line — sits just barely above the dialog box area */}
      <div
        className="pointer-events-none absolute inset-x-[-50%] bottom-[-75%] h-[160%]"
        style={{
          borderRadius: "50%",
          border: "2px solid hsl(var(--warm-white) / 0.7)",
          boxShadow:
            "0 0 8px hsl(var(--warm-white) / 0.5), 0 0 25px hsl(var(--warm-white) / 0.2), 0 0 60px hsl(var(--gold) / 0.15)",
        }}
      />

      {/* Gold glow — large hue that radiates from the arc edge and dissolves upward into the black */}
      <div
        className="pointer-events-none absolute inset-x-[-40%] bottom-[-60%] h-[140%]"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% 100%, hsl(var(--gold) / 0.35) 0%, hsl(var(--gold) / 0.22) 18%, hsl(var(--gold) / 0.12) 32%, hsl(var(--gold) / 0.05) 48%, hsl(var(--gold) / 0.02) 60%, transparent 75%)",
        }}
      />

      {/* Warm-white inner glow hugging the arc */}
      <div
        className="pointer-events-none absolute inset-x-[-35%] bottom-[-55%] h-[130%]"
        style={{
          background:
            "radial-gradient(ellipse 60% 40% at 50% 100%, hsl(var(--warm-white) / 0.12) 0%, hsl(var(--warm-white) / 0.05) 25%, transparent 55%)",
        }}
      />

      {/* Outer gold haze — the furthest reach, very subtle */}
      <div
        className="pointer-events-none absolute inset-x-[-20%] bottom-[-40%] h-[110%]"
        style={{
          background:
            "radial-gradient(ellipse 90% 60% at 50% 100%, hsl(var(--gold) / 0.08) 0%, hsl(var(--gold) / 0.03) 35%, transparent 65%)",
        }}
      />

      {/* Content — z-10 so it sits above the glow layers */}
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
