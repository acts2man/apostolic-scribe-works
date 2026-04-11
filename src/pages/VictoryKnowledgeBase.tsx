import { useState, useRef } from "react";
import {
  FileText, Upload, Mic, Search, Plus, Edit3, Trash2, Eye, X,
} from "lucide-react";
import VictoryPinGate from "@/components/victory/VictoryPinGate";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useVictoryKnowledgeBase, VictoryKBEntry, CATEGORIES } from "@/hooks/useVictoryKnowledgeBase";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function VictoryKnowledgeBase() {
  const { entries, isLoading, addEntry, deleteEntry, updateEntry } = useVictoryKnowledgeBase();
  const [activeTab, setActiveTab] = useState("library");
  const [recordIdea, setRecordIdea] = useState("");

  // Upload form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("life_context");
  const [tags, setTags] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Search / filter
  const [searchQuery, setSearchQuery] = useState("");

  // Edit state
  const [editingEntry, setEditingEntry] = useState<VictoryKBEntry | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editTags, setEditTags] = useState("");

  // View state
  const [viewingEntry, setViewingEntry] = useState<VictoryKBEntry | null>(null);

  const categoryLabel = (val: string) => CATEGORIES.find(c => c.value === val)?.label || val;

  const filtered = entries.filter(e => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.title.toLowerCase().includes(q) ||
      (e.content || "").toLowerCase().includes(q) ||
      e.tags?.some(t => t.toLowerCase().includes(q)) ||
      categoryLabel(e.category).toLowerCase().includes(q)
    );
  });

  const resetForm = () => {
    setTitle(""); setContent(""); setCategory("life_context"); setTags("");
  };

  const extractTextFromDocx = async (file: File): Promise<string> => {
    const JSZip = (await import("jszip")).default;
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    const documentXml = await zip.file("word/document.xml")?.async("string");
    if (!documentXml) throw new Error("Invalid DOCX file");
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
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const rawText = new TextDecoder("latin1").decode(bytes);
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
        const raw = await file.text();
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
      setActiveTab("upload");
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
        category,
        tags: tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : [],
      });
      resetForm();
      setActiveTab("library");
    } catch {
      // handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEdit = (entry: VictoryKBEntry) => {
    setEditingEntry(entry);
    setEditTitle(entry.title);
    setEditContent(entry.content || "");
    setEditCategory(entry.category);
    setEditTags((entry.tags || []).join(", "));
  };

  const handleUpdate = async () => {
    if (!editingEntry) return;
    try {
      await updateEntry.mutateAsync({
        id: editingEntry.id,
        title: editTitle.trim(),
        content: editContent.trim(),
        category: editCategory,
        tags: editTags ? editTags.split(",").map(t => t.trim()).filter(Boolean) : [],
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

  return (
    <VictoryPinGate>
      <div className="max-w-[1200px] mx-auto space-y-8 px-4 py-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Knowledge Base
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Personal context that helps the Victory Assistant know you deeply.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-muted/50 h-11">
            <TabsTrigger value="library" className="gap-1.5 data-[state=active]:bg-background">
              <FileText className="h-4 w-4" /> My Library
            </TabsTrigger>
            <TabsTrigger value="upload" className="gap-1.5 data-[state=active]:bg-background">
              <Upload className="h-4 w-4" /> Upload
            </TabsTrigger>
            <TabsTrigger value="record" className="gap-1.5 data-[state=active]:bg-background">
              <Mic className="h-4 w-4" /> Record
            </TabsTrigger>
          </TabsList>

          {/* ====== RECORD TAB ====== */}
          <TabsContent value="record" className="mt-6 -mx-4 md:-mx-6">
            <HeroPromptScene
              headline={<>Share something <em className="text-accent not-italic font-bold italic">about you</em></>}
              subtitle="Speak or type something personal — your testimony, struggles, background. It saves directly to your library."
              className="min-h-[400px] rounded-2xl"
            >
              <PremiumPromptInput
                saveTarget="victory"
                value={recordIdea}
                onChange={setRecordIdea}
                onSubmit={() => {
                  if (recordIdea.trim()) {
                    addEntry.mutate({
                      title: "Voice Entry — " + new Date().toLocaleDateString(),
                      content: recordIdea,
                      category: "life_context",
                      tags: [],
                    });
                    setRecordIdea("");
                  }
                }}
                placeholder="Speak or type something about yourself…"
                showMic={true}
              />
            </HeroPromptScene>
          </TabsContent>

          {/* ====== LIBRARY TAB ====== */}
          <TabsContent value="library" className="mt-6 space-y-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title, content, tags, or category..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-9 h-11"
                />
              </div>
              <Button onClick={() => setActiveTab("upload")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 h-11">
                <Plus className="h-4 w-4" /> Add Entry
              </Button>
            </div>

            <p className="text-sm text-muted-foreground">
              {filtered.length} entr{filtered.length !== 1 ? "ies" : "y"} in your library
            </p>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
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
                    ? "Add personal context — testimony, family, struggles, strengths — so the Victory Assistant can know you."
                    : "Try adjusting your search terms."}
                </p>
                {entries.length === 0 && (
                  <Button onClick={() => setActiveTab("upload")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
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
                          <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full dark:bg-primary/20">
                            {categoryLabel(entry.category)}
                          </span>
                          {entry.content && <span>{entry.content.split(/\s+/).length.toLocaleString()} words</span>}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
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
          <TabsContent value="upload" className="mt-6 space-y-6">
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
                Upload a journal, testimony, notes, or any document about your personal life and journey.
              </p>
              <p className="text-xs text-muted-foreground">Or paste your content directly below.</p>
            </div>

            {/* Form */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-display text-lg font-semibold text-foreground">
                Entry Details
              </h3>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., My testimony, Family background" className="h-11" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Category</label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Tags (optional)</label>
                <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g., Childhood, Marriage, Breakthrough (comma-separated)" className="h-11" />
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Content *</label>
                <Textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="Share what you want the Victory Assistant to know about you — testimony, struggles, family dynamics, victories…"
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
                {isSubmitting ? "Saving..." : <><Plus className="h-4 w-4" /> Save to Knowledge Base</>}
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
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                    {categoryLabel(viewingEntry.category)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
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
              <div>
                <label className="text-sm font-medium mb-1.5 block">Category</label>
                <Select value={editCategory} onValueChange={setEditCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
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
    </VictoryPinGate>
  );
}
