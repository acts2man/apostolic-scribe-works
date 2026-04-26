import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export type ReadingFont = "serif" | "sans";
export type ReadingTheme = "light" | "dark" | "sepia";
export type LineSpacing = "comfortable" | "compact";

export interface ReadingSettings {
  fontSize: number;       // 14 - 28
  font: ReadingFont;
  theme: ReadingTheme;
  spacing: LineSpacing;
}

export const DEFAULT_SETTINGS: ReadingSettings = {
  fontSize: 18,
  font: "serif",
  theme: "light",
  spacing: "comfortable",
};

const STORAGE_KEY = "bible_reader_settings_v1";

export function loadSettings(): ReadingSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: ReadingSettings) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: ReadingSettings;
  onChange: (s: ReadingSettings) => void;
}

export function ReadingSettingsSheet({ open, onOpenChange, value, onChange }: Props) {
  const update = (patch: Partial<ReadingSettings>) => {
    const next = { ...value, ...patch };
    onChange(next);
    saveSettings(next);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl border-border bg-background pb-8">
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30 mb-4" />
        <SheetHeader className="mb-5">
          <SheetTitle className="text-base">Reading Settings</SheetTitle>
        </SheetHeader>

        <div className="space-y-6">
          {/* Font size */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Font Size</label>
              <span className="text-xs tabular-nums text-foreground font-medium">{value.fontSize}px</span>
            </div>
            <Slider
              value={[value.fontSize]}
              min={14}
              max={28}
              step={1}
              onValueChange={([v]) => update({ fontSize: v })}
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>Small</span><span>Medium</span><span>Large</span>
            </div>
          </div>

          {/* Font */}
          <Group label="Typeface">
            <Pill active={value.font === "serif"} onClick={() => update({ font: "serif" })}>Serif</Pill>
            <Pill active={value.font === "sans"} onClick={() => update({ font: "sans" })}>Sans-serif</Pill>
          </Group>

          {/* Theme */}
          <Group label="Theme">
            <Pill active={value.theme === "light"} onClick={() => update({ theme: "light" })}>Light</Pill>
            <Pill active={value.theme === "dark"} onClick={() => update({ theme: "dark" })}>Dark</Pill>
            <Pill active={value.theme === "sepia"} onClick={() => update({ theme: "sepia" })}>Sepia</Pill>
          </Group>

          {/* Spacing */}
          <Group label="Line Spacing">
            <Pill active={value.spacing === "comfortable"} onClick={() => update({ spacing: "comfortable" })}>Comfortable</Pill>
            <Pill active={value.spacing === "compact"} onClick={() => update({ spacing: "compact" })}>Compact</Pill>
          </Group>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">{label}</label>
      <div className="flex gap-2 flex-wrap">{children}</div>
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-4 py-2 rounded-full text-xs font-medium transition-all",
        active
          ? "bg-accent text-accent-foreground shadow-sm"
          : "bg-muted text-foreground hover:bg-muted/70"
      )}
    >
      {children}
    </button>
  );
}
