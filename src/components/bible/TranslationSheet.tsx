import { Check } from "lucide-react";
import { TRANSLATIONS, type TranslationId } from "@/services/bibleApi";
import { ReaderSheet } from "./ReaderSheet";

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

const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export function TranslationSheet({ open, onOpenChange, current, onSelect }: Props) {
  return (
    <ReaderSheet
      open={open}
      onOpenChange={onOpenChange}
      label="Translation"
      eyebrow="Translation"
      title={`${COUNT[TRANSLATIONS.length] ?? TRANSLATIONS.length}, all free to read`}
    >
      <p className="mx-vnote">
        KJV stays the translation every generated message quotes. These are for reading beside it.
      </p>
      <div className="mos-reader-opts">
        {TRANSLATIONS.map((t) => {
          const isActive = current === t.id;
          return (
            <button
              key={t.id}
              type="button"
              className="mx-opt"
              aria-pressed={isActive}
              onClick={() => {
                onSelect(t.id);
                onOpenChange(false);
              }}
            >
              <span className="mx-k">{t.label}</span>
              <div>
                <strong>{t.name}</strong>
                {t.note && <small>{t.note}</small>}
              </div>
              {isActive && <span className="mx-tick"><Check strokeWidth={3} /></span>}
            </button>
          );
        })}
      </div>
    </ReaderSheet>
  );
}
