import LoadFailed from "@/components/LoadFailed";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, LifeBuoy, Loader2, Paperclip, Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  ACCEPTED, CATEGORY_LABEL, MAX_FILE_BYTES, MAX_FILES, STATUS_LABEL, attachmentUrl, markTicketSeen,
  useCreateTicket, useMySeen, useMyTickets, useReply, useTicket, when,
  type TicketAttachment, type TicketCategory,
} from "@/hooks/useSupport";
import "@/styles/app/settings.css";
import "@/styles/app/help.css";

/**
 * Help (/help, /help/:ticketId): every member's own help desk. Ask a question or report a
 * problem, follow the conversation, reply, and see when it is resolved. The page, browser and
 * screen are recorded with the request automatically (lib/supportContext). Members see only
 * their own requests and only the public conversation; internal notes never reach them (RLS).
 */
export default function HelpPage() {
  const { ticketId } = useParams();
  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-set mos-pages-acct mos-help">
        {ticketId ? <TicketView id={ticketId} /> : <HelpHome />}
      </div>
    </div>
  );
}

function FilePicker({ files, setFiles }: { files: File[]; setFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const pick = (list: FileList | null) => {
    const next = [...files];
    for (const f of Array.from(list ?? [])) {
      if (!ACCEPTED.includes(f.type)) { toast.error(`${f.name}: pictures or PDF only.`); continue; }
      if (f.size > MAX_FILE_BYTES) { toast.error(`${f.name} is over 10 MB.`); continue; }
      if (next.length >= MAX_FILES) { toast.error(`Up to ${MAX_FILES} files.`); break; }
      next.push(f);
    }
    setFiles(next);
    if (ref.current) ref.current.value = "";
  };
  return (
    <div className="mos-help-files">
      <input ref={ref} type="file" accept={ACCEPTED.join(",")} multiple hidden onChange={(e) => pick(e.target.files)} />
      {files.map((f, i) => (
        <span key={i} className="mx-kc"><Paperclip />{f.name.slice(0, 28)}
          <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X /></button>
        </span>
      ))}
      {files.length < MAX_FILES && (
        <button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => ref.current?.click()}><ImagePlus />Add a screenshot</button>
      )}
    </div>
  );
}

