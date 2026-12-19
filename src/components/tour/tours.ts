/**
 * The guided tours: one per section, shown the first time a member opens it. Targets are found by
 * function, because the screens are written with plain class names rather than tour markers; a step
 * whose target is not on screen (a tool the plan does not include, or one a phone hides) is skipped.
 * Words are plain and say only what each screen really does. The app never says "AI".
 */
export interface TourStep {
  title: string;
  body: string;
  /** Finds the element to highlight. No target (or none found with `center`) shows a centered card. */
  target?: () => HTMLElement | null;
  center?: boolean;
}

export interface TourDef {
  id: string;
  /** Pathnames that open this tour. */
  paths: string[];
  /** The tour starts only once this is on screen (so a PIN screen or an upgrade card shows no tour). */
  anchor: () => HTMLElement | null;
  steps: TourStep[];
}

const q = (sel: string) => () => document.querySelector<HTMLElement>(sel);
const visible = (el: HTMLElement | null) => (el && el.getBoundingClientRect().width > 0 ? el : null);
const first = (...sels: string[]) => () => {
  for (const s of sels) { const el = visible(document.querySelector<HTMLElement>(s)); if (el) return el; }
  return null;
};
const byText = (sel: string, text: string) => () =>
  visible([...document.querySelectorAll<HTMLElement>(sel)].find((e) => (e.innerText || "").trim().toLowerCase().startsWith(text.toLowerCase())) ?? null);

