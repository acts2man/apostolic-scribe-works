import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BookOpen, ArrowLeft, Search, Loader2 } from "lucide-react";
import { useVictoryAI, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";

export default function VictoryScripture() {
  const navigate = useNavigate();
  const { searchScripture } = useVictoryAI();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [result, setResult] = useState<any>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    const res = await searchScripture.mutateAsync({ query, battleCategory: category || undefined });
    setResult(res);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent" /> Scripture for My Situation
          </h1>
          <p className="text-sm text-muted-foreground">Find the scriptures that speak to exactly where you are.</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5 space-y-4">
          <Input
            placeholder="Describe your situation or struggle…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <div>
            <p className="text-xs text-muted-foreground mb-2">Or select a category:</p>
            <div className="flex flex-wrap gap-1.5">
              {BATTLE_CATEGORIES.slice(0, 12).map((cat) => (
                <Badge key={cat} variant={category === cat ? "default" : "outline"} className="cursor-pointer text-xs"
                  onClick={() => { setCategory(category === cat ? "" : cat); if (!query) setQuery(cat); }}>
                  {cat}
                </Badge>
              ))}
            </div>
          </div>
          <Button onClick={handleSearch} disabled={!query.trim() || searchScripture.isPending} className="w-full">
            {searchScripture.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
            {searchScripture.isPending ? "Searching Scripture…" : "Find Scripture"}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          {result.summary && (
            <Card className="border-accent/30 bg-accent/5">
              <CardContent className="pt-5">
                <p className="text-sm text-foreground/90 leading-relaxed">{result.summary}</p>
              </CardContent>
            </Card>
          )}

          {result.scriptures?.map((s: any, i: number) => (
            <Card key={i}>
              <CardContent className="pt-5">
                <p className="font-medium text-sm text-primary mb-1">{s.reference}</p>
                <blockquote className="border-l-2 border-accent/50 pl-3 mb-2">
                  <p className="text-sm italic text-foreground/80">"{s.text}"</p>
                </blockquote>
                <p className="text-xs text-muted-foreground">{s.application}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
