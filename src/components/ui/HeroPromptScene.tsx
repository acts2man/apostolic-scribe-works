import { cn } from "@/lib/utils";
import heroArcGlow from "@/assets/hero-arc-glow.png";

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

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center space-y-6 px-6 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight leading-tight text-warm-white md:text-4xl lg:text-[44px]">
          {headline}
        </h1>

        {subtitle && (
          <p className="max-w-md text-sm text-warm-white/40 md:text-base">
            {subtitle}
          </p>
        )}

        {/* Prompt area with arc background behind it */}
        <div className="relative mt-4 w-full">
          {/* Gold arc image — centered behind the dialog box */}
          <div className="pointer-events-none absolute inset-x-[-60%] top-[-40%] bottom-[-80%] z-0 flex items-center justify-center">
            <img
              src={heroArcGlow}
              alt=""
              className="w-full h-full object-contain object-center"
              draggable={false}
            />
          </div>

          {/* Dialog box on top */}
          <div className="relative z-10">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
