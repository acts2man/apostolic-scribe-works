import { DEMO_USER_ID } from "./config";

/**
 * Walk in Victory for the demo. The owner's own record is private and is never copied,
 * so the demo shows a short sample walk instead, dated from today backwards so the wall,
 * the week and the recap always have something to show.
 */
const pad = (n: number) => String(n).padStart(2, "0");
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

type V = "held" | "slip" | "none";
const plan: { off: number; g: [V, V, V, V, V]; pray: number; read: string; fasted?: boolean; note?: string }[] = [
  { off: 13, g: ["held", "held", "slip", "held", "none"], pray: 15, read: "Psalm 1" },
  { off: 12, g: ["held", "held", "held", "held", "held"], pray: 20, read: "Psalm 19" },
  { off: 11, g: ["slip", "held", "held", "held", "none"], pray: 10, read: "Proverbs 4" },
  { off: 10, g: ["held", "held", "held", "slip", "held"], pray: 25, read: "Matthew 5", fasted: true },
  { off: 9, g: ["held", "held", "held", "held", "held"], pray: 30, read: "Matthew 6" },
  { off: 7, g: ["held", "none", "held", "held", "held"], pray: 20, read: "Romans 6" },
  { off: 6, g: ["held", "held", "held", "held", "none"], pray: 15, read: "Romans 8" },
  { off: 5, g: ["held", "held", "slip", "held", "held"], pray: 20, read: "Galatians 5", note: "Snapped at my son in the morning. Made it right before supper." },
  { off: 4, g: ["held", "held", "held", "held", "held"], pray: 35, read: "Ephesians 6", fasted: true },
  { off: 3, g: ["held", "held", "held", "held", "held"], pray: 25, read: "2 Peter 1" },
  { off: 2, g: ["held", "held", "held", "held", "none"], pray: 20, read: "James 1" },
  { off: 1, g: ["held", "held", "held", "held", "held"], pray: 30, read: "Psalm 101" },
];
const KEYS = ["eyes", "ears", "mouth", "mind", "company"] as const;

export function sampleVictoryWatches() {
  return plan.map((p, i) => {
    const date = day(p.off);
    const gates: Record<string, { v: V; came?: string; how?: string; improve?: string; hard?: string }> = {};
    p.g.forEach((v, k) => {
      gates[KEYS[k]] = { v };
      if (v === "slip" && KEYS[k] === "mouth") gates.mouth = { v, came: "Pressure at home, tired", how: "Spoke before I prayed", improve: "Pray before I walk in the door", hard: "hard" };
      if (v === "slip" && KEYS[k] === "eyes") gates.eyes = { v, came: "Scrolling late at night", how: "Kept the phone in bed", improve: "Phone stays in the kitchen after 10", hard: "very" };
      if (v === "slip" && KEYS[k] === "mind") gates.mind = { v, came: "Worry about the bills", how: "Let it run instead of casting it on Him", improve: "Read Philippians 4:6-7 out loud", hard: "hard" };
      if (v === "held" && KEYS[k] === "eyes" && i === 8) gates.eyes = { v, came: "Same late-night pull", how: "Phone in the kitchen, Psalm 101:3 on the fridge", hard: "hard" };
    });
    const at = `${date}T21:30:00.000Z`;
    return {
      id: `de000000-0000-4000-9000-0000000000${pad(i + 10)}`,
      user_id: DEMO_USER_ID,
      watch_date: date,
      marks: {},
      nothing_came: false,
      thanks: null,
      prayer_minutes: p.pray,
      prayer_when: "morning",
      prayed_in_spirit: true,
      prayer_note: null,
      word_read: p.read,
      word_said: null,
      word_answers: {},
      fasted: !!p.fasted,
      sealed_line: null,
      sealed_at: at,
      created_at: at,
      updated_at: at,
      gates,
      prayer_detail: { quality: p.pray >= 25 ? "strong" : "steady" },
      word_detail: {},
      fast_detail: p.fasted ? { kind: "Sunrise to sunset" } : {},
      day_note: p.note ?? null,
    };
  });
}
