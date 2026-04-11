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
          <div className="relative z-10">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
