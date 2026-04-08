import { Brain, Upload, FileText, BarChart3, Mic2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const uploads = [
  { title: "Sunday Morning - The Power of Prayer", date: "2026-03-15", series: "Prayer Series", topics: ["Prayer", "Faith"], type: "Transcript" },
  { title: "Revival Night - Acts 2:38", date: "2026-02-20", series: "Foundations", topics: ["Salvation", "Baptism"], type: "Notes" },
  { title: "Youth Camp - Identity in Christ", date: "2026-01-10", series: "Youth", topics: ["Identity", "Youth"], type: "Transcript" },
];

export default function KnowledgeBase() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Brain className="h-7 w-7 text-accent" /> Preacher Knowledge Base
        </h1>
        <p className="text-muted-foreground mt-1">Upload sermons and build your AI voice profile.</p>
      </div>

      {/* Upload area */}
      <div className="glass-card p-8 border-2 border-dashed border-accent/30 text-center">
        <Upload className="h-10 w-10 text-accent mx-auto mb-3" />
        <h3 className="font-display text-lg font-semibold text-foreground mb-1">Upload Sermon Content</h3>
        <p className="text-sm text-muted-foreground mb-4">Drag & drop transcripts, PDFs, or text files</p>
        <Button variant="outline">Browse Files</Button>
      </div>

      {/* Voice Profile Card */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Mic2 className="h-5 w-5 text-accent" />
          <h3 className="font-display text-lg font-semibold">AI Voice Profile</h3>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Sermons Uploaded</p>
            <p className="text-2xl font-bold text-foreground">3</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Confidence Level</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="h-2 flex-1 bg-muted rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-accent rounded-full" />
              </div>
              <span className="text-sm font-semibold text-foreground">33%</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Upload 7+ sermons for best results</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Detected Style</p>
            <p className="text-sm font-medium text-foreground mt-1">Passionate, narrative-driven, scripture-heavy</p>
          </div>
        </div>
      </div>

      {/* Uploaded Content */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground mb-3">Your Sermon Library</h3>
        <div className="space-y-3">
          {uploads.map((u, i) => (
            <div key={i} className="glass-card p-4 flex items-center gap-4">
              <FileText className="h-5 w-5 text-accent shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground text-sm truncate">{u.title}</p>
                <p className="text-xs text-muted-foreground">{u.date} · {u.series} · {u.type}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                {u.topics.map((t) => (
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
