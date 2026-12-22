import LoadFailed from "@/components/LoadFailed";
import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import * as Tabs from "@radix-ui/react-tabs";
import {
  BookOpen, Brain, Check, Eye, Flame, Loader2, Pencil, Plus, Search, Trash2, Upload,
} from "lucide-react";
import VoiceReport from "@/components/voice/VoiceReport";
import StandingRules from "@/components/voice/StandingRules";
import { MxSheet, MxConfirm } from "@/components/voice/MxSheet";
import { useVoiceTraining, voiceStrength, MAX_SELECTED } from "@/hooks/useVoiceTraining";
import { useKnowledgeBase, KBEntry } from "@/hooks/useKnowledgeBase";
import { toast } from "sonner";
import { BackButton } from "@/components/shared/BackButton";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import "@/styles/app/kb.css";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

const TONES = ["Teaching", "Revival", "Pastoral", "Prophetic", "Evangelistic"];
const CONTEXTS: [string, string][] = [["sunday-morning", "Sunday Morning"], ["sunday-night", "Sunday Night"], ["revival", "Revival"], ["youth", "Youth"], ["conference", "Conference"], ["teaching", "Teaching"], ["chapel", "Chapel"]];
const FORMATS: [string, string][] = [["manuscript", "Full Manuscript"], ["transcript", "Live Transcript"], ["outline", "Outline / Notes"], ["partial", "Partial / Excerpt"]];

const longDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const wordCount = (text: string) => text.split(/\s+/).length;

/** The tone picker. A tone the list does not know (one the detector named, or an older entry's) still shows. */
function ToneOptions({ value }: { value: string }) {
  const known = TONES.some(t => t.toLowerCase() === value);
  return (
    <>
      {TONES.map(t => <option key={t} value={t.toLowerCase()}>{t}</option>)}
      {value && !known && <option value={value}>{value}</option>}
    </>
  );
}

