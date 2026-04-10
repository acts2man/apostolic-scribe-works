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

      {/* Large gold radial glow — half-moon from center-bottom, dissipating into black */}
      <div
        className="absolute bottom-[-20%] left-1/2 -translate-x-1/2 w-[160%] h-[80%] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 70% 55% at 50% 100%, hsl(43 56% 52% / 0.18) 0%, hsl(43 56% 52% / 0.08) 35%, hsl(43 56% 52% / 0.03) 55%, transparent 75%)",
        }}
      />

      {/* Secondary inner glow for richness */}
      <div
        className="absolute bottom-[-10%] left-1/2 -translate-x-1/2 w-[120%] h-[60%] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 50% 45% at 50% 100%, hsl(43 56% 52% / 0.12) 0%, transparent 65%)",
        }}
      />

      {/* Arc sweep — gold arc line */}
      <div className="absolute bottom-0 left-0 right-0 h-[250px] overflow-hidden pointer-events-none">
        <div
          className="absolute bottom-[-180px] left-1/2 -translate-x-1/2 w-[1600px] h-[450px] rounded-[50%] border-t border-accent/20"
          style={{ boxShadow: "0 -30px 100px hsl(43 56% 52% / 0.12), 0 -8px 40px hsl(43 56% 52% / 0.06)" }}
        />
      </div>

      {/* Top fade — seamless blend (no hard line) */}
      <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-[#080808] via-[#080808]/60 to-transparent pointer-events-none" />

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
