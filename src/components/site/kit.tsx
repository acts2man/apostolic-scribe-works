/**
 * The parts the public pages are built from. Everything renders inside <Site>,
 * which carries the .site class that site.css is scoped to.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { InviteBar } from "./ReferralBits";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, BookOpen, Check, Mail, Play, Plus, ScrollText, ShieldCheck, Sparkles, UserRound, X } from "lucide-react";
import flameLogo from "@/assets/flame-logo.webp";
import { PLANS, VICTORY_ADDON, money, type Plan } from "@/data/plans";
import { TESTIMONIALS, type Testimonial } from "@/data/testimonials";
import "@/styles/site.css";

export const SIGN_UP = "/auth?mode=signup";

/* ── motion ── */
export function Reveal({ children, className, delay = 0, y = 26 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(to);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    let raf = 0, seen = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || seen) return;
      seen = true;
      const t0 = performance.now();
      const tick = (t: number) => { const p = Math.min(1, (t - t0) / 1700); setN(Math.round(to * (1 - Math.pow(1 - p, 4)))); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to, reduce]);
  return <span ref={ref}>{n.toLocaleString("en-US")}</span>;
}

/* ── frame ── */
const NAV: [string, string, string][] = [
  ["Home", "/", "What MinistryOS is, and why"],
  ["How it works", "/how-it-works", "Every tool, and what it is for"],
  ["For ministers", "/for-ministers", "From a burden to the pulpit"],
  ["For believers", "/for-believers", "Read, understand, grow"],
  ["Victory", "/victory-assistant", "A private place for the walk"],
  ["Pricing", "/pricing", "Free to start"],
  ["Contact", "/contact", "Write to us"],
];

export function Brand() {
  return <Link to="/" className="s-brand" aria-label="MinistryOS home"><img src={flameLogo} alt="" width={30} height={30} /><span>Ministry<b>OS</b></span></Link>;
}

/** Social accounts for the phone menu's foot. Empty until MinistryOS has real ones: add
 *  [label, url, icon] rows here and they appear. Never put a placeholder URL in this list. */
const SOCIAL: [string, string, typeof Mail][] = [];

/** Three plain bars: the trigger for the phone menu. */
function Burger({ onClick, open, btnRef }: { onClick: () => void; open: boolean; btnRef: Ref<HTMLButtonElement> }) {
  return (
    <button ref={btnRef} className="s-burger" onClick={onClick} aria-expanded={open} aria-controls="s-drawer" aria-haspopup="dialog">
      <span className="s-burger-bars" aria-hidden="true"><i /><i /><i /></span>
      <span className="sr-only">Open menu</span>
    </button>
  );
}