export default function KnowledgeBase() {
  const { entries, isLoading, error: libraryError, refetch: refetchLibrary, addEntry, deleteEntry, updateEntry } = useKnowledgeBase();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "library";
  const [activeTab, setActiveTab] = useState(initialTab);
  const training = useVoiceTraining();

  // VoiceReport's "upload" call-to-action switches tabs here rather than
  // navigating, now that upload lives on this page.
  useEffect(() => {
    const go = () => setActiveTab("upload-new");
    window.addEventListener("kb:go-upload", go);
    return () => window.removeEventListener("kb:go-upload", go);
  }, []);

  // Upload form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [scriptureRefs, setScriptureRefs] = useState("");
  const [tags, setTags] = useState("");
  const [tone, setTone] = useState("");
  const [datePreached, setDatePreached] = useState("");
  const [uploadType, setUploadType] = useState<"sermon" | "content">("sermon");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzingTone, setIsAnalyzingTone] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Search / filter
  const [searchQuery, setSearchQuery] = useState("");

  // Edit state
  const [editingEntry, setEditingEntry] = useState<KBEntry | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editScripture, setEditScripture] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editTone, setEditTone] = useState("");
  const [editDate, setEditDate] = useState("");

  // View state
  const [viewingEntry, setViewingEntry] = useState<KBEntry | null>(null);

  // Delete confirmation
  const [pendingDelete, setPendingDelete] = useState<KBEntry | null>(null);

  const filtered = entries.filter(e => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.title.toLowerCase().includes(q) ||
      (e.content || "").toLowerCase().includes(q) ||
      e.tags?.some(t => t.toLowerCase().includes(q)) ||
      e.scripture_refs?.some(s => s.toLowerCase().includes(q))
    );
  });

  const resetForm = () => {
    setTitle(""); setContent(""); setScriptureRefs(""); setTags(""); setTone(""); setDatePreached(""); setUploadType("sermon");
  };

  const extractTextFromDocx = async (file: File): Promise<string> => {
    const JSZip = (await import("jszip")).default;
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    const documentXml = await zip.file("word/document.xml")?.async("string");
    if (!documentXml) throw new Error("Invalid DOCX file");
    // Extract text from XML, preserving paragraph breaks
    const paragraphs: string[] = [];
    const pMatches = documentXml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || [];
    for (const p of pMatches) {
      const texts = (p.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [])
        .map(t => t.replace(/<[^>]+>/g, ""))
        .join("");
      if (texts.trim()) paragraphs.push(texts.trim());
    }
    return paragraphs.join("\n\n");
  };

  const extractTextFromPdf = async (file: File): Promise<string> => {
    // Basic PDF text extraction — looks for text streams
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const rawText = new TextDecoder("latin1").decode(bytes);
    // Extract text between BT (begin text) and ET (end text) operators
    const textBlocks: string[] = [];
    const btEtRegex = /BT\s([\s\S]*?)ET/g;
    let match;
    while ((match = btEtRegex.exec(rawText)) !== null) {
      const block = match[1];
      const tjMatches = block.match(/\(([^)]*)\)\s*Tj/g) || [];
      const tdMatches = block.match(/\[([^\]]*)\]\s*TJ/g) || [];
      for (const tj of tjMatches) {
        const text = tj.match(/\(([^)]*)\)/)?.[1] || "";
        if (text.trim()) textBlocks.push(text);
      }
      for (const td of tdMatches) {
        const parts = (td.match(/\(([^)]*)\)/g) || []).map(p => p.slice(1, -1)).join("");
        if (parts.trim()) textBlocks.push(parts);
      }
    }
    if (textBlocks.length === 0) {
      throw new Error("Could not extract text from this PDF. It may be scanned or image-based.");
    }
    return textBlocks.join(" ").replace(/\s{2,}/g, " ").trim();
  };

  // Split out of the change handler so the drop zone can reuse it: the zone
  // accepts a dragged file as well as a click-to-browse one.
  const readUploadedFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large. Maximum 5MB.");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase();
    try {
      let text = "";
      if (ext === "txt" || ext === "md") {
        text = await file.text();
      } else if (ext === "docx") {
        toast.info("Extracting text from document…");
        text = await extractTextFromDocx(file);
      } else if (ext === "pdf") {
        toast.info("Extracting text from PDF…");
        text = await extractTextFromPdf(file);
      } else {
        // Try as plain text fallback
        const raw = await file.text();
        // Check if it looks like binary
        const binaryChars = (raw.match(/[\x00-\x08\x0E-\x1F]/g) || []).length;
        if (binaryChars > raw.length * 0.05) {
          toast.error("This file type is not supported. Please paste your content instead.");
          return;
        }
        text = raw;
      }
      if (!text.trim()) {
        toast.error("No readable text found in this file. Please paste content instead.");
        return;
      }
      setContent(text);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      toast.success("File content loaded — review and save below.");
      setActiveTab("upload-new");
    } catch (err: any) {
      toast.error(displayError(err, "Could not read file. Try pasting content instead."));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await readUploadedFile(file);
    // Clear it so picking the SAME file twice still fires a change event.
    e.target.value = "";
  };

  const handleSubmit = async () => {
    if (!title.trim()) { toast.error("Please enter a title."); return; }
    if (!content.trim()) { toast.error("Please enter or upload content."); return; }
    setIsSubmitting(true);
    try {
      await addEntry.mutateAsync({
        title: title.trim(),
        content: content.trim(),
        scripture_refs: scriptureRefs ? scriptureRefs.split(",").map(s => s.trim()).filter(Boolean) : [],
        tags: tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : [],
        tone: tone || undefined,
        date_preached: datePreached || undefined,
      });
      resetForm();
      setActiveTab("library");
    } catch {
      // error handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEdit = (entry: KBEntry) => {
    setEditingEntry(entry);
    setEditTitle(entry.title);
    setEditContent(entry.content || "");
    setEditScripture((entry.scripture_refs || []).join(", "));
    setEditTags((entry.tags || []).join(", "));
    setEditTone(entry.tone || "");
    setEditDate(entry.date_preached || "");
  };

  const handleUpdate = async () => {
    if (!editingEntry) return;
    try {
      await updateEntry.mutateAsync({
        id: editingEntry.id,
        title: editTitle.trim(),
        content: editContent.trim(),
        scripture_refs: editScripture ? editScripture.split(",").map(s => s.trim()).filter(Boolean) : [],
        tags: editTags ? editTags.split(",").map(t => t.trim()).filter(Boolean) : [],
        tone: editTone || null,
        date_preached: editDate || null,
      });
      setEditingEntry(null);
    } catch {
      // handled in hook
    }
  };

  // Asked for in a sheet (it was a browser confirm box): the entry waits in
  // pendingDelete until the preacher says "Remove".
  const handleDelete = (id: string) => {
    deleteEntry.mutate(id);
  };


  const handleAnalyzeTone = async () => {
    if (!content || content.trim().length < 50) {
      toast.error("Add more content first — need at least a paragraph to detect tone.");
      return;
    }
    setIsAnalyzingTone(true);
    try {
      const { data, error } = await invokeEdgeFunction("analyze-voice", { action: "analyze_tone", content: content.trim() }, TIMEOUT.GENERATION);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setTone(data.tone);
      toast.success(`Detected tone: ${data.tone} — ${data.reason}`);
    } catch (e: any) {
      toast.error(displayError(e, "Could not analyze tone"));
    } finally {
      setIsAnalyzingTone(false);
    }
  };

  const full = training.selectedCount >= MAX_SELECTED;
  const viewingRank = viewingEntry ? training.byId.get(viewingEntry.id) : undefined;
  const deletingRank = pendingDelete ? training.byId.get(pendingDelete.id) : undefined;

  return (
    <div className="mx mx-main mos-kb">
      <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="mx-ecol mx-enter mos-kb-col">
        <div>
          <BackButton className="mos-kb-back" />
          <p className="mx-eyebrow">The foundation of your voice</p>
          <h1 className="mx-v">Knowledge Base</h1>
          <p className="mx-lede mos-kb-lede">Upload sermons, outlines, and style notes that reflect how you preach.</p>

          <Tabs.List className="mx-etabs" aria-label="Knowledge Base">
            <Tabs.Trigger value="library">My Library</Tabs.Trigger>
            <Tabs.Trigger value="upload-new">Upload</Tabs.Trigger>
            <Tabs.Trigger value="report">Report</Tabs.Trigger>
          </Tabs.List>
        </div>

        {/* The Record tab is gone deliberately. It transcribed a spoken idea
            straight into knowledge_base_entries, and the knowledge base is the
            Message Builder's voice-training corpus: upload-only, capped per
            account, and only for messages the preacher wrote and preached. It
            also held the single saveTarget="knowledge" opt-in, so removing it
            closes the last route a recording had into the corpus. Dictation
            itself is untouched — the "Voice" speak-to-type button still works
            wherever the prompt input appears. */}

        {/* ====== LIBRARY TAB ====== */}
        <Tabs.Content value="library">
          {/* What the builder actually reads. Deliberately not the voice
              profile's confidence percentage: generate-direct never reads
              voice_profiles, so showing that here would claim the system learns
              from something it does not look at. */}
          <div className="mx-kread">
            <div>
              <p className="mx-label">What the builder reads when it writes</p>
              {training.counts ? (
                <>
                  <div className="mx-big">
                    <strong>{training.counts.messages}</strong>
                    <span>of {MAX_SELECTED} messages<br />teaching your voice</span>
                  </div>
                  <div className="mx-kslots" role="img" aria-label={`${training.counts.messages} of ${MAX_SELECTED} slots used`}>
                    {Array.from({ length: MAX_SELECTED }, (_, i) => <i key={i} className={i < training.counts!.messages ? "mx-on" : undefined} />)}
                  </div>
                  <div className="mx-facts">
                    <Hint {...HINTS.kbPhrases}><span><b>{training.counts.phrases}</b><span className="mos-hint-term">phrases</span> pulled from them</span></Hint>
                    <Hint {...HINTS.kbRules}><span><b>{training.counts.rules}</b><span className="mos-hint-term">standing {training.counts.rules === 1 ? "rule" : "rules"}</span> you saved</span></Hint>
                  </div>
                </>
              ) : (
                <div className="mx-facts mos-kb-reading"><span>Reading your library…</span></div>
              )}
            </div>
            <button type="button" className="mx-btn mx-lamp" onClick={() => void training.chooseForMe()} disabled={training.choosing}>
              {training.choosing
                ? <><Loader2 className="mos-spin" /> Choosing…</>
                : <><Flame /> Choose my 10 for me</>}
            </button>
          </div>

          <div className="mx-nfind">
            <Search />
            <input
              className="mx-field"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by title, content, tags, or scripture…"
              autoComplete="off"
              aria-label="Search your library"
            />
          </div>

          {isLoading ? (
            <div className="mx-sgrid mos-kb-wait" aria-busy="true" aria-label="Loading your library">
              <div className="mx-skel" /><div className="mx-skel" /><div className="mx-skel" />
            </div>
          ) : libraryError && entries.length === 0 ? (
            <LoadFailed what="your library" error={libraryError} onRetry={() => void refetchLibrary()} />
          ) : filtered.length === 0 ? (
            <div className="mx-nempty">
              <div className="mx-em">{entries.length === 0 ? <Brain /> : <Search />}</div>
              <h3>{entries.length === 0 ? "Your library is empty" : `Nothing matches “${searchQuery}”`}</h3>
              <p>
                {entries.length === 0
                  ? "Upload a message you have preached. Ten of them teach the builder how you think, build, and deliver truth."
                  : "Try a different title, tag, or scripture reference."}
              </p>
              {entries.length === 0 && (
                <div className="mx-row">
                  <button type="button" className="mx-btn" onClick={() => setActiveTab("upload-new")}><Plus /> Upload a message</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="mos-kb-count">
                <p className="mx-kcount">{filtered.length} of {entries.length} {entries.length === 1 ? "message" : "messages"}</p>
                <button type="button" className="mx-link" onClick={() => setActiveTab("upload-new")}><Plus /> Add a message</button>
              </div>
              <div className="mx-sgrid" style={{ marginTop: 8 }}>
                {filtered.map(entry => {
                  const t = training.byId.get(entry.id);
                  const selected = t?.voice_rank != null;
                  return (
                    <div key={entry.id} className="mx-krow">
                      <button type="button" className="mx-open" onClick={() => setViewingEntry(entry)}>
                        <span className="mx-tt">{entry.title}</span>

                        {/* Whether THIS message teaches the voice, on the message
                            itself. Before the consolidation this lived on a
                            separate tab, so the library gave no hint which
                            entries actually reach the engine. */}
                        {t && (
                          <span className="mx-kchips">
                            {selected
                              ? <span className="mx-kc mx-on"><Check strokeWidth={3} /> Teaching your voice · #{t.voice_rank}</span>
                              : <span className="mx-kc">Not used for voice training</span>}
                            <span className="mx-kc">{voiceStrength(t.score).label}</span>
                          </span>
                        )}

                        {entry.content && <span className="mx-ex">{entry.content.slice(0, 220)}</span>}

                        <span className="mx-kmeta">
                          {entry.date_preached && <span>{longDate(entry.date_preached)}</span>}
                          {entry.content && <span>{wordCount(entry.content).toLocaleString()} words</span>}
                          {entry.tone && <span>{entry.tone}</span>}
                          {entry.scripture_refs?.slice(0, 2).map(sc => <em key={sc}>{sc}</em>)}
                        </span>

                        {entry.tags && entry.tags.length > 0 && (
                          <span className="mx-ktags">
                            {entry.tags.slice(0, 5).map(tag => <span key={tag}>{tag}</span>)}
                          </span>
                        )}
                      </button>

                      <div className="mx-acts">
                        {t && (
                          <button
                            type="button"
                            className={selected ? "mx-btn mx-ghost mx-sm" : "mx-btn mx-sm"}
                            disabled={training.busyId === entry.id || (!selected && full)}
                            onClick={() => void (selected ? training.remove(entry.id) : training.add(entry.id))}
                            title={selected
                              ? "Stop using this message to teach your voice"
                              : full
                                ? `All ${MAX_SELECTED} slots are full — remove one first`
                                : "Use this message to teach your voice"}
                          >
                            {training.busyId === entry.id
                              ? <Loader2 className="mos-spin" aria-label="Working" />
                              : selected ? "Remove" : "Use"}
                          </button>
                        )}
                        <span className="mx-sp" />
                        <button type="button" className="mx-ib44" onClick={() => setViewingEntry(entry)} aria-label="Read"><Eye /></button>
                        <button type="button" className="mx-ib44" onClick={() => openEdit(entry)} aria-label="Edit"><Pencil /></button>
                        <button type="button" className="mx-ib44" onClick={() => setPendingDelete(entry)} aria-label="Delete"><Trash2 /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <StandingRules />
        </Tabs.Content>

        {/* ====== REPORT TAB ====== */}
        <Tabs.Content value="report">
          <VoiceReport />
        </Tabs.Content>

        {/* ====== UPLOAD TAB ====== */}
        <Tabs.Content value="upload-new">
          {/* File drop zone */}
          <div
            className={isDragging ? "mx-kdrop mx-over" : "mx-kdrop"}
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInputRef.current?.click(); } }}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={e => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void readUploadedFile(file);
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.doc,.docx,.pdf,.md"
              hidden
              onChange={handleFileUpload}
            />
            <div className="mx-em"><Upload /></div>
            <h3>Drop a message here</h3>
            <p>A sermon, outline, or style notes — anything that reflects how you preach.</p>
            <small>TXT, MD, DOC, DOCX or PDF · or paste the text below</small>
          </div>

          {/* Form */}
          <div className="mx-kform">
            <div className="mx-seg" role="group" aria-label="What you are adding">
              <button type="button" aria-pressed={uploadType === "sermon"} onClick={() => setUploadType("sermon")}>
                <BookOpen /> Sermon / Message
              </button>
              <button type="button" aria-pressed={uploadType === "content"} onClick={() => setUploadType("content")}>
                <Brain /> General Content
              </button>
            </div>

            <p className="mx-eyebrow">{uploadType === "sermon" ? "Message details" : "Content details"}</p>

            {uploadType === "sermon" ? (
              /* Sermon fields */
              <>
                <div className="mx-g2">
                  <div className="mx-kf">
                    <label htmlFor="kf-title">Title *</label>
                    <input id="kf-title" className="mx-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Faith in the Fire" autoComplete="off" />
                  </div>
                  <div className="mx-kf">
                    <label htmlFor="kf-date">Date Preached</label>
                    <input id="kf-date" className="mx-field" type="date" value={datePreached} onChange={e => setDatePreached(e.target.value)} />
                  </div>
                </div>

                <div className="mx-g2">
                  <div className="mx-kf">
                    <label htmlFor="kf-refs">Scripture References</label>
                    <input id="kf-refs" className="mx-field" value={scriptureRefs} onChange={e => setScriptureRefs(e.target.value)} placeholder="e.g., Daniel 3:16-18, Acts 2:38" autoComplete="off" />
                  </div>
                  <div className="mx-kf">
                    <label htmlFor="kf-tone">Tone</label>
                    <div className="mx-with">
                      <select id="kf-tone" className="mx-field" value={tone} onChange={e => setTone(e.target.value)}>
                        <option value="">Select tone</option>
                        <ToneOptions value={tone} />
                      </select>
                      <button
                        type="button"
                        className="mx-btn mx-ghost"
                        disabled={isAnalyzingTone || !content || content.trim().length < 50}
                        onClick={handleAnalyzeTone}
                      >
                        {isAnalyzingTone ? <><Loader2 className="mos-spin" /> Analyzing…</> : "Detect Tone"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mx-g2">
                  <div className="mx-kf">
                    <label htmlFor="kf-ctx">Message Context</label>
                    <select id="kf-ctx" className="mx-field" value="" onChange={e => { const v = e.target.value; if (v) setTags(prev => prev ? `${prev}, ${v}` : v); }}>
                      <option value="">Sunday morning, revival, youth, etc.</option>
                      {CONTEXTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div className="mx-kf">
                    <label htmlFor="kf-fmt">Format</label>
                    <select id="kf-fmt" className="mx-field" value="" onChange={e => { const v = e.target.value; if (v) setTags(prev => prev ? `${prev}, ${v}` : v); }}>
                      <option value="">Manuscript, transcript, outline, etc.</option>
                      {FORMATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                </div>

                <div className="mx-kf">
                  <label htmlFor="kf-tags">Topic Tags</label>
                  <input id="kf-tags" className="mx-field" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g., Faith, Perseverance, Trust (comma-separated)" autoComplete="off" />
                </div>
              </>
            ) : (
              /* General content — just title and optional tags */
              <>
                <div className="mx-kf">
                  <label htmlFor="kf-title">Title *</label>
                  <input id="kf-title" className="mx-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., My Preaching Style, Sermon Structure Guide, Transition Phrases" autoComplete="off" />
                </div>
                <div className="mx-kf">
                  <label htmlFor="kf-tags">Tags (optional)</label>
                  <input id="kf-tags" className="mx-field" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g., Style, Structure, Flow (comma-separated)" autoComplete="off" />
                </div>
              </>
            )}

            <div className="mx-kf">
              <label htmlFor="kf-content">Content *</label>
              <textarea
                id="kf-content"
                className="mx-field"
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder={uploadType === "sermon"
                  ? "Paste your sermon manuscript, outline, or notes here..."
                  : "Paste your content — style notes, structure guides, flow descriptions, examples, anything that helps capture how you preach..."
                }
              />
              {content && (
                <p className="mx-hint">
                  {content.split(/\s+/).filter(Boolean).length.toLocaleString()} words
                </p>
              )}
            </div>

            <div>
              <button type="button" className="mx-btn" onClick={handleSubmit} disabled={isSubmitting || !title.trim() || !content.trim()}>
                {isSubmitting ? (
                  <>Saving...</>
                ) : (
                  <><Plus /> Save to Knowledge Base</>
                )}
              </button>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>

      {/* ====== READ SHEET ====== */}
      <MxSheet
        open={!!viewingEntry}
        onClose={() => setViewingEntry(null)}
        eyebrow={viewingRank
          ? (viewingRank.voice_rank != null ? `Teaching your voice · #${viewingRank.voice_rank}` : "Not used for voice training")
          : "Knowledge Base"}
        title={viewingEntry?.title}
      >
        {viewingEntry && (
          <>
            <div className="mx-kmeta">
              {viewingEntry.tone && <span>Tone: {viewingEntry.tone}</span>}
              {viewingEntry.date_preached && <span>{longDate(viewingEntry.date_preached)}</span>}
              {viewingEntry.content && <span>{wordCount(viewingEntry.content).toLocaleString()} words</span>}
              {viewingEntry.scripture_refs?.map(s => <em key={s}>{s}</em>)}
            </div>
            {viewingEntry.tags && viewingEntry.tags.length > 0 && (
              <div className="mx-ktags">{viewingEntry.tags.map(t => <span key={t}>{t}</span>)}</div>
            )}
            <div className="mx-kbody">{viewingEntry.content}</div>
          </>
        )}
      </MxSheet>

      {/* ====== EDIT SHEET ====== */}
      <MxSheet open={!!editingEntry} onClose={() => setEditingEntry(null)} eyebrow="Knowledge Base" title="Edit Entry">
        <div className="mx-kform">
          <div className="mx-kf">
            <label htmlFor="ke-title">Title</label>
            <input id="ke-title" className="mx-field" value={editTitle} onChange={e => setEditTitle(e.target.value)} />
          </div>
          <div className="mx-g2">
            <div className="mx-kf">
              <label htmlFor="ke-date">Date Preached</label>
              <input id="ke-date" className="mx-field" type="date" value={editDate} onChange={e => setEditDate(e.target.value)} />
            </div>
            <div className="mx-kf">
              <label htmlFor="ke-tone">Tone</label>
              <select id="ke-tone" className="mx-field" value={editTone} onChange={e => setEditTone(e.target.value)}>
                <option value="">Select</option>
                <ToneOptions value={editTone} />
              </select>
            </div>
          </div>
          <div className="mx-kf">
            <label htmlFor="ke-refs">Scripture References</label>
            <input id="ke-refs" className="mx-field" value={editScripture} onChange={e => setEditScripture(e.target.value)} placeholder="Comma-separated" />
          </div>
          <div className="mx-kf">
            <label htmlFor="ke-tags">Tags</label>
            <input id="ke-tags" className="mx-field" value={editTags} onChange={e => setEditTags(e.target.value)} placeholder="Comma-separated" />
          </div>
          <div className="mx-kf">
            <label htmlFor="ke-content">Content</label>
            <textarea id="ke-content" className="mx-field" value={editContent} onChange={e => setEditContent(e.target.value)} />
          </div>
        </div>
        <div className="mx-two">
          <button type="button" className="mx-btn mx-ghost" onClick={() => setEditingEntry(null)}>Cancel</button>
          <button type="button" className="mx-btn" onClick={handleUpdate} disabled={updateEntry.isPending}>
            {updateEntry.isPending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </MxSheet>

      {/* ====== REMOVE CONFIRMATION ====== */}
      <MxConfirm
        open={!!pendingDelete}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) handleDelete(pendingDelete.id);
          setPendingDelete(null);
        }}
        eyebrow="Knowledge Base"
        title="Remove this entry from your Knowledge Base?"
        body={<>“{pendingDelete?.title}” will be removed{deletingRank?.voice_rank != null ? ", and it will stop teaching your voice" : ""}. It cannot be undone.</>}
        cancelLabel="Keep it"
        confirmLabel="Remove"
      />
    </div>
  );
}
