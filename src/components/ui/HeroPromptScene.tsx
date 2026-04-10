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

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, hsl(var(--charcoal-black)) 0%, hsl(var(--charcoal-black)) 46%, hsl(var(--charcoal-black) / 0.985) 58%, hsl(var(--charcoal-black) / 0.94) 72%, hsl(var(--charcoal-black)) 100%)",
        }}
      />

      <div
        className="pointer-events-none absolute inset-x-[-18%] bottom-[-18%] h-[84%]"
        style={{
          background: [
            "radial-gradient(ellipse 74% 62% at 50% 100%, hsl(var(--gold) / 0.3) 0%, hsl(var(--gold) / 0.18) 24%, hsl(var(--gold) / 0.08) 41%, hsl(var(--gold) / 0.03) 56%, transparent 72%)",
            "radial-gradient(ellipse 44% 30% at 50% 100%, hsl(var(--warm-white) / 0.08) 0%, transparent 74%)",
          ].join(","),
        }}
      />

      <div
        className="pointer-events-none absolute inset-x-[-34%] bottom-[-36%] h-[112%]"
        style={{
          background:
            "radial-gradient(ellipse 64% 37% at 50% 100%, transparent 56%, hsl(var(--warm-white) / 0.94) 57.3%, hsl(var(--gold) / 0.82) 58.2%, hsl(var(--gold) / 0.42) 60.1%, hsl(var(--gold) / 0.12) 63.8%, transparent 69%)",
          filter:
            "drop-shadow(0 -10px 24px hsl(var(--warm-white) / 0.18)) drop-shadow(0 -28px 90px hsl(var(--gold) / 0.24))",
        }}
      />

      <div
        className="pointer-events-none absolute inset-x-[-10%] bottom-[-8%] h-[58%]"
        style={{
          background:
            "radial-gradient(ellipse 68% 70% at 50% 100%, hsl(var(--gold) / 0.12) 0%, hsl(var(--gold) / 0.05) 28%, transparent 68%)",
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