/** The phone menu: a panel that slides in from the right over a dimmed page. */
function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const { pathname } = useLocation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) closeRef.current?.focus(); }, [open]);
  // Keep Tab inside the panel while it is open.
  const trap = (e: ReactKeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const f = panelRef.current.querySelectorAll<HTMLElement>("a[href], button");
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const t = reduce ? { duration: 0 } : { duration: 0.32, ease: [0.22, 1, 0.36, 1] };
  return (
    <AnimatePresence>
      {open && (
        <div className="s-drawer-root">
          <motion.div className="s-scrim" onClick={onClose} aria-hidden="true"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduce ? { duration: 0 } : { duration: 0.28 }} />
          <motion.div id="s-drawer" ref={panelRef} className="s-drawer" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={trap}
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={t}>
            <div className="s-drawer-head">
              <Link to="/" className="s-drawer-logo" onClick={onClose} aria-label="MinistryOS home">
                <img src={flameLogo} alt="" width={44} height={44} />
                <span>Ministry<b>OS</b></span>
              </Link>
              <button ref={closeRef} className="s-drawer-x" onClick={onClose}><X aria-hidden="true" /><span className="sr-only">Close menu</span></button>
            </div>
            <nav className="s-drawer-nav" aria-label="Menu">
              {NAV.map(([name, to]) => {
                const here = to === "/" ? pathname === "/" : pathname.startsWith(to);
                return <Link key={to} to={to} onClick={onClose} aria-current={here ? "page" : undefined}>{name}</Link>;
              })}
            </nav>
            <div className="s-drawer-cta">
              <Link to={SIGN_UP} onClick={onClose} className="s-btn lamp wide">Start free <ArrowRight /></Link>
              <Link to="/auth" onClick={onClose} className="s-drawer-signin">Already have an account? <b>Sign in</b></Link>
            </div>
            <div className="s-drawer-foot">
              <div className="s-drawer-social">
                {SOCIAL.map(([label, url, Icon]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon /></a>)}
                <Link to="/contact" onClick={onClose} aria-label="Contact MinistryOS"><Mail /></Link>
              </div>
              <p>Study deeply. Preach clearly. Walk in victory.</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Nav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const burgerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => { const f = () => setSolid(window.scrollY > 24); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) { if (wasOpen.current) burgerRef.current?.focus(); wasOpen.current = false; return; }
    wasOpen.current = true;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [open]);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only fixed top-3 left-3 z-[100] rounded-lg bg-white px-5 py-3 text-black">Skip to content</a>
      <header className={`s-nav${solid ? " solid" : ""}`}>
        <div className="s-wrap s-nav-in">
          <Brand />
          <nav className="s-nav-links" aria-label="Main">
            {NAV.map(([name, to]) => <NavLink key={to} to={to} end={to === "/"}>{name}</NavLink>)}
          </nav>
          <div className="s-nav-act">
            <Link to="/auth" className="signin">Sign in</Link>
            <Link to={SIGN_UP} className="s-btn lamp sm">Start free <ArrowRight /></Link>
            <Burger onClick={() => setOpen(true)} open={open} btnRef={burgerRef} />
          </div>
        </div>
      </header>
      <Drawer open={open} onClose={close} />
    </>
  );
}

const FOOT: [string, [string, string][]][] = [
  ["The platform", [["How it works", "/how-it-works"], ["How it is built", "/#engineering"], ["Victory Assistant", "/victory-assistant"], ["Pricing", "/pricing"]]],
  ["Who it is for", [["For ministers", "/for-ministers"], ["For believers", "/for-believers"], ["Our purpose", "/#purpose"]]],
  ["Begin", [["Start free", SIGN_UP], ["Sign in", "/auth"], ["Contact", "/contact"]]],
];
function Foot() {
  return (
    <footer className="s-foot">
      <div className="s-wrap">
        <div className="s-foot-grid">
          <div><Brand /><p>A place to read the Word, study it to the root, prepare what you will teach, and walk it out.</p></div>
          {FOOT.map(([title, links]) => <div key={title}><h4>{title}</h4>{links.map(([name, to]) => <Link key={name} to={to}>{name}</Link>)}</div>)}
        </div>
        <div className="s-foot-end"><span>© {new Date().getFullYear()} MinistryOS. All rights reserved. <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link></span><span>Study deeply. Preach clearly. Walk in victory.</span></div>
      </div>
    </footer>
  );
}

export function Site({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const { hash } = useLocation();
  useEffect(() => {
    const before = document.title;
    document.title = title;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    return () => { document.title = before; };          // the app's own pages keep the title they had
  }, [title, description]);
  // A link such as /features#engine should land on that section, after the page has scrolled to the top.
  useEffect(() => {
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }), 60);
    return () => window.clearTimeout(t);
  }, [hash]);
  return <div className="site"><Nav /><InviteBar /><main id="main-content">{children}</main><Foot /></div>;
}