function NewRequest({ onDone, onCancel }: { onDone: (id: string) => void; onCancel: () => void }) {
  const [category, setCategory] = useState<TicketCategory>("problem");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const create = useCreateTicket();
  const ok = subject.trim().length >= 3 && description.trim().length >= 1;

  const submit = async () => {
    if (!ok || create.isPending) return;
    try {
      const t = await create.mutateAsync({ category, subject, description, files });
      toast.success(`Thank you. Your request is ${t.ticket_number}; replies will appear here and in your email.`);
      onDone(t.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That could not be sent. Please try again.");
    }
  };

  return (
    <div className="mx-stcard">
      <h3><LifeBuoy />Tell us what you need</h3>
      <p className="mx-hint">We record which page you were on and what device you are using, so you don't have to describe it.</p>
      <div className="mx-kf mos-help-form">
        <div>
          <span className="mx-lb">What is it about?</span>
          <div className="mos-help-cats" role="group" aria-label="What is it about?">
            {(Object.keys(CATEGORY_LABEL) as TicketCategory[]).map((c) => (
              <button key={c} type="button" className="mx-chip mx-sm" aria-pressed={category === c} onClick={() => setCategory(c)}>{CATEGORY_LABEL[c]}</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="help-subject">In a few words</label>
          <input id="help-subject" className="mx-field" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)}
            placeholder={category === "problem" ? "The study stops halfway" : category === "question" ? "How do I save a study?" : "A short summary"} />
        </div>
        <div>
          <label htmlFor="help-desc">{category === "problem" ? "What happened, and what did you expect?" : "Tell us more"}</label>
          <textarea id="help-desc" className="mx-field" maxLength={8000} rows={6} value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder={category === "problem" ? "What you were doing, what you saw (any message on screen), and what you expected instead." : ""} />
        </div>
        <FilePicker files={files} setFiles={setFiles} />
      </div>
      <div className="mx-row">
        <button type="button" className="mx-btn mx-lamp" onClick={submit} disabled={!ok || create.isPending}>
          {create.isPending ? <Loader2 className="mos-pages-spin" /> : <Send />}Send to support
        </button>
        <button type="button" className="mx-btn mx-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function StatusChip({ status }: { status: keyof typeof STATUS_LABEL }) {
  return <span className={`mx-kc mos-help-st mos-help-st-${status}`}>{STATUS_LABEL[status]}</span>;
}

function HelpHome() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: tickets, isLoading, error, refetch } = useMyTickets();
  const { data: seen } = useMySeen();
  const composing = params.get("new") === "1" || (!isLoading && !error && (tickets?.length ?? 0) === 0 && params.get("new") !== "0");

  const unread = (t: { id: string; last_staff_message_at: string | null }) =>
    !!t.last_staff_message_at && (!seen?.[t.id] || new Date(t.last_staff_message_at) > new Date(seen[t.id]));

  return (
    <>
      <p className="mx-eyebrow">Support</p>
      <h1 className="mx-v">Help</h1>
      <p className="mx-lede">Ask a question or tell us what isn't working. A real answer comes back here, and to your email.</p>

      {composing ? (
        <NewRequest onDone={(id) => navigate(`/help/${id}`)} onCancel={() => setParams({ new: "0" })} />
      ) : (
        <div className="mx-row"><button type="button" className="mx-btn mx-lamp" onClick={() => setParams({ new: "1" })}><Plus />Ask for help</button></div>
      )}

      <div className="mx-stcard">
        <h3>Your requests</h3>
        {isLoading ? (
          <p className="mx-hint"><Loader2 className="mos-pages-spin" /> Loading…</p>
        ) : error && !tickets ? (
          <LoadFailed what="your requests" error={error} variant="inline" onRetry={() => void refetch()} />
        ) : !tickets?.length ? (
          <p className="mx-hint">Nothing yet. Anything you send will be listed here with every reply.</p>
        ) : (
          <ul className="mos-help-list">
            {tickets.map((t) => (
              <li key={t.id}>
                <Link to={`/help/${t.id}`}>
                  <span className="mos-help-li-top">
                    {unread(t) && <i className="mos-help-dot" aria-label="New reply" />}
                    <strong>{t.subject}</strong>
                  </span>
                  <span className="mos-help-li-meta">{t.ticket_number} · {CATEGORY_LABEL[t.category]} · {when(t.last_staff_message_at ?? t.created_at)}</span>
                  <StatusChip status={t.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Attachment({ a }: { a: TicketAttachment }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { attachmentUrl(a.path).then(setUrl); }, [a.path]);
  const isImage = (a.content_type ?? "").startsWith("image/");
  if (!url) return <span className="mx-kc"><Paperclip />{a.file_name}</span>;
  return isImage
    ? <a className="mos-help-shot" href={url} target="_blank" rel="noreferrer"><img src={url} alt={a.file_name} loading="lazy" /></a>
    : <a className="mx-kc" href={url} target="_blank" rel="noreferrer"><Paperclip />{a.file_name}</a>;
}

function TicketView({ id }: { id: string }) {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useTicket(id);
  const reply = useReply(id);
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!data?.ticket) return;
    markTicketSeen(id).then(() => {
      qc.invalidateQueries({ queryKey: ["my-support-unread"] });
      qc.invalidateQueries({ queryKey: ["my-ticket-seen"] });
    });
  }, [id, data?.ticket?.last_staff_message_at, data?.ticket, qc]);

  const byMessage = useMemo(() => {
    const m = new Map<string, TicketAttachment[]>();
    for (const a of data?.attachments ?? []) {
      const k = a.message_id ?? "opening";
      m.set(k, [...(m.get(k) ?? []), a]);
    }
    return m;
  }, [data?.attachments]);

  if (isLoading) return <p className="mx-hint"><Loader2 className="mos-pages-spin" /> Loading…</p>;
  const t = data?.ticket;
  if (error && !t) return <LoadFailed what="this request" error={error} onRetry={() => void refetch()} />;
  if (!t) return (
    <>
      <Link to="/help" className="mx-btn mos-pages-back"><ArrowLeft />Help</Link>
      <p className="mx-lede">That request could not be found.</p>
    </>
  );

  const send = async () => {
    if (!body.trim()) return;
    try {
      await reply.mutateAsync({ body, files });
      setBody(""); setFiles([]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That could not be sent.");
    }
  };

  return (
    <>
      <Link to="/help" className="mx-btn mos-pages-back"><ArrowLeft />Help</Link>
      <p className="mx-eyebrow">{t.ticket_number} · {CATEGORY_LABEL[t.category]}</p>
      <h1 className="mx-v mos-help-h">{t.subject}</h1>
      <div className="mx-row"><StatusChip status={t.status} /><span className="mx-hint">Sent {new Date(t.created_at).toLocaleString()}</span></div>

      <ol className="mos-help-thread">
        <li className="mos-help-msg is-me">
          <div className="mos-help-who">You <span>{when(t.created_at)}</span></div>
          <div className="mos-help-body">{t.description}</div>
          {(byMessage.get("opening") ?? []).length > 0 && <div className="mos-help-atts">{byMessage.get("opening")!.map((a) => <Attachment key={a.id} a={a} />)}</div>}
        </li>
        {(data?.messages ?? []).filter((m) => !m.is_internal).map((m) => (
          <li key={m.id} className={`mos-help-msg ${m.author_kind === "user" ? "is-me" : "is-them"}${m.kind === "resolution" ? " is-res" : ""}`}>
            <div className="mos-help-who">{m.author_kind === "user" ? "You" : "MinistryOS Support"} <span>{when(m.created_at)}</span></div>
            <div className="mos-help-body">{m.body}</div>
            {(byMessage.get(m.id) ?? []).length > 0 && <div className="mos-help-atts">{byMessage.get(m.id)!.map((a) => <Attachment key={a.id} a={a} />)}</div>}
          </li>
        ))}
      </ol>

      {!data?.messages.some((m) => !m.is_internal && m.author_kind !== "user") && (
        <p className="mx-hint mos-help-wait">We have your request. You will see the answer here, and we will email you when it comes.</p>
      )}

      <div className="mx-stcard">
        <div className="mx-kf">
          <label htmlFor="help-reply">{t.status === "resolved" || t.status === "closed" ? "Still not right? Reply and we'll reopen it." : "Reply"}</label>
          <textarea id="help-reply" className="mx-field" rows={4} maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} />
        </div>
        <FilePicker files={files} setFiles={setFiles} />
        <div className="mx-row">
          <button type="button" className="mx-btn mx-lamp" onClick={send} disabled={!body.trim() || reply.isPending}>
            {reply.isPending ? <Loader2 className="mos-pages-spin" /> : <Send />}Send reply
          </button>
        </div>
      </div>
    </>
  );
}
