import { useState } from "react";
import {
  Brain, Upload, FileText, Mic2, Search, Filter, Calendar,
  BookOpen, Tag, ChevronDown, Plus, ArrowUpRight, Sparkles,
  TrendingUp, Edit3, BarChart3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sermonUploads, voiceProfile } from "@/data/mockData";
import { cn } from "@/lib/utils";

const allTopics = [...new Set(sermonUploads.flatMap(s => s.topics))];
const allSeries = [...new Set(sermonUploads.map(s => s.series).filter(Boolean))];

export default function KnowledgeBase() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTopic, setFilterTopic] = useState("all");
  const [filterSeries, setFilterSeries] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "title">("date");

  const filtered = sermonUploads
    .filter(s => {
      const matchSearch = searchQuery === "" ||
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.scripture.some(sc => sc.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchTopic = filterTopic === "all" || s.topics.includes(filterTopic);
      const matchSeries = filterSeries === "all" || s.series === filterSeries;
      return matchSearch && matchTopic && matchSeries;
    })
    .sort((a, b) => sortBy === "date"
      ? new Date(b.date).getTime() - new Date(a.date).getTime()
      : a.title.localeCompare(b.title)
    );

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
          Preacher Voice System
        </h1>
        <p className="text-muted-foreground mt-1.5 text-base">
          Upload your sermons. Train your voice. Generate messages that sound like you.
        </p>
      </div>

      <Tabs defaultValue="voice" className="w-full">
        <TabsList className="bg-muted/50 h-11">
          <TabsTrigger value="voice" className="gap-1.5 data-[state=active]:bg-background">
            <Mic2 className="h-4 w-4" /> Your Voice
          </TabsTrigger>
          <TabsTrigger value="uploads" className="gap-1.5 data-[state=active]:bg-background">
            <FileText className="h-4 w-4" /> Sermon Library
          </TabsTrigger>
          <TabsTrigger value="upload-new" className="gap-1.5 data-[state=active]:bg-background">
            <Upload className="h-4 w-4" /> Upload
          </TabsTrigger>
        </TabsList>

        {/* ====== VOICE PROFILE TAB ====== */}
        <TabsContent value="voice" className="mt-6 space-y-6">
          {/* Confidence Banner */}
          <div className="glass-card p-6 md:p-8 border-l-4 border-l-accent">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">Your Preaching Voice</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Based on {voiceProfile.totalUploads} uploaded sermons · {voiceProfile.totalWords.toLocaleString()} words analyzed
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Confidence</p>
                  <p className="text-2xl font-bold text-foreground">{voiceProfile.confidence}%</p>
                </div>
                <div className={cn(
                  "h-12 w-12 rounded-full flex items-center justify-center text-sm font-bold",
                  voiceProfile.confidence >= 75 ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                  voiceProfile.confidence >= 40 ? "bg-accent/15 text-accent" :
                  "bg-muted text-muted-foreground"
                )}>
                  {voiceProfile.level.split("-")[0]}
                </div>
              </div>
            </div>
            <Progress value={voiceProfile.confidence} className="h-2.5 mb-2" />
            <p className="text-xs text-muted-foreground">
              {voiceProfile.confidence < 50
                ? "Upload more sermons to improve accuracy. We recommend at least 10."
                : voiceProfile.confidence < 85
                ? "Good foundation! Upload 3-5 more sermons for high-confidence voice matching."
                : "Excellent! Your voice profile is well-trained."
              }
            </p>
          </div>

          {/* Voice Summary */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="h-5 w-5 text-accent" />
              <h3 className="font-display text-lg font-semibold">Voice Summary</h3>
            </div>
            <p className="text-foreground leading-relaxed text-sm">
              {voiceProfile.summary}
            </p>
          </div>

          {/* Profile Details Grid */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Tone Distribution */}
            <div className="glass-card p-5">
              <h4 className="text-[10px] uppercase tracking-[0.15em] font-semibold text-muted-foreground mb-4">
                Tone Distribution
              </h4>
              <div className="space-y-3">
                {voiceProfile.tones.map(t => (
                  <div key={t.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{t.name}</span>
                      <span className="text-xs text-muted-foreground">{t.percentage}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all"
                        style={{ width: `${t.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Style Traits */}
            <div className="glass-card p-5">
              <h4 className="text-[10px] uppercase tracking-[0.15em] font-semibold text-muted-foreground mb-4">
                Style Traits
              </h4>
              <div className="flex flex-wrap gap-2">
                {voiceProfile.styleTraits.map(trait => (
                  <span key={trait} className="px-3 py-1.5 rounded-full text-sm border border-border text-foreground bg-muted/30">
                    {trait}
                  </span>
                ))}
              </div>
            </div>

            {/* Common Themes */}
            <div className="glass-card p-5">
              <h4 className="text-[10px] uppercase tracking-[0.15em] font-semibold text-muted-foreground mb-4">
                Common Themes
              </h4>
              <div className="flex flex-wrap gap-2">
                {voiceProfile.commonThemes.map(theme => (
                  <span key={theme} className="px-3 py-1.5 rounded-full text-sm bg-accent/10 text-accent border border-accent/20">
                    {theme}
                  </span>
                ))}
              </div>
            </div>

            {/* Favorite Scriptures */}
            <div className="glass-card p-5">
              <h4 className="text-[10px] uppercase tracking-[0.15em] font-semibold text-muted-foreground mb-4">
                Favorite Scripture Patterns
              </h4>
              <div className="space-y-2">
                {voiceProfile.favoriteScriptures.map(ref => (
                  <div key={ref} className="flex items-center gap-2.5">
                    <BookOpen className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span className="text-sm text-foreground">{ref}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Improve Accuracy CTA */}
          <div className="glass-card p-6 bg-primary/5 border-primary/10 text-center">
            <Sparkles className="h-6 w-6 text-accent mx-auto mb-2" />
            <h3 className="font-display text-lg font-semibold text-foreground mb-1">
              Improve Voice Accuracy
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
              The more sermons you upload, the better this system can help you create messages that match your unique preaching voice and cadence.
            </p>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
              <Upload className="h-4 w-4" /> Upload More Sermons
            </Button>
          </div>
        </TabsContent>

        {/* ====== SERMON LIBRARY TAB ====== */}
        <TabsContent value="uploads" className="mt-6 space-y-5">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search sermons by title or scripture..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-11"
              />
            </div>
            <Select value={filterTopic} onValueChange={setFilterTopic}>
              <SelectTrigger className="w-full sm:w-[160px] h-11">
                <Tag className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Topic" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Topics</SelectItem>
                {allTopics.map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterSeries} onValueChange={setFilterSeries}>
              <SelectTrigger className="w-full sm:w-[160px] h-11">
                <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Series" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Series</SelectItem>
                {allSeries.map(s => (
                  <SelectItem key={s!} value={s!}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as "date" | "title")}>
              <SelectTrigger className="w-full sm:w-[140px] h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Newest First</SelectItem>
                <SelectItem value="title">A → Z</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Stats bar */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{filtered.length} sermon{filtered.length !== 1 ? "s" : ""}</span>
            <span className="text-border">·</span>
            <span>{voiceProfile.totalWords.toLocaleString()} total words</span>
          </div>

          {/* Sermon entries */}
          <div className="space-y-3">
            {filtered.map(s => (
              <div key={s.id} className="glass-card p-5 hover:shadow-sm transition-shadow group">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <h3 className="font-display text-base font-semibold text-foreground truncate">
                        {s.title}
                      </h3>
                      <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">
                        {s.type}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(s.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                      <span>{s.wordCount.toLocaleString()} words</span>
                      <span>Tone: {s.tone}</span>
                      <span>Audience: {s.audience}</span>
                      {s.series && <span>Series: {s.series}</span>}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {s.scripture.map(sc => (
                        <span key={sc} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full dark:bg-primary/20">
                          {sc}
                        </span>
                      ))}
                      {s.topics.map(t => (
                        <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* ====== UPLOAD TAB ====== */}
        <TabsContent value="upload-new" className="mt-6 space-y-6">
          {/* Upload area */}
          <div className="glass-card p-10 border-2 border-dashed border-accent/30 text-center rounded-2xl">
            <div className="h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
              <Upload className="h-8 w-8 text-accent" />
            </div>
            <h2 className="font-display text-xl font-bold text-foreground mb-2">
              Upload Past Sermons to Train Your Voice
            </h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
              Drag & drop transcripts, manuscripts, outlines, or notes. The more you upload, the more accurately the system can match your unique preaching style.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 px-6">
                <Plus className="h-4 w-4" /> Browse Files
              </Button>
              <p className="text-xs text-muted-foreground">.txt, .pdf, .doc, .docx accepted</p>
            </div>
          </div>

          {/* What happens after upload */}
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon: FileText, title: "Content Analysis", desc: "Your sermon structure, vocabulary, and flow patterns are studied for consistency." },
              { icon: Brain, title: "Style Learning", desc: "The system identifies your tone, cadence, scripture usage, and rhetorical style." },
              { icon: Mic2, title: "Voice Matching", desc: "Future sermon drafts are crafted to mirror your unique preaching voice." },
            ].map(item => (
              <div key={item.title} className="glass-card p-5 text-center">
                <item.icon className="h-6 w-6 text-accent mx-auto mb-2.5" />
                <h4 className="font-semibold text-foreground text-sm mb-1">{item.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Metadata form placeholder */}
          <div className="glass-card p-6">
            <h3 className="font-display text-lg font-semibold text-foreground mb-4">
              Add Sermon Details
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Sermon Title</label>
                <Input placeholder="e.g., Faith in the Fire" className="h-11" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Date Preached</label>
                <Input type="date" className="h-11" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Scripture References</label>
                <Input placeholder="e.g., Daniel 3:16-18" className="h-11" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Series (optional)</label>
                <Input placeholder="e.g., Furnace Series" className="h-11" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Tone</label>
                <Select>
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
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Audience</label>
                <Select>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Select audience" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="youth">Youth</SelectItem>
                    <SelectItem value="leaders">Leaders</SelectItem>
                    <SelectItem value="new-converts">New Converts</SelectItem>
                    <SelectItem value="evangelistic">Evangelistic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4">
              <label className="text-sm font-medium text-foreground mb-1.5 block">Topic Tags</label>
              <Input placeholder="e.g., Faith, Perseverance, Trust (comma-separated)" className="h-11" />
            </div>
            <Button className="mt-5 bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
              <Plus className="h-4 w-4" /> Save Sermon Entry
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
