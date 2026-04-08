import { Link } from "react-router-dom";
import { BookOpen, PenTool, Library, Lightbulb, Flame, BookMarked, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sermonDrafts } from "@/data/mockData";

const quickActions = [
  { title: "Read Bible", desc: "Continue where you left off", icon: BookOpen, to: "/bible", color: "bg-accent/10 text-accent" },
  { title: "New Sermon", desc: "Start a new message", icon: PenTool, to: "/sermons", color: "bg-primary/10 text-primary" },
  { title: "Browse Library", desc: "Apostolic resources", icon: Library, to: "/library", color: "bg-accent/10 text-accent" },
  { title: "Get Ideas", desc: "Topic exploration", icon: Lightbulb, to: "/topics", color: "bg-primary/10 text-primary" },
];

const savedVerses = [
  { ref: "John 3:5", text: "Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God." },
  { ref: "Acts 2:38", text: "Repent, and be baptized every one of you in the name of Jesus Christ..." },
  { ref: "Romans 8:1", text: "There is therefore now no condemnation to them which are in Christ Jesus..." },
];

export default function Dashboard() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Good morning, Minister</h1>
        <p className="text-muted-foreground mt-1">What would you like to work on today?</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((a) => (
          <Link key={a.title} to={a.to} className="glass-card p-5 hover:shadow-md transition-all group">
            <div className={`h-10 w-10 rounded-lg ${a.color} flex items-center justify-center mb-3`}>
              <a.icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-foreground text-sm">{a.title}</h3>
            <p className="text-muted-foreground text-xs mt-0.5">{a.desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Reading streak */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Flame className="h-5 w-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Reading Streak</h2>
          </div>
          <p className="text-4xl font-bold text-foreground">7 <span className="text-base font-normal text-muted-foreground">days</span></p>
          <p className="text-sm text-muted-foreground mt-2">Last read: John 3 · KJV</p>
          <Link to="/bible">
            <Button variant="ghost" size="sm" className="mt-3 text-accent">
              Continue Reading <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </Link>
        </div>

        {/* Recent Sermons */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <PenTool className="h-5 w-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Recent Sermons</h2>
          </div>
          <div className="space-y-3">
            {sermonDrafts.map((s) => (
              <div key={s.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.scripture}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${s.status === 'complete' ? 'bg-green-100 text-green-700' : 'bg-accent/10 text-accent'}`}>
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Verses */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <BookMarked className="h-5 w-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Saved Verses</h2>
          </div>
          <div className="space-y-3">
            {savedVerses.map((v) => (
              <div key={v.ref} className="border-l-2 border-accent/30 pl-3">
                <p className="text-xs font-semibold text-accent">{v.ref}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
