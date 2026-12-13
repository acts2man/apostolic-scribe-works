import { Brand } from "./kit";

/** The dark panel beside the sign-in, sign-up and password forms. */
export default function AuthStory({ className = "" }: { className?: string }) {
  return (
    <aside className={`site s-auth-story ${className}`}>
      <Brand />
      <div>
        <p className="s-eye">Study · Preach · Walk</p>
        <h2>The Word,<br /><em>within reach.</em></h2>
        <p className="s-lede">Read the scripture, open the Greek and the Hebrew, prepare what you will teach, and walk it out. One account, one place.</p>
      </div>
      <div className="s-auth-facts">
        <div><strong>31,102</strong><span>verses tagged to the original languages</span></div>
        <div><strong>14,197</strong><span>Hebrew and Greek lexicon entries</span></div>
        <div><strong>589,029</strong><span>cross-references</span></div>
      </div>
    </aside>
  );
}
