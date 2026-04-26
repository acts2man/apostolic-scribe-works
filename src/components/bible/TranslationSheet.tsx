import { Check } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TRANSLATIONS, type TranslationId } from "@/services/bibleApi";
import { cn } from "@/lib/utils";

// Display list — only KJV/ASV are wired to the API today.
// We surface the requested options but disable the ones not yet supported so behavior stays intact.
const DISPLAY_TRANSLATIONS: { id: TranslationId | "nkjv" | "esv" | "nasb"; label: string; name: string; available: boolean }[] = [
  { id: "kjv", label: "KJV", name: "King James Version", available: true },
  { id: "asv", label: "ASV", name: "American Standard Version", available: true },
  { id: "nkjv", label: "NKJV", name: "New King James Version", available: false },
  { id: "esv", label: "ESV", name: "English Standard Version", available: false },
  { id: "nasb", label: "NASB", name: "New American Standard", available: false },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: TranslationId;
  onSelect: (id: TranslationId) => void;
}

export function TranslationSheet({ open, onOpenChange, current, onSelect }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl border-border bg-background pb-8">
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30 mb-4" />
        <SheetHeader className="mb-4">
          <SheetTitle className="text-base">Choose Translation</SheetTitle>
        </SheetHeader>
        <div className="space-y-1.5">
          {DISPLAY_TRANSLATIONS.map((t) => {
            const isActive = t.available && current === (t.id as TranslationId);
            const supported = TRANSLATIONS.some(x => x.id === t.id);
            return (
              <button
                key={t.id}
                disabled={!supported}
                onClick={() => {
                  if (!supported) return;
                  onSelect(t.id as TranslationId);
                  onOpenChange(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 transition-all text-left",
                  isActive
                    ? "bg-accent/10 border border-accent/40"
                    : "border border-border hover:border-accent/30 hover:bg-muted/40",
                  !supported && "opacity-50 cursor-not-allowed"
                )}
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.label}</p>
                  <p className="text-xs text-muted-foreground">{t.name}</p>
                </div>
                {isActive && <Check className="h-5 w-5 text-accent shrink-0" />}
                {!supported && <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Soon</span>}
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
