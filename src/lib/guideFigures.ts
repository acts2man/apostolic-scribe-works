// The Getting started snapshots — the approved preview's own pictures of the
// redesigned screens, a wide one for a desktop and a phone one for a phone.
// They are bundled from src/assets/guide/, so they ship with every build on any
// host. (The guide's earlier pictures were Lovable asset links, /__l5e/…, which
// only Lovable's hosting serves; on Netlify they never loaded.)
import type { GuideFigure } from "@/components/resources/GuidePage";

const files = import.meta.glob("@/assets/guide/*.jpg", { eager: true, import: "default" }) as Record<string, string>;

function fig(name: string, alt: string): GuideFigure {
  const pick = (kind: "wide" | "phone") =>
    Object.entries(files).find(([path]) => path.endsWith(`/${name}-${kind}.jpg`))?.[1] ?? "";
  return { src: pick("wide"), phone: pick("phone"), alt };
}

export const MESSAGE_GUIDE_FIGURES: Record<string, GuideFigure[]> = {
  overview: [fig("overview", "The Message Builder workspace — Assistant on the left, manuscript on the right")],
  "seven-movements": [fig("movements", "The seven-section message outline")],
  "six-styles": [fig("styles", "The preaching-style picker open in the Message Builder")],
  "doctrine-guard": [fig("doctrine", "A message being built — the Validate step is where the draft is checked before you see it")],
  "first-message": [fig("first", "Starting a message — your burden, the scripture, the message type and the voice reference")],
  "manuscript-pulpit": [
    fig("manuscript", "The Preach Editor — your message as one continuous document"),
    fig("pulpit", "Pulpit Mode — full-screen teleprompter for the pulpit"),
  ],
  "where-it-goes": [fig("sermons", "The My Sermons list")],
};

// The redesign (2026-12-18) changed every Victory screen; the earlier snapshots showed the
// old ones, so the guide shows none until new ones are taken. The PIN screen is unchanged.
export const VICTORY_GUIDE_FIGURES: Record<string, GuideFigure[]> = {
  why: [fig("v-pin", "Victory opens with its own four-digit PIN")],
};
