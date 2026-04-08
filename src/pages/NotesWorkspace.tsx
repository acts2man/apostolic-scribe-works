import { FileText, Plus, FolderOpen, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const notes = [
  { id: "1", title: "Acts 2:38 Study Notes", folder: "Doctrine", tags: ["Baptism", "Salvation"], updated: "2026-04-06", preview: "Key insight: The command to repent and be baptized..." },
  { id: "2", title: "Faith in the Fire - Sermon Draft", folder: "Sermons", tags: ["Faith", "Daniel"], updated: "2026-04-05", preview: "Opening: Three Hebrew boys stood before the king..." },
  { id: "3", title: "Youth Camp Planning", folder: "Ministry", tags: ["Youth", "Planning"], updated: "2026-04-02", preview: "Theme: Identity in Christ. Sessions: 4 main teachings..." },
];

const folders = ["All Notes", "Doctrine", "Sermons", "Ministry", "Personal"];

export default function NotesWorkspace() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
            <FileText className="h-7 w-7 text-accent" /> Notes & Workspace
          </h1>
          <p className="text-muted-foreground mt-1">Your ministry notes, outlines, and drafts.</p>
        </div>
        <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-1" /> New Note
        </Button>
      </div>

      <Tabs defaultValue="outline">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="outline">Outline Mode</TabsTrigger>
          <TabsTrigger value="manuscript">Manuscript Mode</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Folders */}
        <div className="space-y-1">
          {folders.map((f) => (
            <button key={f} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-muted/50 flex items-center gap-2 text-foreground">
              <FolderOpen className="h-4 w-4 text-muted-foreground" /> {f}
            </button>
          ))}
        </div>

        {/* Notes list */}
        <div className="lg:col-span-3 space-y-3">
          {notes.map((note) => (
            <div key={note.id} className="glass-card p-5 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-foreground">{note.title}</h3>
                <span className="text-xs text-muted-foreground">{note.updated}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{note.preview}</p>
              <div className="flex items-center gap-2 mt-3">
                <FolderOpen className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{note.folder}</span>
                <span className="text-muted-foreground">·</span>
                {note.tags.map((t) => (
                  <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{t}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
