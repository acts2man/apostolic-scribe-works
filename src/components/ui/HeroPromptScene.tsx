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
        className="pointer-events-none absolute inset-x-0 top-0 h-56"
        style={{
          background:
            "radial-gradient(ellipse 72% 56% at 50% 0%, hsl(var(--warm-white) / 0.035) 0%, hsl(var(--gold) / 0.03) 28%, transparent 72%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center space-y-6 px-6 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight leading-tight text-warm-white md:text-4xl lg:text-[44px]">
          {headline}
        </h1>

        {subtitle && (
          <p className="max-w-md text-sm text-warm-white/40 md:text-base">
            {subtitle}
          </p>
        )}

        <div className="relative mt-4 w-full">
          <div className="pointer-events-none absolute inset-x-[-42%] top-[52%] z-0 h-[220px]">
            <div
              className="absolute inset-0 rounded-[50%]"
              style={{
                borderTop: "2px solid hsl(var(--warm-white) / 0.82)",
                boxShadow:
                  "0 -1px 10px hsl(var(--warm-white) / 0.8), 0 -3px 22px hsl(var(--warm-white) / 0.34), 0 -8px 46px hsl(var(--gold) / 0.34)",
              }}
            />

            <div
              className="absolute inset-x-[-10%] -top-[34%] h-[190%]"
              style={{
                background:
                  "radial-gradient(ellipse 76% 52% at 50% 0%, hsl(var(--gold) / 0.56) 0%, hsl(var(--gold) / 0.34) 14%, hsl(var(--gold) / 0.18) 28%, hsl(var(--gold) / 0.08) 44%, hsl(var(--gold) / 0.03) 58%, transparent 74%)",
              }}
            />

            <div
              className="absolute inset-x-[4%] -top-[12%] h-[120%]"
              style={{
                background:
                  "radial-gradient(ellipse 58% 28% at 50% 0%, hsl(var(--warm-white) / 0.18) 0%, hsl(var(--warm-white) / 0.08) 24%, transparent 62%)",
              }}
            />

            <div
              className="absolute inset-x-[-18%] -top-[8%] h-[150%]"
              style={{
                background:
                  "radial-gradient(ellipse 88% 60% at 50% 0%, hsl(var(--gold) / 0.12) 0%, hsl(var(--gold) / 0.06) 32%, transparent 68%)",
              }}
            />
          </div>

          <div className="relative z-10">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
