import { type LucideIcon, Heart, GitFork, LayoutGrid, ListChecks, Sprout } from "lucide-react";

// Canonical "Getting Started" guide: the five keyed sections in order, each with a
// title, an icon, and built-in default content (clean HTML). The Getting Started tab
// renders an admin's published override when present, else this default. The admin
// editor also uses `defaultHtml` for its "Load default" affordance — single source.

export interface GuideSectionDef {
  key: string;
  title: string;
  icon: LucideIcon;
  defaultHtml: string;
}

export const GUIDE_SECTIONS: GuideSectionDef[] = [
  {
    key: "heart",
    title: "Why Victory Exists",
    icon: Heart,
    defaultHtml: `<p>This isn't a habit tracker or a self-improvement app. The Victory Assistant is about one thing: learning to rule your spirit and walk with God.</p>
<p><em>"He that hath no rule over his own spirit is like a city that is broken down, and without walls."</em> — Proverbs 25:28</p>
<p>Ruling your spirit <strong>is</strong> the walls — and everything else you build with God lives inside them.</p>
<p>The whole space is built on grace, not performance. You will have hard days. When you do, you get back up — you are never shamed here, and a rough day never erases your progress. The goal is faithfulness over time, not a perfect record.</p>`,
  },
  {
    key: "walk-vs-battles",
    title: "The Two Postures: Your Walk and Your Battles",
    icon: GitFork,
    defaultHtml: `<p>The most important thing to understand is the difference between <strong>My Walk</strong> and <strong>My Battles</strong>, because everything is organized around it.</p>
<p><strong>My Walk</strong> is your standing, ongoing walk with God — the disciplines you keep day by day and week by week, no matter what's happening. It's continuous.</p>
<p><strong>My Battles</strong> is for the acute, named fight — when you can say "I'm struggling with THIS right now." It's situational and time-bound.</p>
<p>Think of it this way: your Walk is who you are becoming; a Battle is a specific enemy you're facing today. When a battle is won, what you learned folds back into your Walk.</p>
<p>Use My Walk every day. Go to My Battles when something specific rises up.</p>`,
  },
  {
    key: "sections",
    title: "What Each Part Is For",
    icon: LayoutGrid,
    defaultHtml: `<p>A short guided tour of the space:</p>
<ul>
<li><strong>Getting Started</strong> — you're here. The map of how everything works. Come back anytime.</li>
<li><strong>Victory Home</strong> — your daily glance: today's verse, what's left to do today, your progress at a glance, and recent check-ins. Start here each day.</li>
<li><strong>My Foundation</strong> — what the system understands about you: your story, your spiritual profile, and how well it knows you. The more honest you are, the more personal everything becomes.</li>
<li><strong>My Walk</strong> — the heart of your ongoing walk: the five areas (your disciplines), your journal, prayer builder, and your growth over time.</li>
<li><strong>My Battles</strong> — for the fight in front of you: check in on how you're really doing, get Scripture for your exact situation, and work a focused plan for a named battle.</li>
<li><strong>My Resources</strong> — your library: the Prayer Builder and the teachings you've saved.</li>
<li><strong>Michael, your companion</strong> — always on the right-hand side wherever you are in Victory. He knows which part you're in and walks with you. Talk to him anytime.</li>
</ul>`,
  },
  {
    key: "first-week",
    title: "Your First Week: Start Here",
    icon: ListChecks,
    defaultHtml: `<p>You don't have to do everything at once. Walk it in order:</p>
<ol>
<li><strong>Set your PIN.</strong> Victory is private — it's between you and God. Your PIN keeps it that way, even on a shared phone.</li>
<li><strong>Visit My Foundation and be honest.</strong> Tell it your story. This is what makes everything personal — it can only walk with you as far as you let it know you.</li>
<li><strong>Begin with the keystone — Ruling Your Spirit.</strong> Tonight, do your first evening reflection across the five gates: your eyes, ears, mouth, mind, and the company you keep. Be honest, not perfect.</li>
<li><strong>Log your first prayer.</strong> Don't worry about how long. Ten minutes. The win is that you showed up.</li>
<li><strong>Study one chapter in the Word.</strong> Pick a chapter, work the five questions — who, what, when and where, why it matters, who God is in it. Understanding, not speed.</li>
<li><strong>Talk to Michael.</strong> Tell him where you are. Ask him anything.</li>
<li><strong>When a real battle rises, name it in My Battles.</strong> Don't wait until you're overwhelmed — bring it while it's still small.</li>
</ol>
<p>Do that, and you've begun. Everything else grows from here.</p>`,
  },
  {
    key: "how-areas-work",
    title: "How the Five Areas Work",
    icon: Sprout,
    defaultHtml: `<p>Each area in My Walk grows differently, on purpose:</p>
<ul>
<li><strong>Ruling Your Spirit (the keystone)</strong> — a daily reflection across five gates: eyes, ears, mouth, mind, and company. This is the wall around everything else. Showing up each day builds your streak; a missed day is met with grace, not a reset.</li>
<li><strong>Prayer</strong> — a ladder that grows by consistency, not by the clock. Start at ten minutes a day. As it becomes natural, the time grows on its own. Relationship, not performance.</li>
<li><strong>The Word</strong> — comprehension over completion. One chapter a week, studied through who/what/when/where/how. A week spent understanding one passage beats rushing through ten.</li>
<li><strong>Ministry</strong> — commitment, not a streak. Be plugged in, not a spectator. Name what you're serving in, and stay engaged.</li>
<li><strong>Submission</strong> — a reflection, not a scoreboard. Living under God's authority first, then the authority He's placed in your life. The question is the posture of your heart, not a checklist.</li>
</ul>
<p>Across all of them, one rule holds: <strong>completing the practice is what matters.</strong> Your progress is never punished for an honest hard day.</p>`,
  },
];