export const TOURS: TourDef[] = [
  {
    id: "overview",
    paths: ["/dashboard"],
    anchor: q(".mx-doors"),
    steps: [
      { title: "Welcome to your desk", body: "This takes about a minute and shows you where things are. You can skip it at any time.", center: true },
      { title: "Your menu", body: "Study, Preach and Walk each open their own set of tools. Click any of them to go in; the first time, it will show you around.", target: first(".mos-rail nav", ".mos-mobile-nav") },
      { title: "On your desk", body: "Whatever you were last working on waits here, with one button to pick it back up.", target: q(".mx-desk") },
      { title: "Three doors", body: "Study the Word, prepare your message, or keep your walk. Each opens its own space with its own tools.", target: q(".mx-doors") },
      { title: "Your work, in one place", body: "Your recent messages and your voice report show up here as you build them.", target: q(".mx-lower") },
    ],
  },
  {
    id: "bible",
    paths: ["/bible", "/bible-reader"],
    anchor: first(".mx-tr", ".mos-reader-study", ".mx-tbtn"),
    steps: [
      { title: "The Bible Reader", body: "Read the Word, look things up, and ask questions about what you read. Reading and looking up never use a credit.", center: true },
      { title: "Your translation", body: "Choose the translation here. The KJV is the one the rest of MinistryOS is built on.", target: q(".mx-tr") },
      { title: "Reader tools", body: "Search the whole Bible, compare translations, see cross-references (Refs), and open your Saved verses and notes.", target: first(".mx-tbtn.mx-deskonly", ".mx-tbtn") },
      { title: "Greek and Hebrew", body: "Turn on Greek to see the original word under each English word, with its Strong's number and a short definition.", target: byText(".mx-tbtn", "Greek") },
      { title: "Tap any verse", body: "Tap a verse to highlight it in five colors, bookmark it, see its cross-references, add a note, or copy it.", center: true },
      { title: "Your study assistant", body: "Ask about the passage in front of you. It reads along with you.", target: q(".mos-reader-study") },
      { title: "Ask here", body: "Type a question, or tap the microphone and say it. Each message uses 10 credits.", target: q(".mx-ask") },
    ],
  },
  {
    id: "study",
    paths: ["/study-engine"],
    anchor: q(".mx-modes"),
    steps: [
      { title: "The Study Engine", body: "Choose a way into the text and name what you are studying. The study is written section by section on the KJV text and Strong's data.", center: true },
      { title: "Choose how to study", body: "Verse looks at one verse. Word follows a single word through Scripture. Guided walks you through questions of your own. Click one to see what it does.", target: q(".mx-modes") },
      { title: "Name what you are studying", body: "Type a reference like John 3:16, a word, or a theme, or tap the microphone and say it.", target: q(".mx-askp textarea") },
      { title: "Aim it (optional)", body: "Add a focus to point the study at a question you have.", target: q(".mx-focus-cta") },
      { title: "Begin the study", body: "Sections appear as they finish. A full study uses 60 credits, and the button shows the cost.", target: q(".mx-askp .mx-btn.mx-lamp") },
      { title: "Not sure where to start?", body: "Tap one of these to try it.", target: q(".mx-chips") },
      { title: "Read any verse in a study", body: "Scripture references in a finished study are tappable. A tap opens the KJV text, and one more takes you into the Reader.", center: true },
    ],
  },
  {
    id: "builder",
    paths: ["/message-builder", "/sermons"],
    anchor: first(".mx-bstarter", ".mx-bform"),
    steps: [
      { title: "The Message Builder", body: "You bring the burden, the scripture and the direction. It lays out a working draft in your voice, and every line is yours to rewrite.", center: true },
      { title: "Choose your style", body: "Pick the style that fits how you preach. You can change it later, or choose a different one for a single message.", target: q(".mx-bstarter") },
      { title: "Your burden", body: "Say what is on your heart, in your own words. The button shows what the draft will cost in credits before you start.", target: q(".mx-bform") },
      { title: "It learns from your sermons", body: "Upload your own messages in the Knowledge Base and the builder reads them, so drafts sound like you. Nothing it writes is final until you say so.", center: true },
    ],
  },
  {
    id: "knowledge",
    paths: ["/knowledge"],
    anchor: q(".mx-etabs"),
    steps: [
      { title: "Your Knowledge Base", body: "This is where your own preaching lives, and it is what the Message Builder reads to learn your voice.", center: true },
      { title: "Library, Upload and Report", body: "Your library holds what you have added. Upload adds a message, and Report shows what has been learned about how you preach.", target: q(".mx-etabs") },
      { title: "What the builder reads", body: "Up to ten messages you choose teach it your voice. Pick them yourself, or let it choose for you.", target: q(".mx-kread") },
      { title: "Find anything", body: "Search by title, content, tags or scripture.", target: q(".mx-nfind") },
      { title: "Add a message", body: "Upload a sermon or outline to begin.", target: byText(".mx-btn", "Upload a message") },
    ],
  },
  {
    id: "notes",
    paths: ["/notes"],
    anchor: q(".mx-nhead"),
    steps: [
      { title: "Notes", body: "Everything you write down and highlight lives here, so you can come back to it.", center: true },
      { title: "Start a note", body: "Write a note any time. Notes you make while reading the Bible show up here too.", target: byText(".mx-nhead .mx-btn", "New note") },
      { title: "From the Reader", body: "Highlight a verse in the Bible Reader and add a note; it is saved here.", target: first(".mx-nempty", ".mx-nhead") },
    ],
  },
  {
    id: "victory",
    paths: ["/victory"],
    anchor: q(".wv-tabs"),
    steps: [
      { title: "Walk in Victory", body: "A private place to learn to rule over yourself. It is locked with its own PIN, separate from your sign-in.", center: true },
      { title: "The goal", body: "Always at the top: why you are here. Tap “Why we do this” to read it in full.", target: first(".wv-goalbar", ".wv-goal") },
      { title: "Your strength", body: "Prayer, the Word and fasting. Tap one when you have done it, and add notes if you want: how it went and what you heard from God.", target: first(".wv-tiles") },
      { title: "Check in", body: "Once a day: each gate held, slipped, or not tested, with notes if you want them. Every gate you hold lays a brick on your wall.", target: first(".wv-btn") },
      { title: "Your four places", body: "Today, My Wall, Michael and Progress. Progress has your weekly recap: strong points, weak points, and what to do next week.", target: q(".wv-tabs") },
    ],
  },
];

export const tourFor = (pathname: string): TourDef | undefined => {
  const p = pathname.replace(/\/+$/, "") || "/";
  return TOURS.find((t) => t.paths.includes(p));
};
