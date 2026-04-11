import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { triggerEmbedding } from "@/hooks/useEmbeddings";
import { Brain, Plus, Pencil, Trash2, Save, X, ChevronDown, ChevronUp } from "lucide-react";
import VictoryPinGate from "@/components/victory/VictoryPinGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";

const CATEGORIES = [
  { value: "personal_background", label: "Personal Background" },
  { value: "family", label: "Family" },
  { value: "ministry_context", label: "Ministry Context" },
  { value: "testimony", label: "Testimony" },
  { value: "struggle_history", label: "Struggle History" },
  { value: "life_context", label: "Life Context" },
  { value: "relationship", label: "Relationships" },
  { value: "goal", label: "Goals & Vision" },
  { value: "trigger", label: "Known Triggers" },
  { value: "strength", label: "Strengths & Gifts" },
  { value: "spiritual_journey", label: "Spiritual Journey" },
  { value: "values", label: "Core Values & Beliefs" },
  { value: "health", label: "Health & Wellness" },
  { value: "career", label: "Career & Calling" },
];

interface KBEntry {
  id: string; category: string; title: string; content: string; tags: string[]; created_at: string; updated_at: string;
}

export default function VictoryKnowledgeBase() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [quickInput, setQuickInput] = useState("");

  // Form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("life_context");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["victory-kb", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("victory_knowledge_base").select("*").order("updated_at", { ascending: false });
      if (error) throw error;
      return data as KBEntry[];
    },
    enabled: !!user,
  });

  const createEntry = useMutation({
    mutationFn: async (entry: { title: string; content: string; category: string; tags: string[] }) => {
      const { data, error } = await supabase.from("victory_knowledge_base").insert({ user_id: user!.id, ...entry }).select().single();
      if (error) throw error;
      triggerEmbedding("victory_knowledge_base", data.id, `${entry.title}\n\n${entry.content}`);
      return data;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["victory-kb"] }); resetForm(); toast.success("Entry added"); },
    onError: (e: any) => toast.error(e.message),
  });

  const updateEntry = useMutation({
    mutationFn: async (entry: { id: string; title: string; content: string; category: string; tags: string[] }) => {
      const { id, ...updates } = entry;
      const { error } = await supabase.from("victory_knowledge_base").update(updates).eq("id", id);
      if (error) throw error;
      triggerEmbedding("victory_knowledge_base", id, `${entry.title}\n\n${entry.content}`);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["victory-kb"] }); resetForm(); toast.success("Entry updated"); },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("victory_knowledge_base").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["victory-kb"] }); toast.success("Entry removed"); },
    onError: (e: any) => toast.error(e.message),
  });

  const resetForm = () => { setTitle(""); setContent(""); setCategory("life_context"); setTags([]); setTagInput(""); setShowForm(false); setEditingId(null); };

  const startEdit = (entry: KBEntry) => { setTitle(entry.title); setContent(entry.content); setCategory(entry.category); setTags(entry.tags || []); setEditingId(entry.id); setShowForm(true); };

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) { toast.error("Title and content are required"); return; }
    if (editingId) updateEntry.mutate({ id: editingId, title, content, category, tags });
    else createEntry.mutate({ title, content, category, tags });
  };

  const handleQuickAdd = () => {
    if (!quickInput.trim()) return;
    setTitle("Quick entry");
    setContent(quickInput);
    createEntry.mutate({ title: "Quick entry", content: quickInput, category: "life_context", tags: [] });
    setQuickInput("");
  };

  const addTag = () => { const tag = tagInput.trim().toLowerCase(); if (tag && !tags.includes(tag)) { setTags([...tags, tag]); setTagInput(""); } };

  const filtered = filterCategory === "all" ? entries : entries.filter(e => e.category === filterCategory);
  const categoryLabel = (val: string) => CATEGORIES.find(c => c.value === val)?.label || val;

  return (
    <div className="space-y-0">
      {/* ─── HERO PROMPT ─── */}
      <HeroPromptScene
        headline={<>My Life <span className="text-accent">Context</span></>}
        subtitle="The more the Victory Assistant knows about you, the more personal your guidance becomes."
        className="min-h-[420px] rounded-b-[2rem]"
      >
        <PremiumPromptInput
          saveTarget="victory"
          value={quickInput}
          onChange={setQuickInput}
          onSubmit={handleQuickAdd}
          placeholder="Speak or type something about yourself…"
          isLoading={createEntry.isPending}
          showMic={true}
        />
      </HeroPromptScene>

      <VictoryPinGate>
        <div className="max-w-[900px] mx-auto space-y-6 px-4 pt-8 pb-12">
          {/* Stats + filter + add button */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-warm-white/40">
              <span>{entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
              {entries.length > 0 && (
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[180px] h-8 text-xs bg-charcoal-black/60 border-accent/15 text-warm-white/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            </div>
            <Button onClick={() => { resetForm(); setShowForm(true); }}
              className="bg-charcoal-black text-warm-white border border-accent/20 hover:bg-accent/10 gap-2 shadow-[0_4px_16px_hsl(var(--gold)/0.15)]">
              <Plus className="h-4 w-4" /> Add Entry
            </Button>
          </div>

          {/* Add/Edit Form */}
          {showForm && (
            <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/20 p-6 space-y-4 animate-fade-in"
              style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
              <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
              <div className="relative flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-warm-white">{editingId ? "Edit Entry" : "Add Personal Context"}</h3>
                <Button variant="ghost" size="icon" onClick={resetForm} className="text-warm-white/40 hover:text-warm-white"><X className="h-4 w-4" /></Button>
              </div>
              <div className="relative grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-warm-white/60">Title</label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., My testimony, Family dynamics" className="bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-warm-white/60">Category</label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="bg-charcoal-black/60 border-accent/15 text-warm-white/70"><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="relative space-y-1.5">
                <label className="text-sm font-medium text-warm-white/60">Content</label>
                <Textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Share what you want the Victory Assistant to know…" rows={5}
                  className="bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25" />
              </div>
              <div className="relative space-y-1.5">
                <label className="text-sm font-medium text-warm-white/60">Tags <span className="text-warm-white/25">(optional)</span></label>
                <div className="flex gap-2">
                  <Input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                    placeholder="Add a tag and press Enter" className="flex-1 bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25" />
                  <Button variant="outline" size="sm" onClick={addTag} className="border-accent/20 text-warm-white/60">Add</Button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tags.map(tag => (
                      <Badge key={tag} variant="secondary" className="cursor-pointer bg-accent/15 text-accent border-accent/20" onClick={() => setTags(tags.filter(t => t !== tag))}>{tag} ×</Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="relative flex gap-2 pt-2">
                <Button onClick={handleSubmit} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2"><Save className="h-4 w-4" /> {editingId ? "Update" : "Save"}</Button>
                <Button variant="outline" onClick={resetForm} className="border-accent/20 text-warm-white/60">Cancel</Button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!isLoading && entries.length === 0 && !showForm && (
            <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-12 text-center"
              style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12)" }}>
              <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
              <div className="relative">
                <div className="mx-auto h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
                  <Brain className="h-8 w-8 text-accent/60" />
                </div>
                <h3 className="font-display text-lg font-semibold text-warm-white mb-2">Start building your personal context</h3>
                <p className="text-warm-white/40 text-sm max-w-md mx-auto">
                  Add entries about your life — testimony, family, ministry, struggles. Use the prompt above to speak or type.
                </p>
                <div className="flex flex-wrap justify-center gap-2 text-xs mt-4">
                  {["Your testimony", "Family dynamics", "Ministry calling", "Known triggers", "Past victories", "Core values"].map(s => (
                    <span key={s} className="px-3 py-1.5 rounded-full bg-accent/5 border border-accent/15 text-warm-white/40">{s}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Entries list */}
          {filtered.map((entry, i) => {
            const isGold = i % 2 !== 0;
            return (
              <div key={entry.id}
                className={cn(
                  "relative overflow-hidden rounded-[1.75rem] border transition-all duration-300",
                  isGold ? "luxury-gradient border-charcoal-black/85 text-charcoal-black" : "bg-charcoal-black border-accent/20 text-warm-white"
                )}
                style={{
                  boxShadow: isGold
                    ? "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                    : "0 16px 40px -20px hsl(var(--gold) / 0.15), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                }}
              >
                <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
                <button
                  className="relative w-full p-5 flex items-center justify-between text-left hover:opacity-90 transition-opacity"
                  onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={cn("text-[10px] px-2 py-0.5 rounded-full border shrink-0", isGold ? "border-charcoal-black/15 text-charcoal-black/60" : "border-accent/20 text-accent/70")}>{categoryLabel(entry.category)}</span>
                    <span className="font-medium text-sm truncate">{entry.title}</span>
                  </div>
                  {expandedId === entry.id ? <ChevronUp className="h-4 w-4 shrink-0 opacity-50" /> : <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />}
                </button>

                {expandedId === entry.id && (
                  <div className="relative px-5 pb-5 space-y-3 animate-fade-in">
                    <p className={cn("text-sm whitespace-pre-wrap leading-relaxed", isGold ? "text-charcoal-black/70" : "text-warm-white/60")}>{entry.content}</p>
                    {entry.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {entry.tags.map(tag => (
                          <span key={tag} className={cn("text-[10px] px-2 py-0.5 rounded-full border", isGold ? "border-charcoal-black/15 text-charcoal-black/50" : "border-accent/15 text-accent/60")}>{tag}</span>
                        ))}
                      </div>
                    )}
                    <div className={cn("flex items-center gap-2 pt-2 border-t", isGold ? "border-charcoal-black/10" : "border-warm-white/5")}>
                      <Button variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => startEdit(entry)}>
                        <Pencil className="h-3 w-3" /> Edit
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-destructive hover:text-destructive"
                        onClick={() => { if (confirm("Remove this entry?")) deleteEntry.mutate(entry.id); }}>
                        <Trash2 className="h-3 w-3" /> Delete
                      </Button>
                      <span className={cn("ml-auto text-xs", isGold ? "text-charcoal-black/35" : "text-warm-white/25")}>
                        Updated {new Date(entry.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </VictoryPinGate>
    </div>
  );
}
