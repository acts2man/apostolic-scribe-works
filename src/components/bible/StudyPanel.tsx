import { useState } from "react";
import { BookOpen, StickyNote, Link2, MessageSquare, Languages, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CROSS_REFERENCES } from "@/services/bibleApi";

interface StudyPanelProps {
  book: string;
  chapter: number;
  selectedVerse: number | null;
  notes: Record<string, string>;
  onSaveNote: (key: string, text: string) => void;
  onClose: () => void;
  onNavigateRef?: (ref: string) => void;
}

export default function StudyPanel({
  book, chapter, selectedVerse, notes, onSaveNote, onClose, onNavigateRef,
}: StudyPanelProps) {
  const [noteText, setNoteText] = useState("");
  const [activeTab, setActiveTab] = useState("crossref");

  const verseRef = selectedVerse !== null ? `${book} ${chapter}:${selectedVerse}` : null;

  // Find cross-references for selected verse or chapter
  const crossRefs = verseRef ? CROSS_REFERENCES[verseRef] || [] : [];
  // Also check broader references
  const chapterRefs = Object.entries(CROSS_REFERENCES)
    .filter(([key]) => key.startsWith(`${book} ${chapter}:`))
    .flatMap(([key, refs]) => refs.map(r => ({ ...r, source: key })));

  const noteKey = verseRef || `${book} ${chapter}`;
  const existingNote = notes[noteKey] || "";

  const handleSaveNote = () => {
    onSaveNote(noteKey, noteText || existingNote);
    setNoteText("");
  };

  return (
    <div className="h-full flex flex-col bg-card border-l border-border animate-slide-in-right">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h3 className="font-display text-sm font-semibold text-foreground">
          Study Panel
        </h3>
        <div className="flex items-center gap-2">
          {verseRef && (
            <span className="text-xs bg-accent/15 text-accent px-2 py-0.5 rounded-full font-medium">
              {verseRef}
            </span>
          )}
          <button onClick={onClose} className="p-1 hover:bg-muted rounded transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="mx-3 mt-3 bg-muted/50">
          <TabsTrigger value="crossref" className="text-xs gap-1">
            <Link2 className="h-3 w-3" /> Cross-Ref
          </TabsTrigger>
          <TabsTrigger value="notes" className="text-xs gap-1">
            <StickyNote className="h-3 w-3" /> Notes
          </TabsTrigger>
          <TabsTrigger value="commentary" className="text-xs gap-1">
            <MessageSquare className="h-3 w-3" /> Commentary
          </TabsTrigger>
          <TabsTrigger value="original" className="text-xs gap-1">
            <Languages className="h-3 w-3" /> Greek/Heb
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-auto p-3">
          <TabsContent value="crossref" className="mt-0 space-y-3">
            {crossRefs.length > 0 ? (
              <>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Related Scriptures for {verseRef}
                </p>
                {crossRefs.map((cr, i) => (
                  <button
                    key={i}
                    onClick={() => onNavigateRef?.(cr.ref)}
                    className="w-full text-left glass-card p-3 hover:border-accent/30 transition-colors"
                  >
                    <span className="text-xs font-semibold text-accent">{cr.ref}</span>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed italic">
                      "{cr.text}"
                    </p>
                  </button>
                ))}
              </>
            ) : chapterRefs.length > 0 ? (
              <>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Cross-references in {book} {chapter}
                </p>
                {chapterRefs.slice(0, 8).map((cr, i) => (
                  <button
                    key={i}
                    onClick={() => onNavigateRef?.(cr.ref)}
                    className="w-full text-left glass-card p-3 hover:border-accent/30 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] text-muted-foreground">{cr.source} →</span>
                      <span className="text-xs font-semibold text-accent">{cr.ref}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed italic">
                      "{cr.text}"
                    </p>
                  </button>
                ))}
              </>
            ) : (
              <div className="text-center py-8 space-y-2">
                <Link2 className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                <p className="text-sm text-muted-foreground">
                  {selectedVerse ? "No cross-references found for this verse" : "Select a verse to see cross-references"}
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="notes" className="mt-0 space-y-3">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              {verseRef ? `Note for ${verseRef}` : `Chapter Notes — ${book} ${chapter}`}
            </p>
            {existingNote && (
              <div className="glass-card p-3 border-l-2 border-accent/30">
                <p className="text-sm text-foreground leading-relaxed">{existingNote}</p>
              </div>
            )}
            <div className="space-y-2">
              <Input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add a note..."
                className="text-sm"
              />
              <Button
                size="sm"
                onClick={handleSaveNote}
                disabled={!noteText.trim()}
                className="bg-accent text-accent-foreground hover:bg-accent/90 w-full"
              >
                Save Note
              </Button>
            </div>

            {/* All notes for this chapter */}
            {Object.entries(notes)
              .filter(([key]) => key.startsWith(`${book} ${chapter}`))
              .map(([key, text]) => (
                <div key={key} className="glass-card p-3 space-y-1">
                  <span className="text-[10px] font-semibold text-accent uppercase">{key}</span>
                  <p className="text-xs text-foreground leading-relaxed">{text}</p>
                </div>
              ))}
          </TabsContent>

          <TabsContent value="commentary" className="mt-0">
            <div className="text-center py-10 space-y-3">
              <MessageSquare className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <h4 className="font-display text-sm font-semibold text-foreground">Commentary</h4>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[200px] mx-auto">
                Commentary integration coming soon. Study notes and Apostolic perspectives will appear here.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="original" className="mt-0">
            <div className="text-center py-10 space-y-3">
              <Languages className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <h4 className="font-display text-sm font-semibold text-foreground">Greek / Hebrew</h4>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[200px] mx-auto">
                Original language study tools coming soon. Word definitions and morphology will appear here.
              </p>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
