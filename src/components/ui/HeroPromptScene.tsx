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
      {/* Deep black base */}
      <div className="absolute inset-0 bg-[#080808]" />

      {/* Large gold radial glow — half-moon from center-bottom */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[200%] h-[100%] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 60% 50% at 50% 100%, hsl(43 56% 52% / 0.22) 0%, hsl(43 56% 52% / 0.12) 25%, hsl(43 56% 52% / 0.05) 45%, transparent 65%)",
        }}
      />

      {/* Inner warm core glow */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[140%] h-[70%] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 45% 40% at 50% 100%, hsl(43 56% 52% / 0.15) 0%, hsl(43 56% 52% / 0.06) 40%, transparent 65%)",
        }}
      />

      {/* Arc sweep — bright white-gold arc line like the reference image */}
      <div className="absolute bottom-0 left-0 right-0 h-[300px] overflow-hidden pointer-events-none">
        <div
          className="absolute bottom-[-200px] left-1/2 -translate-x-1/2 w-[1800px] h-[500px] rounded-[50%]"
          style={{
            border: "2px solid hsl(43 56% 52% / 0.35)",
            boxShadow:
              "0 -4px 20px hsl(43 56% 70% / 0.4), 0 -12px 60px hsl(43 56% 52% / 0.2), 0 -30px 120px hsl(43 56% 52% / 0.1), inset 0 -4px 20px hsl(43 56% 70% / 0.15)",
          }}
        />
      </div>

      {/* Subtle top vignette — very soft, NOT a hard line */}
      <div
        className="absolute top-0 inset-x-0 h-32 pointer-events-none"
        style={{
          background: "linear-gradient(to bottom, #080808 0%, transparent 100%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-6 flex flex-col items-center text-center space-y-6 py-16">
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
