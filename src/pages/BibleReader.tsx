import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Search, Bookmark, Highlighter, StickyNote, Columns, ChevronLeft, ChevronRight, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bibleBooks, sampleVerses, translations } from "@/data/mockData";
import ScriptureLinkingPanel from "@/components/apostolic/ScriptureLinkingPanel";

const highlightColors = ["bg-yellow-200/60", "bg-blue-200/60", "bg-green-200/60", "bg-pink-200/60", "bg-purple-200/60"];

export default function BibleReader() {
  const navigate = useNavigate();
  const [selectedBook, setSelectedBook] = useState("John");
  const [selectedChapter, setSelectedChapter] = useState(3);
  const [translation, setTranslation] = useState("KJV");
  const [highlights, setHighlights] = useState<Record<number, number>>({});
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [showSearch, setShowSearch] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [noteVerse, setNoteVerse] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [selectedVerseForInsight, setSelectedVerseForInsight] = useState<number | null>(null);

  const currentBook = bibleBooks.find((b) => b.name === selectedBook);
  const verseKey = `${selectedBook} ${selectedChapter}`;
  const verses = sampleVerses[verseKey] || sampleVerses["John 3"] || [];

  const toggleHighlight = (idx: number) => {
    setHighlights((prev) => {
      const next = { ...prev };
      if (idx in next) {
        const c = (next[idx] + 1) % (highlightColors.length + 1);
        if (c === highlightColors.length) delete next[idx];
        else next[idx] = c;
      } else {
        next[idx] = 0;
      }
      return next;
    });
  };

  const toggleBookmark = (idx: number) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  };

  const saveNote = (idx: number) => {
    if (noteText.trim()) {
      setNotes((prev) => ({ ...prev, [idx]: noteText }));
    }
    setNoteVerse(null);
    setNoteText("");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border bg-card/50">
        <Select value={selectedBook} onValueChange={(v) => { setSelectedBook(v); setSelectedChapter(1); }}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent className="max-h-60">
            {bibleBooks.map((b) => (
              <SelectItem key={b.name} value={b.name}>{b.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={String(selectedChapter)} onValueChange={(v) => setSelectedChapter(Number(v))}>
          <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
          <SelectContent className="max-h-60">
            {Array.from({ length: currentBook?.chapters || 1 }, (_, i) => (
              <SelectItem key={i + 1} value={String(i + 1)}>{i + 1}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={translation} onValueChange={setTranslation}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {translations.map((t) => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex-1" />

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 mr-1"
          onClick={() => navigate(`/sermons?start=scripture&scripture=${encodeURIComponent(`${selectedBook} ${selectedChapter}`)}`)}
        >
          <Mic className="h-3.5 w-3.5" /> Build Sermon From This
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setShowSearch(!showSearch)}>
          <Search className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setShowCompare(!showCompare)}>
          <Columns className="h-4 w-4" />
        </Button>
      </div>

      {showSearch && (
        <div className="p-3 border-b border-border bg-card/30">
          <Input placeholder="Search scriptures..." className="max-w-md" />
        </div>
      )}

      {/* Reader */}
      <div className={`flex-1 overflow-auto ${showCompare ? 'grid grid-cols-2 divide-x divide-border' : ''}`}>
        <div className="p-6 max-w-3xl mx-auto">
          <h2 className="font-display text-2xl font-bold text-foreground mb-1">
            {selectedBook} {selectedChapter}
          </h2>
          <p className="text-xs text-muted-foreground mb-6">{translation}</p>

          <div className="space-y-1">
            {verses.map((verse, idx) => (
              <div key={idx} className="group">
                <div
                  className={`inline rounded px-0.5 ${idx in highlights ? highlightColors[highlights[idx]] : ''}`}
                >
                  <span className="text-xs font-bold text-accent mr-1.5 select-none">{idx + 1}</span>
                  <span className="text-foreground leading-7 text-[15px]">{verse}</span>
                </div>
                {/* Actions */}
                <span className="inline-flex ml-2 opacity-0 group-hover:opacity-100 transition-opacity gap-0.5">
                  <button onClick={() => toggleHighlight(idx)} className="p-1 hover:bg-muted rounded" title="Highlight">
                    <Highlighter className="h-3 w-3 text-muted-foreground" />
                  </button>
                  <button onClick={() => toggleBookmark(idx)} className="p-1 hover:bg-muted rounded" title="Bookmark">
                    <Bookmark className={`h-3 w-3 ${bookmarks.has(idx) ? 'text-accent fill-accent' : 'text-muted-foreground'}`} />
                  </button>
                  <button onClick={() => { setNoteVerse(idx); setNoteText(notes[idx] || ""); }} className="p-1 hover:bg-muted rounded" title="Note">
                    <StickyNote className={`h-3 w-3 ${idx in notes ? 'text-accent' : 'text-muted-foreground'}`} />
                  </button>
                </span>
                {notes[idx] && noteVerse !== idx && (
                  <div className="ml-6 mt-1 mb-2 text-xs text-muted-foreground bg-accent/5 rounded px-2 py-1 border-l-2 border-accent/30">
                    {notes[idx]}
                  </div>
                )}
                {noteVerse === idx && (
                  <div className="ml-6 mt-2 mb-2 flex gap-2 items-center">
                    <Input
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Add a note..."
                      className="text-sm h-8 max-w-xs"
                      autoFocus
                    />
                    <Button size="sm" variant="ghost" onClick={() => saveNote(idx)} className="h-8 text-xs">Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setNoteVerse(null)} className="h-8 text-xs">Cancel</Button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Smart Scripture Linking */}
          <div className="mt-6">
            <ScriptureLinkingPanel scripture={`${selectedBook} ${selectedChapter}:${(selectedVerseForInsight ?? 0) + 1}`} />
            {/* Show known scripture insights for the chapter */}
            {selectedBook === "John" && selectedChapter === 3 && (
              <div className="mt-3">
                <ScriptureLinkingPanel scripture="John 3:5" />
              </div>
            )}
            {selectedBook === "Acts" && selectedChapter === 2 && (
              <div className="space-y-3 mt-3">
                <ScriptureLinkingPanel scripture="Acts 2:38" />
                <ScriptureLinkingPanel scripture="Acts 2:1-4" />
              </div>
            )}
          </div>

          {/* Chapter nav */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
            <Button
              variant="ghost"
              onClick={() => setSelectedChapter(Math.max(1, selectedChapter - 1))}
              disabled={selectedChapter <= 1}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <span className="text-sm text-muted-foreground">Chapter {selectedChapter}</span>
            <Button
              variant="ghost"
              onClick={() => setSelectedChapter(Math.min(currentBook?.chapters || 1, selectedChapter + 1))}
              disabled={selectedChapter >= (currentBook?.chapters || 1)}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>

        {showCompare && (
          <div className="p-6 max-w-3xl">
            <h2 className="font-display text-2xl font-bold text-foreground mb-1">
              {selectedBook} {selectedChapter}
            </h2>
            <p className="text-xs text-muted-foreground mb-6">NKJV (Comparison)</p>
            <div className="space-y-1">
              {verses.map((verse, idx) => (
                <p key={idx} className="text-foreground leading-7 text-[15px]">
                  <span className="text-xs font-bold text-accent mr-1.5">{idx + 1}</span>
                  {verse}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
