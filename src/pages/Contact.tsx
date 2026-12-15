import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { Final, PageHero, Reveal, Site } from "@/components/site/kit";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const { error: fnError } = await invokeEdgeFunction("send-contact-email", { name, email, message }, TIMEOUT.INTERACTIVE);
      if (fnError) {
        const details = fnError instanceof FunctionsHttpError ? await fnError.context.text() : fnError.message;
        console.error("send-contact-email failed:", details);
        throw new Error("send failed");
      }
      setSubmitted(true);
    } catch {
      setError("Something went wrong sending your message. Please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Site title="Contact — Ministry OS" description="Write to the Ministry OS team with a question, a suggestion or a request for help.">
      <PageHero eye="Contact" title={<>Write <em>to us.</em></>}
        lede="A question before you start, something that is not working, or an idea for what Ministry OS should do next. Tell us." />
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
                  <p className="s-body">Thank you for reaching out. We’ll get back to you soon.</p>
                  <button className="s-btn line sm" onClick={() => { setSubmitted(false); setName(""); setEmail(""); setMessage(""); }}>Send another message</button>
                </div>
              ) : (
                <form className="s-form" onSubmit={handleSubmit}>
                  <div className="s-field"><label htmlFor="contact-name">Name</label><input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" required /></div>
                  <div className="s-field"><label htmlFor="contact-email">Email</label><input id="contact-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></div>
                  <div className="s-field"><label htmlFor="contact-message">Message</label><textarea id="contact-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" required /></div>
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
