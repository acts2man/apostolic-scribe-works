import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Fingerprint, ArrowLeft, Loader2, BookOpen } from "lucide-react";
import { useVictoryAI, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";

export default function IdentityBuilder() {
  const navigate = useNavigate();
  const [struggle, setStruggle] = useState("");
  const [context, setContext] = useState("");
  const [category, setCategory] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleBuild = async () => {
    setLoading(true);
    try {
      const { data, error } = await (await import("@/integrations/supabase/client")).supabase.functions.invoke("victory-assist", {
        body: { action: "identity-builder", struggle: struggle || category || "identity and knowing who I am in Christ", context: context || undefined },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
        <p className="text-sm text-muted-foreground">Building your identity foundations in scripture…</p>
      </div>
    );
  }

  if (result) {
    return (
      <div className="space-y-5 max-w-3xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setResult(null)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-accent" /> Your Identity in Christ
          </h1>
        </div>

        {/* Possible Lies */}
        {result.possibleLies?.length > 0 && (
          <Card>
            <CardContent className="pt-5 space-y-2">
              <h3 className="text-xs uppercase tracking-widest text-destructive font-semibold mb-2">Lies You May Be Believing</h3>
              {result.possibleLies.map((l: any, i: number) => (
                <div key={i} className="py-2 border-b last:border-0">
                  <p className="text-sm font-medium text-foreground/80">"{l.lie}"</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{l.whyItFeelsTrue}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Scriptural Truths */}
        {result.scripturalTruths?.length > 0 && (
          <Card className="border-accent/30">
            <CardContent className="pt-5 space-y-3">
              <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">What Scripture Says About You</h3>
              {result.scripturalTruths.map((t: any, i: number) => (
                <div key={i} className="py-2 border-b last:border-0">
                  <p className="text-sm font-medium text-foreground/90">{t.truth}</p>
                  <blockquote className="border-l-2 border-accent/40 pl-3 mt-1">
                    <p className="text-xs italic text-foreground/70">"{t.verseText}"</p>
                    <p className="text-[10px] text-muted-foreground font-medium">— {t.reference}</p>
                  </blockquote>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Identity Declarations */}
        {result.identityDeclarations?.length > 0 && (
          <Card className="bg-accent/5 border-accent/20">
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-3">Identity Declarations</h3>
              <div className="space-y-2">
                {result.identityDeclarations.map((d: string, i: number) => (
                  <p key={i} className="text-sm font-medium text-foreground">{d}</p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Mindset Shifts */}
        {result.mindsetShifts?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">Mindset Shifts Needed</h3>
              <ul className="list-disc list-inside space-y-1.5">
                {result.mindsetShifts.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-foreground/80">{s}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Memory Verses */}
        {result.memoryVerses?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">Memory Verses</h3>
              {result.memoryVerses.map((v: any, i: number) => (
                <blockquote key={i} className="border-l-2 border-accent/50 pl-3 mb-3">
                  <p className="text-sm italic text-foreground/80">"{v.text}"</p>
                  <p className="text-[10px] text-muted-foreground font-medium mt-0.5">— {v.reference}</p>
                </blockquote>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Prayer of Identity */}
        {result.prayerOfIdentity && (
          <Card className="border-l-4 border-l-accent/50">
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Prayer of Identity</h3>
              <p className="text-sm text-foreground/90 leading-relaxed italic">{result.prayerOfIdentity}</p>
            </CardContent>
          </Card>
        )}

        <Button variant="outline" onClick={() => setResult(null)}>Build Another</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-accent" /> Identity Builder
          </h1>
          <p className="text-sm text-muted-foreground">Discover who scripture says you are — and replace the lies with truth.</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5 space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">What identity struggle are you facing?</p>
            <Input placeholder="e.g. I feel like I'm not enough, I feel rejected, I struggle with my worth…"
              value={struggle} onChange={(e) => setStruggle(e.target.value)} />
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-2">Or select a related battle:</p>
            <div className="flex flex-wrap gap-1.5">
              {["Shame", "Identity Struggles", "Fear", "Comparison", "Pride", "Loneliness", "Confusion", "Discouragement"].map((cat) => (
                <Badge key={cat} variant={category === cat ? "default" : "outline"} className="cursor-pointer text-xs"
                  onClick={() => { setCategory(category === cat ? "" : cat); if (!struggle) setStruggle(cat); }}>
                  {cat}
                </Badge>
              ))}
            </div>
          </div>

          <Textarea placeholder="Additional context (optional)" value={context} onChange={(e) => setContext(e.target.value)} rows={2} />

          <Button onClick={handleBuild} disabled={!struggle.trim() && !category} className="w-full">
            <BookOpen className="h-4 w-4 mr-2" /> Build My Identity Foundation
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
