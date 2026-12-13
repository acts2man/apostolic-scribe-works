import { type LucideIcon, Heart, Moon, BrickWall, Sun, Swords, Footprints, Anchor } from "lucide-react";

// Canonical "Getting Started" guide for Walk in Victory: the keyed sections in order,
// each with a title, an icon, and built-in default content (clean HTML). The Getting
// Started page renders an admin's published override when present, else this default.
// The admin editor also uses `defaultHtml` for its "Load default" affordance — single source.
//
// Rewritten 2026-12-13 for the Wall (the nightly watch, five gates and the tower).
// The keys changed with it; victory_guide_sections had no rows, so no override was orphaned.

export interface GuideSectionDef {
  key: string;
  title: string;
  icon: LucideIcon;
  defaultHtml: string;
}

export const GUIDE_SECTIONS: GuideSectionDef[] = [
  {
    key: "why",
    title: "Why Victory Exists",
    icon: Heart,
    defaultHtml: `<blockquote>“He that hath no rule over his own spirit is like a city that is broken down, and without walls.” — Proverbs 25:28</blockquote>
<p>Walk in Victory is where you learn to rule your spirit. It is not a list of boxes to tick. It is one honest question, asked every night, and a wall that goes up a stone at a time as you answer it.</p>
<p>It is private. Everything in it sits behind a PIN of its own, separate from your login, and it closes again whenever you leave.</p>`,
  },
  {
    key: "watch",
    title: "The Watch: Two Minutes, Every Night",
    icon: Moon,
    defaultHtml: `<p>The watch is the heart of it. Before you sleep, Michael asks four things:</p>
<ol>
<li><strong>What came at you today?</strong> Tap everything that came, whether you held or not.</li>
<li><strong>Did it get through?</strong> For each one: held, or through. Then when it came, and where you were.</li>
<li><strong>What were you standing on?</strong> How long you prayed and when, and whether you were fasting.</li>
<li><strong>Seal it.</strong> One line for tomorrow, and the watch is kept.</li>
</ol>
<p>“Watch and pray, that ye enter not into temptation.” A breach you name is a breach that gets repaired.</p>`,
  },
  {
    key: "wall",
    title: "The Wall: Five Gates and a Tower",
    icon: BrickWall,
    defaultHtml: `<p>What you answer at night is built into something you can see.</p>
<ul>
<li><strong>Five gates:</strong> Eyes, Ears, Mouth, Mind and Company. Everything that comes at you comes through one of them.</li>
<li><strong>A stone for every hold.</strong> Each night you hold at a gate, a stone is laid in that gate’s wall.</li>
<li><strong>A stone for every watch.</strong> Each night you keep the watch, a stone goes into the watchtower: fifty-two in all.</li>
<li><strong>Cracks, not demolition.</strong> When something gets through, that gate cracks. Three held nights repair it.</li>
</ul>
<p>Stones are never taken away. A missed night lays nothing, and it takes nothing.</p>`,
  },
  {
    key: "today",
    title: "Today: One Charge for the Day",
    icon: Sun,
    defaultHtml: `<p>Each morning there is one charge, drawn from where your wall is weakest, with the scripture it stands on. Under it is the day set out in order: pray before anything else, the Word chosen for that gate, what to do when it comes, and the watch tonight.</p>
<p>It also tells you why you were given that charge, in plain words, from what you marked on your own watches.</p>`,
  },
  {
    key: "armory",
    title: "The Armory: What Is Written",
    icon: Swords,
    defaultHtml: `<p>For each thing that comes at you there is a field manual: what it is, how it usually gets in, and what to do. Manuals are written and approved before anyone sees them. They are never made up on the spot.</p>
<p>Beside each one are the verses to stand on, and a sword drill that hides the words a few at a time until you can say the verse without looking.</p>`,
  },
  {
    key: "ride",
    title: "The Night Ride and the Assembly",
    icon: Footprints,
    defaultHtml: `<p><strong>The night ride</strong> is weekly. Nehemiah rode out at night to see where the wall was broken before he built. This is the same: it shows when things get through, where you were, and what you were standing on. Until there are thirty entries it tells you it is an early read, and to treat what it shows as leads, not verdicts.</p>
<p><strong>The assembly</strong> is monthly. It asks about the two things that are not nightly: your ministry, and your submission.</p>`,
  },
  {
    key: "michael",
    title: "Michael and Your Foundation",
    icon: Anchor,
    defaultHtml: `<p>Michael is the companion who keeps the watch with you. He can see your wall, your watches and your foundation, so you do not have to explain yourself each time you talk to him.</p>
<p>Your foundation is what you have told him: your story, your season, and what you have handed him in your own words. You can read all of it, and add to it, at any time.</p>
<p><strong>Your first week:</strong> keep the watch every night, and do nothing else. Let the wall start. The rest will make sense once there are stones in it.</p>`,
  },
];
