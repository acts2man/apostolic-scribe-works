import { type LucideIcon, Sparkles, Layers, Palette, ShieldCheck, ListChecks, ScrollText, FolderOpen } from "lucide-react";

// Canonical Message Builder "Getting Started" guide: the seven keyed sections in
// order, each with a title, an icon, and built-in default content (clean HTML).
// The Getting Started tab renders an admin's published override when present, else
// this default. The admin editor also uses `defaultHtml` for its "Load default"
// affordance — single source. Mirrors src/lib/victoryGuideContent.ts.

export interface GuideSectionDef {
  key: string;
  title: string;
  icon: LucideIcon;
  defaultHtml: string;
}

export const MESSAGE_GUIDE_SECTIONS: GuideSectionDef[] = [
  {
    key: "overview",
    title: "What the Message Builder Is",
    icon: Sparkles,
    defaultHtml: `<p>The Message Builder turns a burden into a finished, preachable message — shaped by how YOU preach and guarded, start to finish, by sound Apostolic doctrine. You bring the seed: a scripture, a subject, or just what's stirring in you. It builds a full manuscript you can refine, edit, and carry into the pulpit.</p>
<p>It is not a replacement for your study or your anointing — it's a tool that drafts fast so you can spend your time hearing from God and shaping the word, not staring at a blank page.</p>`,
  },
  {
    key: "seven-movements",
    title: "Every Message Has Seven Movements",
    icon: Layers,
    defaultHtml: `<p>However you preach it, every message the builder creates moves through the same seven parts:</p>
<ol>
<li><strong>Opening</strong> — draw them in</li>
<li><strong>Context</strong> — set the ground</li>
<li><strong>Tension</strong> — the problem or question that needs answering</li>
<li><strong>Revelation</strong> — the heart: what God is showing</li>
<li><strong>Application</strong> — what it means for them</li>
<li><strong>Prophetic Build</strong> — the rising call to respond</li>
<li><strong>Altar Call</strong> — the invitation to act on it</li>
</ol>
<p>The skeleton is always these seven. What changes from style to style is HOW each movement is built — a teaching message defines its terms in the Context where an evangelistic one is already exposing the lost condition. Same frame, different fire.</p>`,
  },
  {
    key: "six-styles",
    title: "The Six Preaching Styles",
    icon: Palette,
    defaultHtml: `<p>The style you pick changes how the message is built — its logic, its arc, the way it moves. Pick the one that fits the word you're carrying:</p>
<ul>
<li><strong>Revelatory</strong> — Depth-first. Opens inside the text, names one governing law (seed and harvest, vine and branch), and unveils a single revelation in depth. Preach this when you have one truth to dig deep into. This is the native, default shape.</li>
<li><strong>Topical</strong> — Breadth-first. One theme opened through three to five parallel points, each on its own scripture. Preach this when you want to cover a subject from several angles.</li>
<li><strong>Teaching</strong> — Expositional. Walks one passage in its own order, defining the terms and applying each movement as you go. Preach this when you want to take a congregation carefully through a text.</li>
<li><strong>Story-Driven (Narrative)</strong> — A Bible story carries the whole message. It moves scene by scene, builds the tension, withholds the turn, and lets the truth break open in the resolution. Preach this when the story itself is the sermon.</li>
<li><strong>Prophetic</strong> — A present-tense word delivered as God's messenger. It runs hot from the first line and escalates — indictment, warning, summons, promise — every charge on a scripture. Preach this when the moment calls for confrontation and a call to return.</li>
<li><strong>Evangelistic</strong> — Built toward the altar as its destination. It exposes the lost condition, lifts up the provision, presses the urgency, and pleads the hearer to come — landing on the full Acts 2:38 plan. Preach this when souls need to be born again.</li>
</ul>`,
  },
  {
    key: "doctrine-guard",
    title: "Your Doctrine Is Guarded — Every Time",
    icon: ShieldCheck,
    defaultHtml: `<p>You don't have to worry that the AI will drift. Every message, in every style, is built with Apostolic doctrine wired into the generation itself — and then passed through a second silent check that scans and corrects the draft before you ever see it.</p>
<p>Jesus is the fullness of the Godhead; there is no Trinitarian language; salvation is the full Acts 2:38 pattern.</p>
<p>The Evangelistic style holds the plan of salvation without compromise — repentance, baptism in the name of Jesus for the remission of sins, and the baptism of the Holy Ghost with the evidence of speaking in tongues — and will not soften it into a sinner's prayer or &ldquo;just believe.&rdquo; The Prophetic style preaches the coming of the Lord as readiness and repentance, not a prophecy chart.</p>
<p>You preach with confidence; the guardrails hold the line.</p>`,
  },
  {
    key: "first-message",
    title: "Building Your First Message",
    icon: ListChecks,
    defaultHtml: `<p>Walk it in order:</p>
<ol>
<li><strong>Pick your preaching style.</strong> You'll be asked to choose before you can build — this is what shapes the whole message. You can set a default in Settings and override it for any single message.</li>
<li><strong>Bring your burden.</strong> In the Message Assistant, describe what's stirring in you — the scripture, the subject, the need you're preaching to. Talk to it the way you'd tell a friend what God's put on your heart. What you describe is what it builds from.</li>
<li><strong>Build it.</strong> The message generates in the background and fills in section by section. Give it a few minutes — it's doing real work.</li>
<li><strong>Refine it.</strong> Nothing is final. Rework a single section, re-tone the whole message, regenerate a part, or just ask the Assistant for changes in plain words.</li>
<li><strong>Move to the Manuscript.</strong> When the shape is right, open the Preach Editor — a clean, full-page document you can polish by hand, format, and even dictate into with your voice.</li>
<li><strong>Preach it.</strong> From the Manuscript you can enter Pulpit Mode, a full-screen teleprompter for delivery.</li>
</ol>`,
  },
  {
    key: "manuscript-pulpit",
    title: "The Manuscript and Pulpit Mode",
    icon: ScrollText,
    defaultHtml: `<p>The Manuscript (the &ldquo;Preach Editor&rdquo;) is your message as one continuous, preachable document — separate from the section cards in the builder. Here you rewrite by hand, format it the way you want it, zoom the text, drop into focus or fullscreen, and even dictate edits with the microphone. It saves as you go.</p>
<p>From the Manuscript you can enter Pulpit Mode — a full-screen teleprompter for the pulpit. In supported browsers (Chrome and Edge) it can follow your voice as you preach and scroll to keep up; in any browser you can scroll, tap a spot to jump, or use the arrow keys.</p>
<blockquote>A note for now: Pulpit Mode's display settings reset each time you open it, so set them fresh before you step up to preach.</blockquote>`,
  },
  {
    key: "where-it-goes",
    title: "Where Your Messages Live",
    icon: FolderOpen,
    defaultHtml: `<p>Every message saves automatically as you work, and your in-progress session is held so you can step away and come back.</p>
<p>To find what you've built, open <strong>My Sermons</strong> from the menu — your saved and draft messages are there; open any one to pick up where you left off.</p>
<p>You can also start a message straight from your study: send a verse or an insight from the Study tools or your Notes into the Message Builder, and it arrives already loaded as your burden, ready to build.</p>`,
  },
];
