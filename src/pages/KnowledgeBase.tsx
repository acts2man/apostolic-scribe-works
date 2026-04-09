import { useState, useRef } from "react";
import {
  Brain, Upload, FileText, Mic2, Search, Calendar,
  BookOpen, Tag, Plus, Edit3, Trash2, X, Check, ChevronDown,
  Sparkles, Eye, Mic, RefreshCw, Send, BarChart3
} from "lucide-react";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import AudioRecorder from "@/components/audio/AudioRecorder";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useKnowledgeBase, KBEntry } from "@/hooks/useKnowledgeBase";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function KnowledgeBase() {
  const { entries, isLoading, addEntry, deleteEntry, updateEntry } = useKnowledgeBase();
  const { profile, isAnalyzing, analyzeVoice, previewText, isPreviewing, previewVoice, clearCache } = useVoiceProfile();
  const [activeTab, setActiveTab] = useState("library");
  const [previewTopic, setPreviewTopic] = useState("");

  // Upload form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [scriptureRefs, setScriptureRefs] = useState("");
  const [tags, setTags] = useState("");
  const [tone, setTone] = useState("");
  const [datePreached, setDatePreached] = useState("");
  const [uploadType, setUploadType] = useState<"sermon" | "content">("sermon");
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      toast.error(err.message || "Could not read file. Try pasting content instead.");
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

  const confidence = profile?.confidence ?? Math.min(100, Math.round((entries.length / 10) * 100));

  const handleAnalyze = async () => {
    await analyzeVoice(true);
  };

  const handlePreview = async () => {
    if (!previewTopic.trim()) {
      toast.error("Enter a topic to preview your voice.");
      return;
    }
    await previewVoice(previewTopic.trim());
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
          Knowledge Base
        </h1>
        <p className="text-muted-foreground mt-1.5 text-base">
          Upload sermons, outlines, style notes, or any content that reflects how you preach.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-muted/50 h-11">
          <TabsTrigger value="library" className="gap-1.5 data-[state=active]:bg-background">
            <FileText className="h-4 w-4" /> My Library
          </TabsTrigger>
          <TabsTrigger value="upload-new" className="gap-1.5 data-[state=active]:bg-background">
            <Upload className="h-4 w-4" /> Upload
          </TabsTrigger>
          <TabsTrigger value="record" className="gap-1.5 data-[state=active]:bg-background">
            <Mic className="h-4 w-4" /> Record
          </TabsTrigger>
          <TabsTrigger value="voice" className="gap-1.5 data-[state=active]:bg-background">
            <Mic2 className="h-4 w-4" /> Your Voice
          </TabsTrigger>
        </TabsList>

        {/* ====== RECORD TAB ====== */}
        <TabsContent value="record" className="mt-6 space-y-6">
          <div className="glass-card p-6 md:p-8">
            <h2 className="font-display text-xl font-bold text-foreground mb-2">Record a Message Idea</h2>
            <p className="text-sm text-muted-foreground mb-5">
              Speak your sermon idea naturally. The system will transcribe it and you can save it to your library.
            </p>
            <AudioRecorder
              showTurnIntoSermon={false}
              onTranscriptReady={(transcript) => {
                setTitle("Recorded Message Idea — " + new Date().toLocaleDateString());
                setContent(transcript);
                setActiveTab("upload-new");
              }}
            />
          </div>
        </TabsContent>

        {/* ====== LIBRARY TAB ====== */}
        <TabsContent value="library" className="mt-6 space-y-5">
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
                    <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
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
                    <Select value={tone} onValueChange={setTone}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Select tone" /></SelectTrigger>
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

        {/* ====== VOICE TAB ====== */}
        <TabsContent value="voice" className="mt-6 space-y-6">
          {/* Header + Analyze button */}
          <div className="glass-card p-6 md:p-8 border-l-4 border-l-accent">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">Your Preaching Voice</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Based on {entries.length} uploaded entr{entries.length !== 1 ? "ies" : "y"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Confidence</p>
                  <p className="text-2xl font-bold text-foreground">{confidence}%</p>
                </div>
              </div>
            </div>
            <Progress value={confidence} className="h-2.5 mb-3" />
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {entries.length < 3
                  ? "Upload at least 3 entries to start building your voice profile."
                  : !profile
                  ? "Click \"Analyze My Voice\" to see what the system has learned from your content."
                  : entries.length < 10
                  ? `Upload ${10 - entries.length} more for higher confidence.`
                  : "Excellent! Your voice profile is well-trained."}
              </p>
              <Button
                onClick={handleAnalyze}
                disabled={isAnalyzing || entries.length < 1}
                size="sm"
                className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 shrink-0"
              >
                {isAnalyzing ? (
                  <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Analyzing...</>
                ) : (
                  <><BarChart3 className="h-3.5 w-3.5" /> {profile ? "Re-Analyze" : "Analyze My Voice"}</>
                )}
              </Button>
            </div>
          </div>

          {/* Profile Results */}
          {profile && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="glass-card p-6">
                <h3 className="font-display text-base font-semibold text-foreground mb-2 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent" /> Voice Summary
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{profile.summary}</p>
              </div>

              {/* Tones + Style + Themes grid */}
              <div className="grid md:grid-cols-3 gap-4">
                {/* Tones */}
                <div className="glass-card p-5">
                  <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Dominant Tones</h4>
                  <div className="space-y-2">
                    {profile.tones.map(t => (
                      <div key={t.name} className="flex items-center justify-between">
                        <span className="text-sm text-foreground">{t.name}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${t.percentage}%` }} />
                          </div>
                          <span className="text-xs text-muted-foreground w-8 text-right">{t.percentage}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Style Traits */}
                <div className="glass-card p-5">
                  <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Style Traits</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.styleTraits.map(t => (
                      <span key={t} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full">{t}</span>
                    ))}
                  </div>
                </div>

                {/* Common Themes */}
                <div className="glass-card p-5">
                  <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Common Themes</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.commonThemes.map(t => (
                      <span key={t} className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full">{t}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Scriptures + Structure */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="glass-card p-5">
                  <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Frequent Scriptures</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.favoriteScriptures.map(s => (
                      <span key={s} className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full">{s}</span>
                    ))}
                  </div>
                </div>
                <div className="glass-card p-5">
                  <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Structure Pattern</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{profile.structurePattern}</p>
                </div>
              </div>
            </div>
          )}

          {/* Preview My Voice */}
          <div className="glass-card p-6">
            <h3 className="font-display text-lg font-semibold text-foreground mb-1 flex items-center gap-2">
              <Mic2 className="h-5 w-5 text-accent" /> Preview My Voice
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Enter a topic and see a sample paragraph written in your voice — based on what the system learned from your uploads.
            </p>
            <div className="flex gap-2 mb-4">
              <Input
                value={previewTopic}
                onChange={e => setPreviewTopic(e.target.value)}
                placeholder="e.g., The power of prayer, Walking by faith, Holiness..."
                className="h-11 flex-1"
                onKeyDown={e => e.key === "Enter" && handlePreview()}
              />
              <Button
                onClick={handlePreview}
                disabled={isPreviewing || !previewTopic.trim() || entries.length < 1}
                className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 h-11"
              >
                {isPreviewing ? (
                  <><RefreshCw className="h-4 w-4 animate-spin" /> Generating...</>
                ) : (
                  <><Send className="h-4 w-4" /> Preview</>
                )}
              </Button>
            </div>
            {previewText && (
              <div className="bg-muted/30 rounded-xl p-5 border border-border/50">
                <p className="text-sm text-foreground leading-relaxed italic">"{previewText}"</p>
                <p className="text-xs text-muted-foreground mt-3">
                  — Generated in your voice from {entries.length} Knowledge Base entries
                </p>
              </div>
            )}
            {!previewText && entries.length < 1 && (
              <p className="text-xs text-muted-foreground">Upload content to your Knowledge Base first to enable voice preview.</p>
            )}
          </div>

          {/* Upload More */}
          <div className="glass-card p-6 bg-primary/5 border-primary/10 text-center">
            <Sparkles className="h-6 w-6 text-accent mx-auto mb-2" />
            <h3 className="font-display text-lg font-semibold text-foreground mb-1">
              Improve Voice Accuracy
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
              The more you upload — sermons, outlines, style notes, structure guides — the better the system can match your unique preaching voice and cadence.
            </p>
            <Button onClick={() => setActiveTab("upload-new")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
              <Upload className="h-4 w-4" /> Upload More Content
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
