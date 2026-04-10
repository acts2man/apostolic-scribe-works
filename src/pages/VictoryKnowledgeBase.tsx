import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { triggerEmbedding } from "@/hooks/useEmbeddings";
import { Brain, Plus, Pencil, Trash2, Save, X, ChevronDown, ChevronUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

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
  id: string;
  category: string;
  title: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export default function VictoryKnowledgeBase() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("all");

  // Form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("life_context");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["victory-kb", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as KBEntry[];
    },
    enabled: !!user,
  });

  const createEntry = useMutation({
    mutationFn: async (entry: { title: string; content: string; category: string; tags: string[] }) => {
      const { data, error } = await supabase.from("victory_knowledge_base").insert({
        user_id: user!.id,
        ...entry,
      }).select().single();
      if (error) throw error;
      // Trigger embedding in background
      triggerEmbedding("victory_knowledge_base", data.id, `${entry.title}\n\n${entry.content}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
      resetForm();
      toast.success("Entry added to your personal knowledge base");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateEntry = useMutation({
    mutationFn: async (entry: { id: string; title: string; content: string; category: string; tags: string[] }) => {
      const { id, ...updates } = entry;
      const { error } = await supabase.from("victory_knowledge_base").update(updates).eq("id", id);
      if (error) throw error;
      // Re-embed on update
      triggerEmbedding("victory_knowledge_base", id, `${entry.title}\n\n${entry.content}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
      resetForm();
      toast.success("Entry updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("victory_knowledge_base").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
      toast.success("Entry removed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resetForm = () => {
    setTitle("");
    setContent("");
    setCategory("life_context");
    setTags([]);
    setTagInput("");
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (entry: KBEntry) => {
    setTitle(entry.title);
    setContent(entry.content);
    setCategory(entry.category);
    setTags(entry.tags || []);
    setEditingId(entry.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required");
      return;
    }
    if (editingId) {
      updateEntry.mutate({ id: editingId, title, content, category, tags });
    } else {
      createEntry.mutate({ title, content, category, tags });
    }
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput("");
    }
  };

  const filtered = filterCategory === "all" ? entries : entries.filter(e => e.category === filterCategory);
  const categoryLabel = (val: string) => CATEGORIES.find(c => c.value === val)?.label || val;

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
            <Brain className="h-5 w-5 text-accent" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground tracking-tight">My Life Context</h1>
            <p className="text-muted-foreground text-sm leading-relaxed mt-1">
              The more the Victory Assistant knows about you — your background, family, struggles, testimony, goals — the more personal and accurate its guidance becomes. This is your private knowledge base.
            </p>
          </div>
        </div>
        <Button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 shrink-0"
        >
          <Plus className="h-4 w-4" /> Add Entry
        </Button>
      </div>

      {/* Entry count */}
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span>{entries.length} {entries.length === 1 ? "entry" : "entries"} in your personal knowledge base</span>
        {entries.length > 0 && (
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[180px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map(c => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="glass-card p-6 space-y-4 animate-fade-in border border-accent/20">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-foreground">
              {editingId ? "Edit Entry" : "Add Personal Context"}
            </h3>
            <Button variant="ghost" size="icon" onClick={resetForm}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Title</label>
              <Input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., My testimony, Family dynamics, Ministry calling"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Content</label>
            <Textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Share what you want the Victory Assistant to know about you. The more detail you provide, the more personalized your guidance becomes…"
              rows={6}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Tags <span className="text-muted-foreground font-normal">(optional)</span></label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                placeholder="Add a tag and press Enter"
                className="flex-1"
              />
              <Button variant="outline" size="sm" onClick={addTag}>Add</Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => setTags(tags.filter(t => t !== tag))}>
                    {tag} ×
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={handleSubmit} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
              <Save className="h-4 w-4" /> {editingId ? "Update" : "Save"}
            </Button>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && entries.length === 0 && !showForm && (
        <div className="glass-card p-12 text-center space-y-4">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center">
            <Upload className="h-8 w-8 text-accent/60" />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-foreground">Start building your personal context</h3>
            <p className="text-muted-foreground text-sm max-w-md mx-auto mt-2">
              Add entries about your life — your testimony, family, ministry, struggles, goals, triggers. The Victory Assistant uses this to give you deeply personal, scripture-grounded guidance.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
            {["Your testimony", "Family dynamics", "Ministry calling", "Known triggers", "Past victories", "Core values"].map(s => (
              <span key={s} className="px-3 py-1.5 rounded-full bg-muted/50 border border-border/50">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Entries list */}
      {filtered.map(entry => (
        <div key={entry.id} className="glass-card overflow-hidden">
          <button
            className="w-full p-4 flex items-center justify-between text-left hover:bg-muted/30 transition-colors"
            onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Badge variant="outline" className="shrink-0 text-xs">{categoryLabel(entry.category)}</Badge>
              <span className="font-medium text-foreground truncate">{entry.title}</span>
            </div>
            {expandedId === entry.id ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
          </button>

          {expandedId === entry.id && (
            <div className="px-4 pb-4 space-y-3 animate-fade-in">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{entry.content}</p>
              {entry.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {entry.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                <Button variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => startEdit(entry)}>
                  <Pencil className="h-3 w-3" /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-destructive hover:text-destructive"
                  onClick={() => { if (confirm("Remove this entry?")) deleteEntry.mutate(entry.id); }}
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </Button>
                <span className="ml-auto text-xs text-muted-foreground">
                  Updated {new Date(entry.updated_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
