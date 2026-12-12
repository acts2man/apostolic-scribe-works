import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Brain, Upload, FileText, Search, Calendar,
  BookOpen, Plus, Edit3, Trash2, Eye, Sparkles, Loader2, BarChart3, Check,
} from "lucide-react";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import VoiceReport from "@/components/voice/VoiceReport";
import { useVoiceTraining, voiceStrength, MAX_SELECTED } from "@/hooks/useVoiceTraining";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useKnowledgeBase, KBEntry } from "@/hooks/useKnowledgeBase";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/shared/BackButton";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export default function KnowledgeBase() {
  const { entries, isLoading, addEntry, deleteEntry, updateEntry } = useKnowledgeBase();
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remove this entry from your Knowledge Base?")) return;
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

  return (
    <div className="mos-collection mos-knowledge max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="mos-page-heading">
        <div>
        <p className="mos-eyebrow">The foundation of your voice</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
          Knowledge Base
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Upload sermons, outlines, and style notes that reflect how you preach.
        </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-muted/50 h-11">
          <TabsTrigger value="library" className="gap-1.5 data-[state=active]:bg-background">
            <FileText className="h-4 w-4" /> My Library
          </TabsTrigger>
          <TabsTrigger value="upload-new" className="gap-1.5 data-[state=active]:bg-background">
            <Upload className="h-4 w-4" /> Upload
          </TabsTrigger>
          <TabsTrigger value="report" className="gap-1.5 data-[state=active]:bg-background">
            <BarChart3 className="h-4 w-4" /> Report
          </TabsTrigger>
        </TabsList>

        {/* The Record tab is gone deliberately. It transcribed a spoken idea
            straight into knowledge_base_entries, and the knowledge base is the
            Message Builder's voice-training corpus: upload-only, capped per
            account, and only for messages the preacher wrote and preached. It
            also held the single saveTarget="knowledge" opt-in, so removing it
            closes the last route a recording had into the corpus. Dictation
            itself is untouched — the "Voice" speak-to-type button still works
            wherever the prompt input appears. */}

        {/* ====== LIBRARY TAB ====== */}
        <TabsContent value="library" className="mt-6 space-y-5">
          {/* What the builder actually reads. Deliberately not the voice
              profile's confidence percentage: generate-direct never reads
              voice_profiles, so showing that here would claim the system learns
              from something it does not look at. */}
          <div className="rounded-xl border border-border/40 bg-card/40 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-foreground mb-1.5">
                What the builder reads when it writes
              </p>
              {training.counts ? (
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <span className="text-xs text-muted-foreground">
                    <span className="text-accent font-semibold tabular-nums">{training.counts.messages}</span>
                    {" "}of {MAX_SELECTED} messages teaching your voice
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <span className="text-accent font-semibold tabular-nums">{training.counts.phrases}</span>
                    {" "}phrases pulled from them
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <span className="text-accent font-semibold tabular-nums">{training.counts.rules}</span>
                    {" "}standing rules you saved
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Reading your library…</span>
              )}
            </div>
            <Button
              variant="outline"
              onClick={() => void training.chooseForMe()}
              disabled={training.choosing}
              className="gap-2 shrink-0"
            >
              {training.choosing
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Choosing…</>
                : <><Sparkles className="h-4 w-4" /> Choose my 10 for me</>}
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by title, content, tags, or scripture..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-11"
              />
            </div>
            <Button onClick={() => setActiveTab("upload-new")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 h-11">
              <Plus className="h-4 w-4" /> Add Entry
            </Button>
          </div>

          <p className="text-sm text-muted-foreground">
            {filtered.length} entr{filtered.length !== 1 ? "ies" : "y"} in your library
          </p>

          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="glass-card p-5 animate-pulse">
                  <div className="h-4 w-1/3 bg-muted rounded mb-3" />
                  <div className="h-3 w-2/3 bg-muted rounded mb-2" />
                  <div className="h-3 w-1/2 bg-muted rounded" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="glass-card p-10 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                {entries.length === 0 ? "Nothing here yet" : "No results found"}
              </h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                {entries.length === 0
                  ? "Upload a sermon, outline, style guide, or anything that captures how you preach."
                  : "Try adjusting your search terms."}
              </p>
              {entries.length === 0 && (
                <Button onClick={() => setActiveTab("upload-new")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
                  <Upload className="h-4 w-4" /> Add Your First Entry
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(entry => (
                <div key={entry.id} className="glass-card p-5 hover:shadow-sm transition-shadow group">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-base font-semibold text-foreground truncate mb-1">
                        {entry.title}
                      </h3>
                      {/* Whether THIS message teaches the voice, on the message
                          itself. Previously this lived on a separate tab, so the
                          library gave no hint which entries reach the engine. */}
                      {(() => {
                        const t = training.byId.get(entry.id);
                        if (!t) return null;
                        const s = voiceStrength(t.score);
                        return (
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            {t.voice_rank != null ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                                <Check className="h-3 w-3" /> Teaching your voice · #{t.voice_rank}
                              </span>
                            ) : (
                              <span className="text-[11px] text-muted-foreground/60 bg-muted/40 px-2 py-0.5 rounded-full">
                                Not used for voice training
                              </span>
                            )}
                            <span className={`text-[11px] ${s.tone}`}>{s.label}</span>
                          </div>
                        );
                      })()}
                      {entry.content && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {entry.content.slice(0, 200)}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mb-2">
                        {entry.date_preached && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(entry.date_preached).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        )}
                        {entry.tone && <span>Tone: {entry.tone}</span>}
                        {entry.content && <span>{entry.content.split(/\s+/).length.toLocaleString()} words</span>}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.scripture_refs?.map(sc => (
                          <span key={sc} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full dark:bg-primary/20">
                            {sc}
                          </span>
                        ))}
                        {entry.tags?.map(t => (
                          <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-start gap-1 shrink-0">
                      {(() => {
                        const t = training.byId.get(entry.id);
                        if (!t) return null;
                        const selected = t.voice_rank != null;
                        const full = training.selectedCount >= MAX_SELECTED;
                        return (
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-8 px-2 text-xs ${selected ? "text-accent" : "text-muted-foreground"}`}
                            disabled={training.busyId === entry.id || (!selected && full)}
                            onClick={() => void (selected ? training.remove(entry.id) : training.add(entry.id))}
                            title={selected
                              ? "Stop using this message to teach your voice"
                              : full
                                ? `All ${MAX_SELECTED} slots are full — remove one first`
                                : "Use this message to teach your voice"}
                          >
                            {training.busyId === entry.id
                              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              : selected ? "Remove" : "Use"}
                          </Button>
                        );
                      })()}
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewingEntry(entry)}>
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(entry)}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(entry.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ====== UPLOAD TAB ====== */}
        <TabsContent value="report" className="mt-6">
          <VoiceReport />
        </TabsContent>

        <TabsContent value="upload-new" className="mt-6 space-y-6">
          {/* File drop zone */}
          <div
            className="glass-card p-8 border-2 border-dashed border-accent/30 text-center rounded-2xl cursor-pointer hover:border-accent/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.doc,.docx,.pdf,.md"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Upload className="h-10 w-10 text-accent mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-foreground mb-1">
              Upload a File
            </h2>
            <p className="text-sm text-muted-foreground mb-3">
              Upload a sermon, outline, style notes, or any document that reflects your preaching.
            </p>
            <p className="text-xs text-muted-foreground">Or paste your content directly below.</p>
          </div>

          {/* Form */}
          <div className="glass-card p-6 space-y-4">
            {/* Toggle: Sermon vs General Content */}
            <div className="flex items-center gap-2">
              <Button
                variant={uploadType === "sermon" ? "default" : "outline"}
                size="sm"
                onClick={() => setUploadType("sermon")}
                className={cn(
                  "gap-1.5",
                  uploadType === "sermon" && "bg-accent text-accent-foreground hover:bg-accent/90"
                )}
              >
                <BookOpen className="h-3.5 w-3.5" /> Sermon / Message
              </Button>
              <Button
                variant={uploadType === "content" ? "default" : "outline"}
                size="sm"
                onClick={() => setUploadType("content")}
                className={cn(
                  "gap-1.5",
                  uploadType === "content" && "bg-accent text-accent-foreground hover:bg-accent/90"
                )}
              >
                <Brain className="h-3.5 w-3.5" /> General Content
              </Button>
            </div>

            <h3 className="font-display text-lg font-semibold text-foreground">
              {uploadType === "sermon" ? "Sermon Details" : "Content Details"}
            </h3>

            {uploadType === "sermon" ? (
              /* Sermon fields */
              <>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
                    <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Faith in the Fire" className="h-11" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Date Preached</label>
                    <Input type="date" value={datePreached} onChange={e => setDatePreached(e.target.value)} className="h-11" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Scripture References</label>
                    <Input value={scriptureRefs} onChange={e => setScriptureRefs(e.target.value)} placeholder="e.g., Daniel 3:16-18, Acts 2:38" className="h-11" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Tone</label>
                    <div className="flex gap-2">
                      <Select value={tone} onValueChange={setTone}>
                        <SelectTrigger className="h-11 flex-1"><SelectValue placeholder="Select tone" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="teaching">Teaching</SelectItem>
                          <SelectItem value="revival">Revival</SelectItem>
                          <SelectItem value="pastoral">Pastoral</SelectItem>
                          <SelectItem value="prophetic">Prophetic</SelectItem>
                          <SelectItem value="evangelistic">Evangelistic</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 gap-1.5 shrink-0"
                        disabled={isAnalyzingTone || !content || content.trim().length < 50}
                        onClick={handleAnalyzeTone}
                      >
                        <Search className={cn("h-3.5 w-3.5", isAnalyzingTone && "animate-spin")} />
                        {isAnalyzingTone ? "Analyzing…" : "Detect Tone"}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Message Context</label>
                    <Select value="" onValueChange={(v) => setTags(prev => prev ? `${prev}, ${v}` : v)}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Sunday morning, revival, youth, etc." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sunday-morning">Sunday Morning</SelectItem>
                        <SelectItem value="sunday-night">Sunday Night</SelectItem>
                        <SelectItem value="revival">Revival</SelectItem>
                        <SelectItem value="youth">Youth</SelectItem>
                        <SelectItem value="conference">Conference</SelectItem>
                        <SelectItem value="teaching">Teaching</SelectItem>
                        <SelectItem value="chapel">Chapel</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Format</label>
                    <Select value="" onValueChange={(v) => setTags(prev => prev ? `${prev}, ${v}` : v)}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Manuscript, transcript, outline, etc." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manuscript">Full Manuscript</SelectItem>
                        <SelectItem value="transcript">Live Transcript</SelectItem>
                        <SelectItem value="outline">Outline / Notes</SelectItem>
                        <SelectItem value="partial">Partial / Excerpt</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Topic Tags</label>
                  <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g., Faith, Perseverance, Trust (comma-separated)" className="h-11" />
                </div>
              </>
            ) : (
              /* General content — just title and optional tags */
              <>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., My Preaching Style, Sermon Structure Guide, Transition Phrases" className="h-11" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Tags (optional)</label>
                  <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g., Style, Structure, Flow (comma-separated)" className="h-11" />
                </div>
              </>
            )}

            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Content *</label>
              <Textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder={uploadType === "sermon"
                  ? "Paste your sermon manuscript, outline, or notes here..."
                  : "Paste your content — style notes, structure guides, flow descriptions, examples, anything that helps capture how you preach..."
                }
                className="min-h-[200px] resize-y"
              />
              {content && (
                <p className="text-xs text-muted-foreground mt-1">
                  {content.split(/\s+/).filter(Boolean).length.toLocaleString()} words
                </p>
              )}
            </div>

            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || !title.trim() || !content.trim()}
              className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>Saving...</>
              ) : (
                <><Plus className="h-4 w-4" /> Save to Knowledge Base</>
              )}
            </Button>
          </div>
        </TabsContent>

      </Tabs>

      {/* ====== VIEW DIALOG ====== */}
      <Dialog open={!!viewingEntry} onOpenChange={() => setViewingEntry(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{viewingEntry?.title}</DialogTitle>
          </DialogHeader>
          {viewingEntry && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                {viewingEntry.date_preached && (
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{viewingEntry.date_preached}</span>
                )}
                {viewingEntry.tone && <span>Tone: {viewingEntry.tone}</span>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {viewingEntry.scripture_refs?.map(s => (
                  <span key={s} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{s}</span>
                ))}
                {viewingEntry.tags?.map(t => (
                  <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{t}</span>
                ))}
              </div>
              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-foreground">
                {viewingEntry.content}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ====== EDIT DIALOG ====== */}
      <Dialog open={!!editingEntry} onOpenChange={() => setEditingEntry(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Edit Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Title</label>
              <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Date Preached</label>
                <Input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Tone</label>
                <Select value={editTone} onValueChange={setEditTone}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="teaching">Teaching</SelectItem>
                    <SelectItem value="revival">Revival</SelectItem>
                    <SelectItem value="pastoral">Pastoral</SelectItem>
                    <SelectItem value="prophetic">Prophetic</SelectItem>
                    <SelectItem value="evangelistic">Evangelistic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Scripture References</label>
              <Input value={editScripture} onChange={e => setEditScripture(e.target.value)} placeholder="Comma-separated" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Tags</label>
              <Input value={editTags} onChange={e => setEditTags(e.target.value)} placeholder="Comma-separated" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Content</label>
              <Textarea value={editContent} onChange={e => setEditContent(e.target.value)} className="min-h-[200px]" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingEntry(null)}>Cancel</Button>
              <Button onClick={handleUpdate} disabled={updateEntry.isPending} className="bg-accent text-accent-foreground hover:bg-accent/90">
                {updateEntry.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
