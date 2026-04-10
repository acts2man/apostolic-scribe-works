import { cn } from "@/lib/utils";

interface HeroPromptSceneProps {
  headline: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export default function HeroPromptScene({ headline, subtitle, children, className }: HeroPromptSceneProps) {
  return (
    <div className={cn("relative w-full min-h-[480px] flex flex-col items-center justify-center overflow-hidden", className)}>
      {/* Background layers */}
      <div className="absolute inset-0 bg-[#0a0a0a]" />

      {/* Radial gradient glow from bottom */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[140%] h-[60%] bg-[radial-gradient(ellipse_at_center,hsl(var(--accent)/0.12)_0%,transparent_70%)] pointer-events-none" />

      {/* Arc sweep — gold glow at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-[200px] overflow-hidden pointer-events-none">
        <div
          className="absolute bottom-[-160px] left-1/2 -translate-x-1/2 w-[1400px] h-[400px] rounded-[50%] border-t-2 border-accent/30"
          style={{ boxShadow: "0 -20px 80px hsl(var(--accent) / 0.15), 0 -4px 20px hsl(var(--accent) / 0.08)" }}
        />
      </div>

      {/* Subtle top vignette */}
      <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-6 flex flex-col items-center text-center space-y-6 py-16">
        {/* Headline */}
        <h1 className="text-3xl md:text-4xl lg:text-[44px] font-bold text-white tracking-tight leading-tight">
          {headline}
        </h1>

        {subtitle && (
          <p className="text-white/40 text-sm md:text-base max-w-md">
            {subtitle}
          </p>
        )}

        {/* Input area */}
        <div className="w-full mt-4">
          {children}
        </div>
      </div>
    </div>
  );
}
