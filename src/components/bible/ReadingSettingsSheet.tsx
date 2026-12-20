import { ReaderSheet } from "./ReaderSheet";

export type ReadingFont = "serif" | "sans";
export type ReadingTheme = "light" | "dark" | "sepia";
export type LineSpacing = "comfortable" | "compact";

export interface ReadingSettings {
  fontSize: number;       // 14 - 34
  font: ReadingFont;
  theme: ReadingTheme;
  spacing: LineSpacing;
  redLetters: boolean;    // the words of Jesus in red (KJV)
}

export const DEFAULT_SETTINGS: ReadingSettings = {
  fontSize: 20,
  font: "serif",
  theme: "light",
  spacing: "comfortable",
  redLetters: true,
};

/** The sizes the quick "Aa" control steps through (px). 20 is the ordinary size. */
export const READER_SIZES = [14, 16, 18, 20, 22, 24, 26, 28, 31, 34];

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

// The three pages, shown in their own paper and ink so the choice is the preview.
const PAGES: { id: ReadingTheme; name: string; paper: string; ink: string }[] = [
  { id: "light", name: "Light", paper: "#ffffff", ink: "#1b2028" },
  { id: "sepia", name: "Sepia", paper: "#f6eedb", ink: "#3a2e1d" },
  { id: "dark", name: "Dark", paper: "#10151c", ink: "#e9e3d5" },
];

export function ReadingSettingsSheet({ open, onOpenChange, value, onChange }: Props) {
  const update = (patch: Partial<ReadingSettings>) => {
    const next = { ...value, ...patch };
    onChange(next);
    saveSettings(next);
  };

  return (
    <ReaderSheet open={open} onOpenChange={onOpenChange} label="Text settings" eyebrow="Text" title="How the page reads">
      <span className="mx-f-label">Size · {value.fontSize}</span>
      <div className="mx-size-row">
        <span style={{ fontSize: 15 }}>A</span>
        <input
          className="mx-range"
          type="range"
          min={14}
          max={34}
          step={1}
          value={value.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
          aria-label="Text size"
        />
        <span style={{ fontSize: 26 }}>A</span>
      </div>

      <span className="mx-f-label">Typeface</span>
      <div className="mx-chips">
        <button type="button" className="mx-chip" aria-pressed={value.font === "serif"} onClick={() => update({ font: "serif" })}>Serif</button>
        <button type="button" className="mx-chip" aria-pressed={value.font === "sans"} onClick={() => update({ font: "sans" })}>Sans</button>
      </div>

      <span className="mx-f-label">Page</span>
      <div className="mx-themes">
        {PAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={value.theme === p.id}
            onClick={() => update({ theme: p.id })}
            style={{ background: p.paper, color: p.ink }}
          >
            <i>Aa</i>
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      <span className="mx-f-label">Line spacing</span>
      <div className="mx-chips">
        <button type="button" className="mx-chip" aria-pressed={value.spacing === "comfortable"} onClick={() => update({ spacing: "comfortable" })}>Comfortable</button>
        <button type="button" className="mx-chip" aria-pressed={value.spacing === "compact"} onClick={() => update({ spacing: "compact" })}>Compact</button>
      </div>

      <span className="mx-f-label">Words of Jesus</span>
      <div className="mx-chips">
        <button type="button" className="mx-chip" aria-pressed={value.redLetters} onClick={() => update({ redLetters: true })}>In red</button>
        <button type="button" className="mx-chip" aria-pressed={!value.redLetters} onClick={() => update({ redLetters: false })}>Plain</button>
      </div>
      <p className="mos-reader-hint">Red letters show with the King James text.</p>
    </ReaderSheet>
  );
}