/* ── type and sections ── */
export function Head({ eye, title, lede, center, split, children }: { eye?: string; title: ReactNode; lede?: ReactNode; center?: boolean; split?: boolean; children?: ReactNode }) {
  return (
    <Reveal className={`s-head${center ? " center" : ""}${split ? " split" : ""}`}>
      <div style={{ display: "grid", gap: 22, justifyItems: center ? "center" : undefined }}>{eye && <p className="s-eye">{eye}</p>}<h2 className="s-h2">{title}</h2></div>
      {(lede || children) && <div style={{ display: "grid", gap: 18 }}>{lede && <p className="s-lede">{lede}</p>}{children}</div>}
    </Reveal>
  );
}

export function PageHero({ eye, title, lede, image, mirror, children, aside }: { eye: string; title: ReactNode; lede: ReactNode; image?: string; mirror?: boolean; children?: ReactNode; aside?: ReactNode }) {
  return (
    <section className={`s-phero${image ? " pic" : ""}${aside ? " split" : ""}`}>
      {image && <div className="bg" aria-hidden="true"><img src={image} alt="" style={mirror ? { transform: "scaleX(-1)" } : undefined} /></div>}
      <div className="s-wrap">
        <Reveal className="in"><p className="s-eye">{eye}</p><h1 className="s-h1">{title}</h1><p className="s-lede">{lede}</p>{children && <div className="s-row" style={{ marginTop: 6 }}>{children}</div>}</Reveal>
        {aside && <Reveal delay={0.12} className="aside">{aside}</Reveal>}
      </div>
    </section>
  );
}

/** A video in a page hero (2026-12-15). It loads only when played (preload none, with a poster), so the page
 *  stays fast; captions are offered as a track. Files live in public/video/.
 *  `autoplay` (owner, 2026-12-17: "an autoplay effect like Wistia"): it plays silently (captions off unless the
 *  viewer turns them on; owner, the same day) while it is
 *  on screen, and pauses when scrolled away. A "Click for sound" button starts it again from the beginning with
 *  sound and the usual controls. Not for visitors who ask for reduced motion or data saving: they get the poster. */
