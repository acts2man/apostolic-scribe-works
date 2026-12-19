import { useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { saveReferral } from "@/lib/referral";

/**
 * /r/:code[?via=channel] — a member's referral link. The optional channel says where it was shared.
 * Keeps the code in this browser (the server says whether it
 * is live and counts the visit), then opens the home page, where a note says who invited them.
 */
export default function ReferralLanding() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const via = params.get("via");
  useEffect(() => {
    let done = false;
    const go = () => { if (!done) { done = true; navigate("/", { replace: true }); } };
    const t = window.setTimeout(go, 4000); // never leave anyone on a blank page
    saveReferral(code, "link", true, via).finally(go);
    return () => window.clearTimeout(t);
  }, [code, navigate, via]);
  return (
    <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <Loader2 className="animate-spin" aria-label="Opening MinistryOS" />
    </div>
  );
}
