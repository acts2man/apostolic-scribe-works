import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, MapPin, Send, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import imgChurch from "@/assets/img-church-interior.jpg";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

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
    <div className="mos-subpage min-h-screen bg-charcoal-black">
      <SiteNav />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0">
          <img src={imgChurch} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-charcoal-black/80" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <h1 className="text-4xl md:text-5xl font-bold text-warm-white mb-4">
              Get in <span className="text-accent">Touch</span>
            </h1>
            <p className="text-lg text-warm-white/50 max-w-2xl mx-auto">
              Have a question, suggestion, or need support? We'd love to hear from you.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contact Form + Info */}
      <section className="py-24 bg-warm-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* Info */}
            <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="space-y-8">
              <h2 className="text-3xl font-bold text-charcoal-black">
                We're Here to <span className="text-accent">Help</span>
              </h2>
              <p className="text-charcoal-black/70 leading-relaxed">
                Whether you have questions about the platform, need technical support, or want to share feedback — reach out and we'll get back to you as soon as possible.
              </p>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-bold text-charcoal-black">Email</h3>
                    <p className="text-charcoal-black/60 text-sm">support@ministryos.app</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-bold text-charcoal-black">Location</h3>
                    <p className="text-charcoal-black/60 text-sm">Serving ministers and believers worldwide</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Form */}
            <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
              {submitted ? (
                <div className="bg-accent/10 border border-accent/30 rounded-lg p-10 text-center space-y-4">
                  <div className="w-16 h-16 bg-accent/20 rounded-full mx-auto flex items-center justify-center">
                    <Send className="w-7 h-7 text-accent" />
                  </div>
                  <h3 className="text-2xl font-bold text-charcoal-black">Message Sent</h3>
                  <p className="text-charcoal-black/60">Thank you for reaching out. We'll get back to you soon.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-charcoal-black mb-2">Name</label>
                    <input type="text" required value={name} onChange={e => setName(e.target.value)}
                      className="w-full px-4 py-3 border border-charcoal-black/20 rounded-lg bg-white text-charcoal-black focus:outline-none focus:border-accent transition-colors" placeholder="Your name" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-black mb-2">Email</label>
                    <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                      className="w-full px-4 py-3 border border-charcoal-black/20 rounded-lg bg-white text-charcoal-black focus:outline-none focus:border-accent transition-colors" placeholder="you@email.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-black mb-2">Message</label>
                    <textarea required rows={5} value={message} onChange={e => setMessage(e.target.value)}
                      className="w-full px-4 py-3 border border-charcoal-black/20 rounded-lg bg-white text-charcoal-black focus:outline-none focus:border-accent transition-colors resize-none" placeholder="How can we help?" />
                  </div>
                  {error && (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>
                  )}
                  <button type="submit" disabled={sending}
                    className="w-full py-3 luxury-gradient text-charcoal-black font-bold text-sm tracking-widest transition-all duration-300 hover:shadow-[0_0_30px_rgba(199,167,74,0.5)] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                    {sending ? (
                      <>SENDING <Loader2 className="w-4 h-4 animate-spin" /></>
                    ) : (
                      <>SEND MESSAGE <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