export function HeroVideo({ src, poster, captions, title, note, autoplay }: { src: string; poster: string; captions?: string; title: string; note?: ReactNode; autoplay?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [allowed, setAllowed] = useState(false);
  const [sound, setSound] = useState(false);       // false: the silent preview; true: watching with sound
  const preview = autoplay && allowed && !sound;
  useEffect(() => {
    if (!autoplay || reduce) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    setAllowed(true);
  }, [autoplay, reduce]);
  // the silent preview plays only while at least a third of it is on screen
  useEffect(() => {
    const v = ref.current; if (!v || !preview) return;
    v.muted = true;  // React does not always set the attribute; a muted video is the only kind a browser autoplays
    const show = (on: boolean) => { if (on) v.play().catch(() => undefined); else v.pause(); };
    const io = new IntersectionObserver(([e]) => show(e.isIntersecting), { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [preview]);
  // The player bar (owner, 2026-12-17): shown while paused; once playing it hides 5 s after the last move, tap or key,
  // and comes back on any of them. The browser's own bar stays up while the pointer rests on the video, which hid the
  // bottom of the film for its whole length.
  const [bar, setBar] = useState(true);
  const barTimer = useRef<number>();
  const wake = useCallback(() => {
    setBar(true); window.clearTimeout(barTimer.current);
    const v = ref.current; if (v && !v.paused) barTimer.current = window.setTimeout(() => setBar(false), 5000);
  }, []);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    const onPause = () => { window.clearTimeout(barTimer.current); setBar(true); };
    v.addEventListener("play", wake); v.addEventListener("pause", onPause); v.addEventListener("ended", onPause);
    return () => { v.removeEventListener("play", wake); v.removeEventListener("pause", onPause); v.removeEventListener("ended", onPause); window.clearTimeout(barTimer.current); };
  }, [wake]);
  const withSound = () => {
    const v = ref.current; if (!v) return;
    setSound(true); v.muted = false; v.currentTime = 0; v.play().catch(() => undefined);
  };
  return (
    <figure className={`s-hvid${preview ? " is-preview" : ""}`}>
      <div className={`frame${!preview && !bar ? " bar-off" : ""}`} onMouseMove={wake} onTouchStart={wake} onKeyDown={wake}>
        <video ref={ref} controls={!preview && bar} playsInline muted={preview} loop={preview} preload={preview ? "metadata" : "none"} poster={poster} aria-label={title}>
          <source src={src} type="video/mp4" />
          {captions && <track kind="captions" src={captions} srcLang="en" label="English" />}
        </video>
        {preview && (
          <button type="button" className="s-hvid-sound" onClick={withSound} aria-label={`Play ${title} from the beginning with sound`}>
            <span className="ic"><Play /></span>
            <span className="t"><b>Click for sound</b><span>Watch from the beginning</span></span>
          </button>
        )}
      </div>
      {note && <figcaption>{note}</figcaption>}
    </figure>
  );
}

/** `note` replaces the line under the picture; pass `false` for none (a video carries its own caption). */
export function Tool({ num, title, body, points, mock, flip, to, toLabel, id, note }: { num: string; title: ReactNode; body: ReactNode; points?: [string, string][]; mock: ReactNode; flip?: boolean; to?: string; toLabel?: string; id?: string; note?: ReactNode }) {
  return (
    <div className={`s-tool${flip ? " flip" : ""}`} id={id}>
      <Reveal className="txt">
        <span className="num">{num}</span>
        <h3>{title}</h3>
        <div>{body}</div>
        {points && <ul className="pts">{points.map(([b, t]) => <li key={b}><Check /><span><b>{b}</b> {t}</span></li>)}</ul>}
        {to && <div><Link to={to} className="s-link">{toLabel} <ArrowRight /></Link></div>}
      </Reveal>
      <Reveal delay={0.12}>{mock}{note !== false && <p className="mk-note">{note ?? "Illustration of the screen, with example content."}</p>}</Reveal>
    </div>
  );
}

/* ── the numbers ── */
export function Stats() {
  const items: [number, string][] = [
    [31102, "verses of the King James Bible, every word tagged to its Hebrew or Greek original"],
    [14197, "Hebrew and Greek lexicon entries, from Strong’s numbering"],
    [589029, "cross-references linking one passage to another"],
    [66, "books, Genesis to Revelation, in one place"],
  ];
  return <div className="s-stats">{items.map(([n, l]) => <div className="s-stat" key={l}><strong><CountUp to={n} /></strong><span>{l}</span></div>)}</div>;
}

/* ── the long road ── */
const ROAD: [string, string, string][] = [
  ["c. 1455", "The printing press", "Gutenberg prints the Bible with movable type. Scripture begins to leave the lectern and enter the home."],
  ["1611", "The King James Version", "A Bible in the common tongue, made to be read aloud. Four centuries later it is still the text a great many pulpits stand on."],
  ["1737", "Cruden’s Concordance", "One man indexes the words of the English Bible by hand. For the first time a reader can find every place a word appears."],
  ["1890", "Strong’s Concordance", "Every word of the King James Bible is numbered and tied to its Hebrew or Greek original. The languages open to people who never studied them."],
  ["1908", "The chain reference", "The Thompson Chain-Reference Bible puts thousands of linked topics in the margin, so one verse leads to the next."],
  ["1980s", "The Bible on a computer", "Searches that took an evening with a concordance take a second. The shelf of reference books becomes a program."],
  ["2008", "The Bible in your pocket", "Bible apps arrive on the phone. The whole text, and many translations, go wherever you go."],
];
/** A timeline picture: an image URL, or a live piece (the Today panel holds the Exploded Codex). */
export type RoadPicture = string | ReactNode | undefined;
function EraPic({ pic }: { pic: RoadPicture }) {
  if (!pic) return null;
  return typeof pic === "string" ? <img className="s-era-pic" src={pic} alt="" loading="lazy" /> : <div className="s-era-pic live">{pic}</div>;
}
export function Road({ onActive, pictures }: { onActive?: (i: number) => void; pictures?: RoadPicture[] } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  // Tell the picture column which era is in the middle of the screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || !onActive) return;
    const eras = Array.from(el.querySelectorAll<HTMLElement>("[data-era]"));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) onActive(Number((e.target as HTMLElement).dataset.era));
    }, { rootMargin: "-45% 0px -45% 0px" });
    eras.forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, [onActive]);
  return (
    <div className="s-road" ref={ref}>
      <div className="s-road-line" aria-hidden="true"><motion.i style={{ scaleY: reduce ? 1 : scaleY }} /></div>
      {ROAD.map(([yr, t, d], i) => (
        <div data-era={i} key={yr}><Reveal className="s-era" delay={0.03 * i} y={18}><span className="yr">{yr}</span><span className="dot" /><div><h3>{t}</h3><EraPic pic={pictures?.[i]} /><p>{d}</p></div></Reveal></div>
      ))}
      <div data-era={ROAD.length}><Reveal className="s-era now" y={18}><span className="yr">Today</span><span className="dot" /><div>
        <h3>Artificial intelligence, put to work as a study instrument.</h3>
        <EraPic pic={pictures?.[ROAD.length]} />
        <p>A tool that can take your question, work through the passage, its setting and its original language in order, and lay what it finds in front of you. That is the step MinistryOS takes, and it takes it carefully.</p>
      </div></Reveal></div>
    </div>
  );
}

