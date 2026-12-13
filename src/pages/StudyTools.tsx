import { lazy, Suspense, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Languages, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
// Lazy here too, not just at the other two mount points: a static import from
// this page would pull the desk into the main bundle and make the dynamic
// imports in the Bible Reader and the Study Engine pointless.
const VerseReferenceDesk = lazy(() => import("@/components/reference/VerseReferenceDesk"));
import { DEFAULT_REFERENCE } from "@/hooks/useVerseReference";

/**
 * Verse Reference — the standalone page.
 *
 * It used to be 1,894 lines with the whole desk welded into it. The desk is a
 * component now (components/reference/VerseReferenceDesk), so this page is
 * what is actually page-specific: the heading, the search box, and the URL
 * parameters the Bible Reader links in with.
 */
export default function StudyTools() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialRef = searchParams.get("ref")?.trim() || DEFAULT_REFERENCE;
  // Arriving from a study: offer the way back. Following a link out of a study
  // and then having to find it again by hand was the gap.
  const cameFromStudy = searchParams.get("back") === "study-engine";

  const [searchInput, setSearchInput] = useState(initialRef);
  const [reference, setReference] = useState(initialRef);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const ref = searchInput.trim();
    if (ref) setReference(ref);
  };

  return (
    <div className="mos-study-tools h-full overflow-y-auto bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">

        {cameFromStudy && (
          <button
            type="button"
            onClick={() => navigate("/study-engine")}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to your study
          </button>
        )}

        {/* "Study Tools" said nothing about what this page does, and sat beside
            "Study Engine" saying nothing either. This one looks a verse up in
            the reference tables; the Engine writes a study with AI. */}
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-accent font-semibold">
            <Languages className="h-4 w-4" />
            One verse, looked up
          </div>
          <h1 className="font-display text-3xl lg:text-4xl text-foreground">
            Verse Reference
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Put in a verse and read what the text actually says: every word's Greek or Hebrew
            root and lexical meaning, the passages it links to, how the translations differ,
            and where the doctrine it carries is established. Drawn from your own reference
            tables — the same answer every time, straight away.
          </p>
          <p className="text-xs text-muted-foreground/70 max-w-2xl pt-1">
            Looking for a written study on a subject rather than one verse?{" "}
            <button
              type="button"
              onClick={() => navigate("/study-engine")}
              className="text-accent hover:underline font-medium"
            >
              Open the Study Engine
            </button>.
          </p>
        </header>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Romans 1:16"
              className="pl-9 h-11 bg-card"
            />
          </div>
          <Button type="submit" className="h-11 px-6">Open Verse</Button>
        </form>

        <Suspense fallback={<p className="text-sm text-muted-foreground">Opening the reference desk…</p>}>
          <VerseReferenceDesk
            reference={reference}
            onVerseChange={(ref) => { setSearchInput(ref); setReference(ref); }}
            showExport
          />
        </Suspense>
      </div>
    </div>
  );
}
