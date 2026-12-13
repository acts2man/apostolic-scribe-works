/**
 * Illustrated screens for the public pages. They are drawings of the product
 * with example content, and each one is captioned as an illustration. The
 * scripture is the King James text; the Greek entries follow Strong's.
 */
import type { CSSProperties } from "react";
import { ArrowUp, Check, Lock } from "lucide-react";

const Bar = ({ title, right }: { title: string; right?: string }) => (
  <div className="mk-bar"><i /><i /><i /><span>{title}</span>{right && <em>{right}</em>}</div>
);

export function ReaderMock() {
  return (
    <div className="mk" aria-label="Illustration of the Bible Reader">
      <Bar title="Bible Reader" right="John 15 · KJV" />
      <div className="mk-in">
        <p className="mk-ref">John 15 : 4–5</p>
        <p className="mk-v"><sup>4</sup><span className="w">Abide</span> in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me. <sup>5</sup>I am the vine, ye are the branches: He that <span className="w hot">abideth</span> in me, and I in him, the same bringeth forth <mark>much fruit</mark>: for without me ye can do nothing.</p>
        <div className="mk-lex">
          <div className="top"><span className="gk">μένω</span><span className="tr">menō</span><span className="sn">G3306</span></div>
          <p><b>To stay</b> — in a given place, state, relation or expectancy. Rendered <i>abide, continue, dwell, endure, remain, tarry.</i></p>
        </div>
        <div className="mk-chips">{["Cross-References", "Greek · Hebrew", "Commentary", "Context", "Smart Insights"].map((c, i) => <span key={c} className={`mk-chip${i === 1 ? " on" : ""}`}>{c}</span>)}</div>
        <div className="mk-ask"><span>Ask about this verse…</span><b><ArrowUp /></b></div>
      </div>
    </div>
  );
}

export function LexiconMock() {
  const rows: [string, string, string, string][] = [
    ["χάρις", "charis", "G5485", "grace"], ["σῴζω", "sōzō", "G4982", "saved"], ["πίστις", "pistis", "G4102", "faith"], ["δῶρον", "dōron", "G1435", "gift"],
  ];
  return (
    <div className="mk" aria-label="Illustration of a verse opened word by word">
      <Bar title="Verse Reference" right="Ephesians 2 : 8" />
      <div className="mk-in">
        <p className="mk-v">For by <span className="w hot">grace</span> are ye <span className="w">saved</span> through <span className="w">faith</span>; and that not of yourselves: it is the <span className="w">gift</span> of God.</p>
        <div className="mk-grid" style={{ marginTop: 18 }}>
          {rows.map(([gk, tr, sn, en], i) => (
            <div key={sn} className={`mk-cell${i === 0 ? " on" : ""}`}>
              <small>{en} · {sn}</small>
              <strong style={{ fontFamily: "var(--read)", fontSize: 22, fontWeight: 500 }}>{gk}</strong>
              <span style={{ fontFamily: "var(--read)", fontStyle: "italic", color: "var(--text-3)" }}>{tr}</span>
            </div>
          ))}
        </div>
        <div className="mk-chips">{["Greek / Hebrew", "Cross References", "Topical Chains", "Word Chain", "Translations"].map((c, i) => <span key={c} className={`mk-chip${i === 0 ? " on" : ""}`}>{c}</span>)}</div>
      </div>
    </div>
  );
}

export function EngineMock() {
  const steps: [string, "done" | "live" | "", string][] = [
    ["Reading the passage in its setting", "done", "Ephesians 2 : 1–10"],
    ["Opening the original language", "done", "charis · G5485"],
    ["Letting the context govern the meaning", "done", ""],
    ["Following the connected scriptures", "live", ""],
    ["Checking the study before it is shown", "", ""],
  ];
  return (
    <div className="mk dark" aria-label="Illustration of the Study Engine at work">
      <Bar title="Study Engine" right="Word study" />
      <div className="mk-in">
        <p className="mk-ref">You asked</p>
        <p className="mk-v" style={{ fontSize: "clamp(22px, 2.4vw, 30px)", lineHeight: 1.25 }}>“grace” in Ephesians 2:8</p>
        <div className="mk-chips">{["Verse", "Word", "Passage", "Context", "Chain", "Theme", "Character"].map((c) => <span key={c} className={`mk-chip${c === "Word" ? " on" : ""}`}>{c}</span>)}</div>
        <div className="mk-chips" style={{ marginTop: 8 }}>{["Simple", "Deep", "Teaching", "Preaching", "Devotional"].map((c) => <span key={c} className={`mk-chip${c === "Deep" ? " on" : ""}`}>{c}</span>)}</div>
        <div className="mk-steps" style={{ marginTop: 18 }}>
          {steps.map(([t, st, r]) => <div key={t} className={`mk-step ${st}`}><i>{st === "done" && <Check />}</i><span>{t}</span><span>{r}</span></div>)}
        </div>
      </div>
    </div>
  );
}