/**
 * The timeline with a picture column that changes as each era reaches the middle of the screen.
 * `pictures[i]` belongs to era i (the last one is "Today"). An era without a picture shows its
 * year and name on a plain panel until one is added.
 */
export const ROAD_ERAS = [...ROAD.map(([yr, t]) => [yr, t] as [string, string]), ["Today", "A study instrument"] as [string, string]];
export function RoadWithPictures({ pictures }: { pictures: RoadPicture[] }) {
  const [active, setActive] = useState(0);
  // a live piece is mounted only once its era has come up, so the 3D chunk loads when it is needed
  const [reached, setReached] = useState(0);
  const onActive = useCallback((i: number) => { setActive(i); setReached((r) => Math.max(r, i)); }, []);
  return (
    <div className="s-road-pics">
      <Road onActive={onActive} pictures={pictures} />
      <div className="s-road-frame">
        {ROAD_ERAS.map(([yr, t], i) => {
          const pic = pictures[i];
          return (
          <div key={yr} className={`pic${i === active ? " on" : ""}${typeof pic === "string" || !pic ? "" : " live"}`} aria-hidden={i === active ? undefined : true}>
            {typeof pic === "string" ? <img src={pic} alt="" loading="lazy" /> : pic ? (reached >= i - 1 ? pic : null) : <span className="ph"><b>{yr}</b><span>{t}</span></span>}
            <span className="cap">{yr} · {t}</span>
          </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── what it does, and never does ── */
export function DoesNever() {
  const does: [string, string][] = [
    ["Starts from the passage.", "Every study begins with the scripture itself and its setting, before any word study and before any application."],
    ["Gathers what would take you hours.", "Every place a word is used, every passage a verse points to, the history behind a chapter, set out in order."],
    ["Organises what you bring.", "A burden, a scripture, a page of notes. It gives your thought a structure you can see, move and change."],
    ["Learns how you work.", "The messages you upload, the corrections you make and the rules you set shape how it helps you next time."],
  ];
  const never: [string, string][] = [
    ["It does not pray.", "The hour on your knees is yours. Nothing here shortens it, and nothing here was built to."],
    ["It does not receive revelation.", "What God shows you comes from God. The tool can help you search out what He showed you. It cannot be the source."],
    ["It does not decide what God is saying.", "It can show you what the text says and where else it says it. The word for your church, your class or your own life is not its to give."],
    ["It does not preach for you.", "Any draft it lays out is working material, in your hands, to rewrite line by line. You carry the message, and you answer for it."],
  ];
  return (
    <div className="s-two">
      <Reveal className="s-col"><h3>What the tool does</h3><ul>{does.map(([b, t]) => <li key={b}><Check /><span><b>{b}</b>{t}</span></li>)}</ul></Reveal>
      <Reveal className="s-col no" delay={0.1}><h3>What it never does</h3><ul>{never.map(([b, t]) => <li key={b}><X /><span><b>{b}</b>{t}</span></li>)}</ul></Reveal>
    </div>
  );
}

/* ── the engineering ── */
export function Pipeline() {
  const stages: [string, ReactNode, string, string][] = [
    ["You", <UserRound key="i" />, "You bring the question", "A verse, a word, a passage, a burden. The direction is always yours."],
    ["The method", <ScrollText key="i" />, "It works in a fixed order", "The Study Engine never answers in one leap. It works in separate passes, each with one job: the passage, its setting, the original language, the connected scriptures."],
    ["The text", <BookOpen key="i" />, "Context governs meaning", "No word is allowed to mean more than its passage lets it. What the scripture says in its place decides what the study may say about it."],
    ["The guardrails", <ShieldCheck key="i" />, "It is checked", "Before anything is shown, the result is scanned against a fixed doctrinal framework. What fails is rewritten and scanned again."],
    ["You", <Sparkles key="i" />, "You judge it", "It arrives as material to examine, with its references showing. You keep what holds and discard what does not."],
  ];

  return (
    <div className="s-pipe">
      {stages.map(([k, icon, t, d], i) => (
        <div className="s-stage" key={t} style={{ ["--i" as string]: i }}><span className="node">{icon}</span><small>{k}</small><h3>{t}</h3><p>{d}</p></div>
      ))}
    </div>
  );
}

export function Rails() {
  const rails: [string, string][] = [
    ["The same word, the same answer", "In the Bible Reader and Verse Reference, the Hebrew or Greek under each word, its lexicon entry and its cross-references are looked up from the library by Strong’s number. They are not composed on the spot, so they do not change from one day to the next."],
    ["Scripture is the primary text", "The King James Version is the text every study and every message is built on and quotes from. Other translations are there to read beside it."],
    ["A doctrinal check on everything", "Every study and every message is scanned against a fixed doctrinal framework before it reaches you. What fails is corrected first."],
    ["A fixed method", "The Study Engine works through the same passes in the same order every time. It is not free to skip the context and jump to a conclusion."],
    ["It learns from your corrections", "When you correct something, the correction is kept and applied to what it builds for you afterwards."],
    ["Your work stays yours", "Your notes, your messages and your Victory space are tied to your account and no one else’s. Victory has a PIN of its own on top of your login."],
  ];

  return <Reveal className="s-rails">{rails.map(([t, d]) => <div className="s-rail" key={t}><ShieldCheck /><h3>{t}</h3><p>{d}</p></div>)}</Reveal>;
}

/* ── stories on film ── */
function youtubeId(url: string) { const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : null; }
function Film({ t, slot }: { t: Testimonial | null; slot: number }) {
  const [playing, setPlaying] = useState(false);
  if (!t) {
    return (
      <div className="s-film">
        <div className="frame" role="img" aria-label="A video story will appear here"><span className="slot">Story {slot}</span><span className="play" aria-hidden="true"><Play /></span><span className="soon">Video coming soon</span></div>
      </div>
    );
  }
  const yt = youtubeId(t.video);
  return (
    <figure className="s-film">
      {playing ? (
        <div className="frame">{yt
          ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title={`${t.name} on MinistryOS`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          : <video src={t.video} poster={t.poster} controls autoPlay playsInline />}</div>
      ) : (
        <button className="frame" onClick={() => setPlaying(true)} aria-label={`Play ${t.name}'s story`}>
          {(t.poster || yt) && <img src={t.poster || `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" loading="lazy" />}
          <span className="play"><Play /></span>
        </button>
      )}
      <figcaption>{t.quote && <q>{t.quote}</q>}<strong style={{ marginTop: t.quote ? 14 : 0 }}>{t.name}</strong><span className="role">{t.role}</span></figcaption>
    </figure>
  );
}
export const HAS_FILMS = TESTIMONIALS.some(Boolean);
export function Films() {
  return <div className="s-films">{TESTIMONIALS.slice(0, 3).map((t, i) => <Reveal key={i} delay={0.08 * i}><Film t={t} slot={i + 1} /></Reveal>)}</div>;
}

/* ── plans ── */
/**
 * The three plans. Each paid card carries its own Walk in Victory switch (owner,
 * 2026-12-16): on by default, the price and credits include the $5 add-on, and
 * turning it off takes them out. `action` gets the card's switch, so the choice
 * goes on into checkout.
 */
export function PlanCards({ action, current }: { action: (p: Plan, victory: boolean) => ReactNode; current?: string | null; victory?: boolean }) {
  const [withVictory, setWithVictory] = useState<Record<string, boolean>>({ believer: true, minister: true });
  return (
    <div className="s-plans">
      {PLANS.map((p, i) => {
        const paid = p.price > 0;
        const victory = paid && withVictory[p.id] !== false;
        const price = victory ? p.price + VICTORY_ADDON.price : p.price;
        const credits = victory ? p.credits + VICTORY_ADDON.credits : p.credits;
        return (
          <Reveal key={p.id} delay={0.08 * i} className={`s-plan${p.highlight ? " best" : ""}`}>
            {p.highlight && <span className="tag">Most chosen</span>}
            {current === p.id && <span className="tag you">Your plan</span>}
            <h3>{p.name}</h3>
            <div className="price"><strong>{money(price)}</strong><span>{paid ? "/month" : "forever"}</span></div>
            <p className="for">{p.description}{paid && <><br /><small>{credits} credits a month</small></>}</p>
            {paid && (
              <label className="s-vswitch">
                <input type="checkbox" role="switch" checked={victory} aria-checked={victory}
                  onChange={(e) => setWithVictory((m) => ({ ...m, [p.id]: e.target.checked }))} />
                <span className="track" aria-hidden="true"><i /></span>
                <span className="txt"><b>Walk in Victory</b><small>{victory ? `Included · +$${VICTORY_ADDON.price}/month, +${VICTORY_ADDON.credits} credits` : `Add for $${VICTORY_ADDON.price}/month`}</small></span>
              </label>
            )}
            <ul>{p.features.map((f) => <li key={f}><Check /><span>{f}</span></li>)}</ul>
            {action(p, victory)}
          </Reveal>
        );
      })}
    </div>
  );
}

/* ── questions ── */
export function Faq({ items }: { items: [string, ReactNode][] }) {
  return <div className="s-faq">{items.map(([q, a]) => <details key={q}><summary>{q}<i><Plus /></i></summary><div className="a">{a}</div></details>)}</div>;
}

/* ── closing ── */
export function Final({ eye = "Begin where you are", title, lede, cta = "Start free", note = "Free to begin. No card required.", image }: { eye?: string; title: ReactNode; lede: ReactNode; cta?: string; note?: string; image?: string }) {
  return (
    <section className={`s-final${image ? " pic" : ""}`}>{image && <div className="bg" aria-hidden="true"><img src={image} alt="" loading="lazy" /></div>}<div className="s-wrap"><Reveal className="in">
      <p className="s-eye bare">{eye}</p><h2 className="s-h2" style={{ fontSize: "clamp(42px, 6.4vw, 92px)", maxWidth: "14ch" }}>{title}</h2><p className="s-lede">{lede}</p>
      <div className="s-row" style={{ justifyContent: "center" }}><Link to={SIGN_UP} className="s-btn lamp">{cta} <ArrowRight /></Link><Link to="/how-it-works" className="s-btn ghost">See every tool</Link></div>
      <p className="s-hero-note">{note}</p>
    </Reveal></div></section>
  );
}
