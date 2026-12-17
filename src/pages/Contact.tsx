import { useRef, useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { Final, PageHero, Reveal, Site } from "@/components/site/kit";

type ContactResult = {
  ok?: boolean;
  saved?: boolean;
  notified?: boolean;
  confirmation?: "sent" | "failed" | "skipped";
  reference?: string | null;
};

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, hidden from people
  const [submitted, setSubmitted] = useState<ContactResult | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One id per message: a retry after a failure reuses it, so the server never saves or
  // emails the same message twice. Editing the message starts a new one.
  const requestId = useRef<string>(crypto.randomUUID());
  const fresh = () => { requestId.current = crypto.randomUUID(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const { data, error: fnError } = await invokeEdgeFunction(
        "send-contact-email",
        { name, email, message, website, source: "contact", request_id: requestId.current },
        TIMEOUT.INTERACTIVE,
      );
      if (!fnError && (data as ContactResult | null)?.ok) {
        setSubmitted(data as ContactResult);
        return;
      }
      // The server writes its refusals for people: a field to fix, too many messages,
      // or "saved, but the team was not notified yet" (a retry will not duplicate it).
      if (fnError) console.error("send-contact-email failed:", fnError);
      setError(fnError?.message || "Something went wrong sending your message. Please try again in a moment.");
    } catch {
      setError("Something went wrong sending your message. Please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Site title="Contact — MinistryOS" description="Write to the MinistryOS team with a question, a suggestion or a request for help.">
      <PageHero eye="Contact" title={<>Write <em>to us.</em></>}
        lede="A question before you start, something that is not working, or an idea for what MinistryOS should do next. Tell us." />
      <section className="s-band">
        <div className="s-wrap">
          <div className="s-contact">
            <Reveal>
              <h2 className="s-h2" style={{ fontSize: "clamp(30px, 3.4vw, 44px)" }}>How to reach us</h2>
              <p className="s-body" style={{ margin: "18px 0 26px" }}>Use the form, or write to the address below from your own mail. Either way it reaches the same place.</p>
              <div className="s-addr"><small>Email</small><strong>support@reputationguardians.net</strong></div>
              <div className="s-addr"><small>Who we serve</small><strong>Ministers and believers, wherever they are</strong></div>
              <div className="s-addr" style={{ borderBottom: "1px solid var(--line)" }}><small>Already a member?</small><span className="s-body">For anything about your plan or billing, open Settings in the app and choose Billing.</span></div>
            </Reveal>
            <Reveal delay={0.1} className="s-panel">
              {submitted ? (
                <div style={{ display: "grid", gap: 16, justifyItems: "start", padding: "18px 0" }} role="status">
                  <span style={{ width: 52, height: 52, borderRadius: "50%", display: "grid", placeItems: "center", background: "var(--ink-1)", color: "var(--lamp-2)" }}><Check /></span>
                  <h2 className="s-h2" style={{ fontSize: 36 }}>Message sent.</h2>
                  <p className="s-body">Thank you for reaching out. Your message has reached the MinistryOS team, and we will write back to the address you gave.</p>
                  {submitted.confirmation === "sent" && <p className="s-body">A confirmation is on its way to {email}. If it does not arrive, check your spam folder.</p>}
                  {submitted.confirmation === "failed" && <p className="s-body">We could not send you a confirmation email, but your message itself was received.</p>}
                  <button className="s-btn line sm" onClick={() => { setSubmitted(null); fresh(); setName(""); setEmail(""); setMessage(""); }}>Send another message</button>
                </div>
              ) : (
                <form className="s-form" onSubmit={handleSubmit}>
                  <div className="s-field"><label htmlFor="contact-name">Name</label><input id="contact-name" value={name} maxLength={120} onChange={(e) => { setName(e.target.value); fresh(); }} placeholder="Your name" autoComplete="name" required /></div>
                  <div className="s-field"><label htmlFor="contact-email">Email</label><input id="contact-email" type="email" value={email} maxLength={254} onChange={(e) => { setEmail(e.target.value); fresh(); }} placeholder="you@example.com" autoComplete="email" required /></div>
                  <div className="s-field"><label htmlFor="contact-message">Message</label><textarea id="contact-message" value={message} maxLength={5000} onChange={(e) => { setMessage(e.target.value); fresh(); }} placeholder="How can we help?" required /></div>
                  <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
                    <label htmlFor="contact-website">Website</label>
                    <input id="contact-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </div>
                  {error && <p role="alert" style={{ color: "#a4372f", fontSize: 14.5, fontWeight: 600 }}>{error}</p>}
                  <button type="submit" className="s-btn dark" disabled={sending}>{sending ? <Loader2 className="animate-spin" /> : null}{sending ? "Sending" : "Send message"}{!sending && <ArrowRight />}</button>
                </form>
              )}
            </Reveal>
          </div>
        </div>
      </section>
      <Final title={<>Ready when <em>you are.</em></>} lede="You do not need to write first. Open a Bible and start reading." />
    </Site>
  );
}