export function BuilderMock() {
  const moves: [string, string][] = [
    ["Opening", "Draw them in"], ["Context", "Set the ground"], ["Tension", "The question that needs answering"], ["Revelation", "The heart: what God is showing"],
    ["Application", "What it means for them"], ["Prophetic Build", "The rising call to respond"], ["Altar Call", "The invitation to act on it"],
  ];
  return (
    <div className="mk" aria-label="Illustration of the Message Builder">
      <Bar title="Message Builder" right="John 15 : 1–8" />
      <div className="mk-in">
        <p className="mk-ref">The burden you brought</p>
        <p className="mk-v" style={{ fontStyle: "italic" }}>“People are working for God without staying connected to Him.”</p>
        <div className="mk-moves" style={{ marginTop: 18 }}>
          {moves.map(([t, d], i) => <div key={t} className={`mk-move${i === 3 ? " on" : ""}`}><b>{i + 1}</b><div><strong>{t}</strong><span>{d}</span></div></div>)}
        </div>
      </div>
    </div>
  );
}

export function PulpitMock() {
  return (
    <div className="mk dark" aria-label="Illustration of Pulpit Mode">
      <Bar title="Pulpit Mode" right="Section 4 of 7" />
      <div className="mk-pulpit">
        <span className="st"><i />Following your voice</span>
        <p>The branch does not strain to bear fruit.</p>
        <p className="now">It <b>stays</b>. And because it stays, the life of the vine does in it what it could never do for itself.</p>
        <p>So the question tonight is not how hard you are working.</p>
      </div>
    </div>
  );
}

export function VoiceMock() {
  const traits: [string, string][] = [["How you open a message", "88%"], ["How you build one thought", "76%"], ["How you move from text to truth", "82%"], ["How you bring it to a decision", "64%"]];
  return (
    <div className="mk dark" aria-label="Illustration of the Knowledge Base voice report">
      <Bar title="Knowledge Base" right="Learning from 10 messages" />
      <div className="mk-in">
        <div className="mk-wave" aria-hidden="true">
          {Array.from({ length: 56 }, (_, i) => <i key={i} style={{ "--h": `${10 + Math.abs(Math.sin(i * 0.71) * Math.sin(i * 0.13)) * 62}px`, "--o": 0.35 + Math.sin(i * 0.13) ** 2 * 0.65, "--n": i } as CSSProperties} />)}
        </div>
        <p className="mk-ref">What it has learned about how you preach</p>
        <div className="mk-traits">{traits.map(([t, w]) => <div className="mk-trait" key={t}><span>{t}</span><i style={{ "--w": w } as CSSProperties} /></div>)}</div>
        <div className="mk-chips"><span className="mk-chip on">Standing rule</span><span className="mk-chip">“Quote the King James. Always.”</span></div>
      </div>
    </div>
  );
}

export function VictoryMock() {
  return (
    <div className="mk dark" aria-label="Illustration of the Victory Assistant">
      <Bar title="Walk in Victory" right="Private" />
      <div className="mk-in">
        <p className="mk-ref" style={{ display: "flex", alignItems: "center", gap: 8 }}><Lock size={13} /> Behind a PIN of its own</p>
        <div className="mk-talk">
          <p className="me">I held my tongue at work today. Barely.</p>
          <p className="he"><small>Michael</small>That counts. “He that hath knowledge spareth his words.” What was different about today from Tuesday?</p>
          <p className="me">I prayed before I went in.</p>
        </div>
        <div className="mk-areas">{["Ruling Your Spirit", "Prayer", "The Word", "Ministry", "Submission"].map((a, i) => <span key={a} className={i === 0 ? "on" : ""}>{a}</span>)}</div>
      </div>
    </div>
  );
}
