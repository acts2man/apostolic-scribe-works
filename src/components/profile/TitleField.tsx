import { useEffect, useState } from "react";
import { MINISTERIAL_TITLES, isListedTitle } from "@/lib/ministerName";

const OTHER = "__other";

/**
 * Ministerial title: a list (Pastor, Bishop, Evangelist…), "None", and "Other" with its own box.
 * `value` is the stored title (null = none); `onChange` gets the title to store.
 */
export function TitleField({ id, value, onChange, selectClassName, inputClassName }: {
  id: string;
  value: string | null;
  onChange: (title: string | null) => void;
  selectClassName?: string;
  inputClassName?: string;
}) {
  const [other, setOther] = useState(!!value && !isListedTitle(value));
  useEffect(() => { if (value && !isListedTitle(value)) setOther(true); }, [value]);
  const sel = other ? OTHER : value ?? "";
  return (
    <>
      <select id={id} className={selectClassName} value={sel}
        onChange={(e) => {
          const v = e.target.value;
          if (v === OTHER) { setOther(true); onChange(value && !isListedTitle(value) ? value : ""); return; }
          setOther(false);
          onChange(v || null);
        }}>
        <option value="">None</option>
        {MINISTERIAL_TITLES.map((t) => <option key={t} value={t}>{t}</option>)}
        <option value={OTHER}>Other…</option>
      </select>
      {other && (
        <input className={inputClassName} aria-label="Your title" placeholder="Type your title"
          value={value ?? ""} maxLength={40} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
      )}
    </>
  );
}

/** Tidy a title before saving: trimmed, capitalised, empty = none. */
export function cleanTitle(t: string | null | undefined): string | null {
  const s = (t ?? "").trim().replace(/\s+/g, " ");
  if (!s) return null;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
