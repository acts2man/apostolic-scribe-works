import { useAccess } from "@/hooks/useAccess";
import { Suspense, useState } from "react";
import { lazyPage } from "@/lib/lazyPage";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "@/styles/app/engine.css";
// Lazy here too, not just at the other two mount points: a static import from
// this page would pull the desk into the main bundle and make the dynamic
// imports in the Bible Reader and the Study Engine pointless.
const VerseReferenceDesk = lazyPage(() => import("@/components/reference/VerseReferenceDesk"));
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
  const { study: canStudy } = useAccess();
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

  // On the wide frame this page is height-locked: it fills the height and scrolls inside itself.
  return (
    <div className="mx mos-ref">
      <div className="mx-main">
        <div className="mx-ecol mx-enter mos-ref-col">
          <div>
            {cameFromStudy && canStudy && (
              <button type="button" className="mx-backl" onClick={() => navigate("/study-engine")}>
                <ArrowLeft /> Back to your study
              </button>
            )}

            {/* "Study Tools" said nothing about what this page does, and sat beside
                "Study Engine" saying nothing either. This one looks a verse up in
                the reference tables; the Engine writes a study. */}
            <p className="mx-eyebrow">One verse, looked up</p>
            <h1 className="mx-v">Verse Reference</h1>
            <p className="mx-lede mos-ref-lede">
              Put in a verse and read what the text says: every word’s Greek or Hebrew root,
              the passages it links to, how the translations differ, and where its doctrine is
              established.
            </p>

            <form className="mx-vsearch" onSubmit={handleSearch}>
              <input
                className="mx-field"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Romans 1:16"
                autoComplete="off"
                aria-label="Verse to look up"
              />
              <button type="submit" className="mx-btn">Open verse</button>
            </form>
            {canStudy && <p className="mx-vnote">
              Looking for a written study rather than one verse?{" "}
              <button type="button" onClick={() => navigate("/study-engine")}>Open the Study Engine</button>
            </p>}
          </div>

          <Suspense fallback={<p className="mx-vnote">Opening the reference desk…</p>}>
            <VerseReferenceDesk
              reference={reference}
              onVerseChange={(ref) => { setSearchInput(ref); setReference(ref); }}
              showExport
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
