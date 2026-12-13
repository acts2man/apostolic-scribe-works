import { type LucideIcon, Heart, ShieldCheck, LayoutGrid, ListChecks, Sprout } from "lucide-react";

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
    key: "goal",
    title: "Ruling Your Spirit Is the Goal",
    icon: ShieldCheck,
    defaultHtml: `<p>This is not a dashboard of spiritual categories. It is the daily work of governing yourself — your spirit against every influence, inside and out — and the relationship with God that makes it possible.</p>
<p>Three things carry it, and nothing here is more important than these three:</p>
<ul>
<li><strong>Prayer.</strong> Not the length of it. That you came.</li>
<li><strong>The Word.</strong> Understanding one passage, not covering ten.</li>
<li><strong>Telling the truth about how it is going.</strong> Out loud, to Michael. That is the check-in — there is no form to fill in.</li>
</ul>
<p>Everything on screen is one of those three, or the record of them. When a specific fight rises up, you name it to Michael and he keeps it with the rest of your walk — it is not a separate room you have to go find.</p>`,
  },
  {
    key: "sections",
    title: "What Each Part Is For",
    icon: LayoutGrid,
    defaultHtml: `<p>There are three screens and this guide. That is the whole of it.</p>
<ul>
<li><strong>Getting Started</strong> — you're here. What the section is for, and how to begin. Come back anytime.</li>
<li><strong>Victory Home</strong> — the day. Today's verse, today's practice, what you're standing against, and Michael beside it. Start here each morning.</li>
<li><strong>My Walk</strong> — the record. How the last weeks actually went, where the ground is holding and where it isn't, and the five areas themselves. Evidence, not a scoreboard.</li>
<li><strong>My Foundation</strong> — what Michael knows about you. The more honest you are here, the less general his help is. The same idea as the Knowledge Base on the preaching side.</li>
<li><strong>Michael, your companion</strong> — on every screen, wherever you are in Victory. He knows which part you're in. And he writes to the record: when you tell him how the week went, that is your check-in; when you tell him you held your tongue, that becomes a breakthrough you can look back on.</li>
</ul>
<p>Victory stays locked behind its own PIN, separately from the rest of the app. This is the one place you will write the truth into, and it is between you and God.</p>`,
  },
  {
    key: "first-week",
    title: "Your First Week: Start Here",
    icon: ListChecks,
    defaultHtml: `<p>You don't have to do everything at once. Walk it in order:</p>
<ol>
<li><strong>Set your PIN.</strong> Victory is private — it's between you and God. Your PIN keeps it that way, even on a shared phone.</li>
<li><strong>Go to My Foundation and be honest.</strong> Tell it your story. This is what makes everything else personal — Michael can only walk with you as far as you let him know you.</li>
<li><strong>Begin with the keystone — Ruling Your Spirit.</strong> Tonight, do your first evening reflection across the five gates: your eyes, ears, mouth, mind, and the company you keep. Honest, not perfect.</li>
<li><strong>Log your first prayer.</strong> Don't worry about how long. Ten minutes. The win is that you showed up.</li>
<li><strong>Study one chapter in the Word.</strong> Work the five questions — who, what, when and where, why it matters, who God is in it. Understanding, not speed.</li>
<li><strong>Tell Michael how it actually is.</strong> That one conversation is your check-in for the day. If something specific is rising up, name it to him while it is still small.</li>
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
