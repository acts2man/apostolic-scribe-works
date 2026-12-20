import { type LucideIcon, Heart, Moon, BrickWall, Sun, Swords, Footprints, Anchor } from "lucide-react";

// Canonical "Getting Started" guide for Walk in Victory: the keyed sections in order,
// each with a title, an icon, and built-in default content (clean HTML). The Getting
// Started page renders an admin's published override when present, else this default.
// The admin editor also uses `defaultHtml` for its "Load default" affordance — single source.
//
// Rewritten 2026-12-13 for the Wall, and again 2026-12-18 for the redesign (the goal, the
// daily check-in, My Wall, Progress). Keys were kept; victory_guide_sections had no rows.

export interface GuideSectionDef {
  key: string;
  title: string;
  icon: LucideIcon;
  defaultHtml: string;
}

export const GUIDE_SECTIONS: GuideSectionDef[] = [
  {
    key: "why",
    title: "The Goal",
    icon: Heart,
    defaultHtml: `<blockquote>“Whereby are given unto us exceeding great and precious promises: that by these ye might be partakers of the divine nature, having escaped the corruption that is in the world through lust.” — 2 Peter 1:4</blockquote>
<p>Walk in Victory is where you learn to rule over yourself. The goal is to escape the corruption that is in the world through lust: to cleanse yourself from all filthiness of the flesh and spirit, perfecting holiness in the fear of God (2 Corinthians 7:1), and to bring the body into subjection (1 Corinthians 9:27).</p>
<p>The enemy only comes through the lust of the flesh, the lust of the eyes, and the pride of life (1 John 2:16). Conquer the flesh, and every enemy that works through it is conquered. Every day you make marked progress: gain the victory, sustain it, and build momentum in the Spirit.</p>
<p>It is private. Everything in it sits behind a PIN of its own, separate from your sign-in. Only you and Michael see it.</p>`,
  },
  {
    key: "today",
    title: "Today: Your Strength",
    icon: Sun,
    defaultHtml: `<p>The power to rule yourself comes from three things: <strong>prayer, the Word and fasting</strong>. Today has a tile for each.</p>
<ul>
<li><strong>Prayer:</strong> how many minutes, and if you want, how it was, what you brought to Him, how it impacted you and what you heard from God.</li>
<li><strong>The Word:</strong> what you read (a chapter is suggested for the gate that needs it most), how it impacted you and what you heard from God.</li>
<li><strong>Fasting:</strong> whether you fasted today, what kind, and your notes. You can also plan a fast for the week.</li>
</ul>
<p>Every note is optional. Tap the tile, mark it, and add as much or as little as you like.</p>`,
  },
  {
    key: "watch",
    title: "The Check-in: One Minute a Day",
    icon: Moon,
    defaultHtml: `<p>Once a day, any time before you sleep, check in. For each of your five gates, tap one answer:</p>
<ul>
<li><strong>Held:</strong> it was tested and you kept it.</li>
<li><strong>Slipped:</strong> something got through.</li>
<li><strong>Not tested:</strong> nothing came at it today.</li>
</ul>
<p>Under any gate you can add notes: what came at it, how hard it was, how you held it or what failed, and how to be stronger next time. Those notes are what make the weekly recap useful. You can open the check-in again the same day and change it.</p>
<p>“If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.” A slip you name gets mended. One you hide stays open.</p>`,
  },
  {
    key: "wall",
    title: "My Wall: A Brick for Every Gate You Hold",
    icon: BrickWall,
    defaultHtml: `<blockquote>“He that hath no rule over his own spirit is like a city that is broken down, and without walls.” — Proverbs 25:28</blockquote>
<ul>
<li><strong>Five gates:</strong> Eye, Ear, Mouth, Mind and Company. Everything that comes at you comes through one of them.</li>
<li><strong>A brick for every hold.</strong> Each day a gate holds, a brick is laid on that gate’s part of the wall.</li>
<li><strong>Cracks, not demolition.</strong> A slip cracks that gate. Hold it three days and the crack is mended.</li>
<li><strong>The foundation.</strong> The strip under the wall shows this week’s prayer, Word and fasting.</li>
</ul>
<p>Bricks are never taken away. A missed day lays nothing, and it takes nothing. Tap any gate to see its last fourteen days, what comes at it, your own notes, and the verse to say when it comes.</p>`,
  },
  {
    key: "ride",
    title: "Progress and Your Weekly Recap",
    icon: Footprints,
    defaultHtml: `<p><strong>Your week</strong> sums up the last seven days: bricks laid, slips, prayer, the Word and fasting, your <strong>strong points</strong>, your <strong>weak points</strong>, and what to do <strong>going into next week</strong> (your own “next time” notes come first). Under it are all your notes from the week, day by day. Step back to earlier weeks with the arrows.</p>
<p><strong>Strength works</strong> compares the days you prayed, read or fasted with the days you did not: how many of your tested gates held on each. It is your own record showing you what strength does.</p>
<p>Once a month, take the look-back with Michael: your walk, your church and your service.</p>`,
  },
  {
    key: "michael",
    title: "Michael",
    icon: Anchor,
    defaultHtml: `<p>Michael is the companion who walks this with you. Open him from the Michael tab on any page. He can see your check-ins and notes, so you do not have to explain yourself each time, and he answers from Scripture.</p>
<p>“Your knowledge base: What Michael knows” (under More) has two parts. <b>What Michael knows</b> is his picture of you: who you are, the season you are in, what you are dealing with, where you are strong and where you are right now, with a box to tell him something plainly. <b>Knowledge base</b> holds everything you have given him, written or uploaded as a file, to read, add to or remove any time.</p>
<p><strong>Your first week:</strong> pray, read, and check in every day. Add a note when something comes at a gate. At the end of the week, read your recap on Progress.</p>`,
  },
  {
    key: "armory",
    title: "Field Manuals",
    icon: Swords,
    defaultHtml: `<p>For each thing that comes at your gates there is a field manual: what it is, the lie it tells, what to do, and the verses to stand on. Manuals are written and approved before anyone sees them. Find them under More, or from a gate’s page.</p>`,
  },
];
