import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Fingerprint, ArrowLeft, Loader2, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { displayError } from "@/lib/edgeFunctionError";
import { toast } from "sonner";

const IDENTITY_CATEGORIES = ["Shame", "Identity Struggles", "Fear", "Comparison", "Pride", "Loneliness", "Confusion", "Discouragement"];

export default function IdentityBuilder() {
  const navigate = useNavigate();
  const [struggle, setStruggle] = useState("");
  const [category, setCategory] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleBuild = async () => {
    setLoading(true);
    try {
      const { data, error } = await invokeEdgeFunction<any>(
        "victory-assist",
        { action: "identity-builder", struggle: struggle || category || "identity and knowing who I am in Christ" },
        TIMEOUT.ANALYSIS,
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data);
    } catch (e: any) {
      // Previously console.error only — the spinner stopped and the page went
      // back to empty with no explanation.
      console.error(e);
      toast.error(displayError(e, "Could not build that for you. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-accent/60" />
        <p className="text-sm text-warm-white/40">Building your identity foundations in scripture…</p>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-[800px] mx-auto space-y-5 px-4 py-8 animate-fade-in">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setResult(null)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="font-display text-xl font-bold flex items-center gap-2 text-warm-white">
            <Fingerprint className="h-5 w-5 text-accent" /> Your Identity in Christ
          </h1>
        </div>

        {/* Possible Lies */}
        {result.possibleLies?.length > 0 && (
          <ResultCard variant="dark" label="Lies You May Be Believing" labelColor="text-destructive/70">
            {result.possibleLies.map((l: any, i: number) => (
              <div key={i} className="py-2 border-b border-warm-white/5 last:border-0">
                <p className="text-sm font-medium text-warm-white/80">"{l.lie}"</p>
                <p className="text-xs text-warm-white/35 mt-0.5">{l.whyItFeelsTrue}</p>
              </div>
            ))}
          </ResultCard>
        )}

        {/* Scriptural Truths */}
        {result.scripturalTruths?.length > 0 && (
          <ResultCard variant="gold" label="What Scripture Says About You">
            {result.scripturalTruths.map((t: any, i: number) => (
              <div key={i} className="py-2 border-b border-charcoal-black/10 last:border-0">
                <p className="text-sm font-medium text-charcoal-black/90">{t.truth}</p>
                <blockquote className="border-l-2 border-charcoal-black/15 pl-3 mt-1">
                  <p className="text-xs italic text-charcoal-black/60">"{t.verseText}"</p>
                  <p className="text-[10px] text-charcoal-black/40 font-medium">— {t.reference}</p>
                </blockquote>
              </div>
            ))}
          </ResultCard>
        )}

        {/* Identity Declarations */}
        {result.identityDeclarations?.length > 0 && (
          <ResultCard variant="dark" label="Identity Declarations">
            <div className="space-y-2">
              {result.identityDeclarations.map((d: string, i: number) => (
                <p key={i} className="text-sm font-medium text-warm-white/80">{d}</p>
              ))}
            </div>
          </ResultCard>
        )}

        {/* Mindset Shifts */}
        {result.mindsetShifts?.length > 0 && (
          <ResultCard variant="gold" label="Mindset Shifts Needed">
            <ul className="list-disc list-inside space-y-1.5">
              {result.mindsetShifts.map((s: string, i: number) => (
                <li key={i} className="text-sm text-charcoal-black/70">{s}</li>
              ))}
            </ul>
          </ResultCard>
        )}

        {/* Memory Verses */}
        {result.memoryVerses?.length > 0 && (
          <ResultCard variant="dark" label="Memory Verses">
            {result.memoryVerses.map((v: any, i: number) => (
              <blockquote key={i} className="border-l-2 border-accent/40 pl-3 mb-3">
                <p className="text-sm italic text-warm-white/70">"{v.text}"</p>
                <p className="text-[10px] text-warm-white/35 font-medium mt-0.5">— {v.reference}</p>
              </blockquote>
            ))}
          </ResultCard>
        )}

        {/* Prayer of Identity */}
        {result.prayerOfIdentity && (
          <ResultCard variant="gold" label="Prayer of Identity">
            <p className="text-sm text-charcoal-black/70 leading-relaxed italic">{result.prayerOfIdentity}</p>
          </ResultCard>
        )}

        <div className="text-center">
          <Button variant="outline" onClick={() => setResult(null)} className="border-accent/20 text-warm-white hover:bg-accent/10">Build Another</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      <HeroPromptScene
        headline={<>Discover your <span className="text-accent">identity</span> in Christ</>}
        subtitle="Replace the lies with scriptural truth about who you really are."
        className="min-h-[420px] rounded-b-[2rem]"
      >
        <PremiumPromptInput
          saveTarget="victory"
          value={struggle}
          onChange={setStruggle}
          onSubmit={handleBuild}
          placeholder="What identity struggle are you facing?"
          isLoading={loading}
          showMic={true}
        />
      </HeroPromptScene>

      <div className="max-w-[700px] mx-auto space-y-6 px-4 pt-8 pb-12">
        {/* Category pills */}
        <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-6"
          style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
          <p className="relative text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4 text-center">Or select a related area</p>
          <div className="relative flex flex-wrap justify-center gap-2">
            {IDENTITY_CATEGORIES.map((cat) => (
              <button key={cat}
                onClick={() => { setCategory(category === cat ? "" : cat); if (!struggle) setStruggle(cat); }}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                  category === cat
                    ? "bg-accent/15 border-accent/40 text-accent shadow-[0_2px_8px_hsl(var(--gold)/0.15)]"
                    : "border-warm-white/10 text-warm-white/50 hover:border-accent/25 hover:text-warm-white/70"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={handleBuild} disabled={!struggle.trim() && !category}
          className="w-full h-12 rounded-xl bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shadow-[0_8px_24px_hsl(var(--gold)/0.2)] border border-accent/15">
          <BookOpen className="h-4 w-4 mr-2" /> Build My Identity Foundation
        </Button>
      </div>
    </div>
  );
}

function ResultCard({ variant, label, labelColor, children }: { variant: "dark" | "gold"; label: string; labelColor?: string; children: React.ReactNode }) {
  const isGold = variant === "gold";
  return (
    <div className={cn(
      "relative overflow-hidden rounded-[1.75rem] border p-6",
      isGold ? "luxury-gradient border-charcoal-black/85 text-charcoal-black" : "bg-charcoal-black border-accent/20 text-warm-white"
    )} style={{
      boxShadow: isGold
        ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
        : "0 16px 40px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
    }}>
      <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
      <div className="relative space-y-3">
        <h3 className={cn("text-[10px] uppercase tracking-[0.15em] font-semibold", labelColor || (isGold ? "text-charcoal-black/50" : "text-accent/70"))}>{label}</h3>
        {children}
      </div>
    </div>
  );
}
