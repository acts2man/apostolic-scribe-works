import { Check } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TRANSLATIONS, type TranslationId } from "@/services/bibleApi";
import { cn } from "@/lib/utils";

// The list IS the supported list now. It used to carry NKJV, ESV and NASB as
// permanently disabled rows, which promised translations that cannot be added:
// they are copyrighted and need a paid publisher licence. Offering a greyed-out
// row forever is worse than not offering it.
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
        <p className="text-xs text-muted-foreground mb-3">
          KJV stays the translation every generated message quotes. These are for reading beside it.
        </p>
        <div className="space-y-1.5">
          {TRANSLATIONS.map((t) => {
            const isActive = current === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  onSelect(t.id);
                  onOpenChange(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 transition-all text-left",
                  isActive
                    ? "bg-accent/10 border border-accent/40"
                    : "border border-border hover:border-accent/30 hover:bg-muted/40",
                )}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{t.label}</p>
                  <p className="text-xs text-muted-foreground">{t.name}</p>
                  {t.note && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{t.note}</p>}
                </div>
                {isActive && <Check className="h-5 w-5 text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
