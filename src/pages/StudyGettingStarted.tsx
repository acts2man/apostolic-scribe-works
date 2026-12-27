import { GuidePage, type GuideStep } from "@/components/resources/GuidePage";
import { useAccess } from "@/hooks/useAccess";

// Study → Getting started (owner, 2026-12-16): the Bible Reader and Study Engine tutorial videos, with the
// habits that get the most out of them. The videos are the public ones (public/video/), except that the Study
// Engine's is the in-app cut (study-deep-app), whose one line that said "AI" is reworded — in-app wording
// never says it. Everything said here was checked against the screens it describes; keep it that way.
const STEPS: GuideStep[] = [
  {
    key: "reader",
    title: "The Bible Reader",
    video: { src: "/video/bible-deep.mp4", poster: "/video/bible-deep-poster.jpg", captions: "/video/bible-deep.vtt", title: "The Bible Reader", note: "The Bible Reader · 3 minutes" },
    html: `<p>Start here. The Reader is the King James text first, with your study tools built in around it. Every one of them is looked up, not guessed, so the same verse gives you the same answer every time.</p>
<ul>
<li><strong>Tap a verse</strong> to highlight it, bookmark it, write a note, copy it, or see every passage that speaks to it.</li>
<li><strong>Turn on Greek</strong> and the original word sits under every English word. Tap one for its meaning, then see every verse where it appears.</li>
<li><strong>Search, Compare, Map, Saved and History</strong> sit along the top of the page.</li>
<li><strong>Text</strong> sets the size of the type, the typeface, and a light, sepia or dark page.</li>
</ul>`,
  },
  {
    key: "assistant",
    title: "Talk it through with the study assistant",
    html: `<p>The study assistant sits beside the chapter you are reading, and beside every study in the Study Engine. It is made for conversation, so use it that way.</p>
<ul>
<li><strong>Ask plainly.</strong> “Who was Nicodemus?” is a good question. So is the one you would never ask out loud in class.</li>
<li><strong>Then ask a follow-up.</strong> It keeps the conversation, so each answer builds on the last.</li>
<li><strong>Check it in the text.</strong> It answers from the passage; open the verses it gives you and read them for yourself.</li>
<li><strong>Clear</strong> starts a fresh conversation when you move on to something new.</li>
</ul>
<p>The study assistant and the Study Engine come with the Believer plan.</p>`,
  },
  {
    key: "engine",
    title: "The Study Engine",
    video: { src: "/video/study-deep-app.mp4", poster: "/video/study-deep-poster.jpg", captions: "/video/study-deep-app.vtt", title: "The Study Engine", note: "The Study Engine · 4 minutes" },
    html: `<p>When you want the whole picture, open the Study Engine. Choose one of ten ways in and name what you are studying: a verse, a word, a passage, its context, a chain, a theme, a person, Follow a word, Type &amp; shadow, or Guided Study.</p>
<ul>
<li><strong>Add a focus</strong> to aim the study at the question you actually have.</li>
<li><strong>Read as it is written.</strong> Each section appears the moment it is ready: commentary, Greek and Hebrew, cross-references, doctrine and topical chains.</li>
<li><strong>Tap any reference</strong> to read the verse, or open it in the Reader.</li>
<li><strong>Mark what speaks to you</strong> as revelation, doctrine, application or conviction, then add it to your notes and save the study.</li>
<li><strong>Guided Study</strong> walks you through a passage with questions, and answers what you actually saw.</li>
</ul>`,
  },
  {
    key: "builder",
    title: "Create your own Bible study",
    html: `<p>When you are the one teaching, open the <strong>Study Builder</strong>. It takes your subject and gives you a class you can stand up and teach: one lesson, or a series of up to eight weeks.</p>
<ul>
<li><strong>Say where it starts.</strong> A topic, a person in the Bible, a verse or passage, or a whole book. Or choose My own direction and hand it your notes.</li>
<li><strong>Read the outline first.</strong> Rename a week, move it, take it out or add one. No lesson is written until you say so.</li>
<li><strong>Two papers from one lesson.</strong> Your teacher’s guide has the timing and every answer. The student handout has the blanks. Change a line once and both change.</li>
<li><strong>Tap a word to make it a blank</strong>, or turn the blanks off for the whole study.</li>
<li><strong>Print it or save a PDF</strong>, one week or the whole series, with your church’s name at the top.</li>
</ul>
<p>Read every lesson through before you teach it. You know your class, and you know what they need to hear.</p>`,
  },
  {
    key: "keep",
    title: "Keep what you find",
    html: `<p>Nothing you find has to be lost by Thursday. Your highlights and bookmarks are under <strong>Saved</strong> in the Reader. Your saved studies stay in the Study Engine’s library. And every note you write, from the Reader, the Study Engine and Verse Reference, is gathered in <strong>Notes &amp; Workspace</strong>.</p>`,
  },
];

export default function StudyGettingStarted() {
  // The Study Builder is spoken of only to members whose plan opens it.
  const { study } = useAccess();
  return (
    <GuidePage
      eyebrow="Study"
      title={<>Read it. Then go <em>under it.</em></>}
      lede="Two short videos, and the habits that get the most out of the Bible Reader, the study assistant and the Study Engine. Come back whenever you want them."
      stats={[["2", "Videos"], ["10", "Ways into a study"], ["31,102", "Verses tied to the original"]]}
      steps={study ? STEPS : STEPS.filter((s) => s.key !== "builder")}
      endLine="Open your Bible, and go deeper."
      endLabel="Open the Bible Reader"
      endTo="/bible"
    />
  );
}
