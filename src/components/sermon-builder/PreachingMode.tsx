import { X, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

interface PreachingModeProps {
  sermon: GeneratedSermon;
  onClose: () => void;
}

export default function PreachingMode({ sermon, onClose }: PreachingModeProps) {
  const isNew = !!sermon.scriptureText;
  const title = sermon.title || sermon.titles?.[0] || "Untitled Sermon";

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-auto">
      <div className="sticky top-0 bg-background/90 backdrop-blur-sm border-b border-border px-6 py-3 flex items-center justify-between">
        <span className="font-display text-sm font-semibold text-muted-foreground flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent" /> Preaching View
        </span>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-10">
        {isNew ? (
          <>
            {/* Scripture first */}
            <div className="border-b border-border pb-8">
              <p className="text-lg md:text-xl text-accent italic leading-[2]">{sermon.scriptureText}</p>
              {sermon.supportingScripture && (
                <p className="text-base text-muted-foreground italic mt-3">{sermon.supportingScripture}</p>
              )}
            </div>

            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight">
              {title}
            </h1>

            <p className="text-xl md:text-2xl text-accent italic font-medium leading-relaxed">
              "{sermon.anchorStatement}"
            </p>

            {/* Opening Connection */}
            <div className="border-t border-border pt-8">
              <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">
                {sermon.openingConnection}
              </p>
            </div>

            {/* Context */}
            <div className="space-y-3">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Setting</h2>
              <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.context}</p>
            </div>

            {/* Tension */}
            <div className="space-y-3">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Tension</h2>
              <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.tension}</p>
            </div>

            {/* Revelation Movements */}
            {sermon.revelation1 && (
              <div className="space-y-3">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">{sermon.revelation1.heading}</h2>
                <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.revelation1.content}</p>
              </div>
            )}
            {sermon.revelation2 && (
              <div className="space-y-3">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">{sermon.revelation2.heading}</h2>
                <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.revelation2.content}</p>
              </div>
            )}
            {sermon.revelation3 && (
              <div className="space-y-3">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">{sermon.revelation3.heading}</h2>
                <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.revelation3.content}</p>
              </div>
            )}

            {/* Application */}
            <div className="space-y-3">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Application</h2>
              <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.application}</p>
            </div>

            {/* Prophetic Build */}
            <div className="space-y-3">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Prophetic Build</h2>
              <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.propheticBuild}</p>
            </div>

            {/* Altar Call */}
            <div className="space-y-3 border-t border-border pt-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-accent">Altar Call</h2>
              <p className="text-lg md:text-xl text-foreground leading-[2] whitespace-pre-line">{sermon.altarCall}</p>
            </div>
          </>
        ) : (
          /* Legacy */
          <>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight">
              {sermon.titles?.[0]}
            </h1>
            {sermon.bigIdea && (
              <p className="text-xl md:text-2xl text-accent italic font-medium leading-relaxed">"{sermon.bigIdea}"</p>
            )}
            {sermon.hook && (
              <div className="border-t border-border pt-8">
                <p className="text-lg md:text-xl text-foreground leading-[2]">{sermon.hook}</p>
              </div>
            )}
            {sermon.points?.map((pt, i) => (
              <div key={i} className="space-y-3">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">{pt.title}</h2>
                <p className="text-lg md:text-xl text-foreground leading-[2]">{pt.sub}</p>
              </div>
            ))}
            {sermon.application && (
              <div className="space-y-3">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Application</h2>
                <p className="text-lg md:text-xl text-foreground leading-[2]">{sermon.application}</p>
              </div>
            )}
            {sermon.closing && (
              <div className="space-y-3 border-t border-border pt-8">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-accent">Closing & Altar Call</h2>
                <p className="text-lg md:text-xl text-foreground leading-[2]">{sermon.closing}</p>
              </div>
            )}
          </>
        )}

        <div className="h-32" />
      </div>
    </div>
  );
}
