import { X, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

interface PreachingModeProps {
  sermon: GeneratedSermon;
  onClose: () => void;
}

export default function PreachingMode({ sermon, onClose }: PreachingModeProps) {
  return (
    <div className="fixed inset-0 z-50 bg-background overflow-auto">
      {/* Minimal top bar */}
      <div className="sticky top-0 bg-background/90 backdrop-blur-sm border-b border-border px-6 py-3 flex items-center justify-between">
        <span className="font-display text-sm font-semibold text-muted-foreground flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent" /> Preaching View
        </span>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-6 py-10 space-y-10">
        <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight">
          {sermon.titles[0]}
        </h1>

        <p className="text-xl md:text-2xl text-accent italic font-medium leading-relaxed">
          "{sermon.bigIdea}"
        </p>

        <div className="border-t border-border pt-8">
          <p className="text-lg md:text-xl text-foreground leading-[2]">
            {sermon.hook}
          </p>
        </div>

        {sermon.points.map((pt, i) => (
          <div key={i} className="space-y-3">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">
              {pt.title}
            </h2>
            <p className="text-lg md:text-xl text-foreground leading-[2]">
              {pt.sub}
            </p>
            <p className="text-base text-accent font-medium">
              — {pt.scripture}
            </p>
          </div>
        ))}

        <div className="space-y-3">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">
            Application
          </h2>
          <p className="text-lg md:text-xl text-foreground leading-[2]">
            {sermon.application}
          </p>
        </div>

        <div className="space-y-3 border-t border-border pt-8">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-accent">
            Closing & Altar Call
          </h2>
          <p className="text-lg md:text-xl text-foreground leading-[2]">
            {sermon.closing}
          </p>
        </div>

        <div className="h-32" /> {/* Bottom padding for comfortable scrolling */}
      </div>
    </div>
  );
}
