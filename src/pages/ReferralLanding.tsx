import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { saveReferral } from "@/lib/referral";

/**
 * /r/:code — a member's referral link. Keeps the code in this browser (the server says whether it
 * is live and counts the visit), then opens the home page, where a note says who invited them.
 */
export default function ReferralLanding() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    let done = false;
    const go = () => { if (!done) { done = true; navigate("/", { replace: true }); } };
    const t = window.setTimeout(go, 4000); // never leave anyone on a blank page
    saveReferral(code, "link", true).finally(go);
    return () => window.clearTimeout(t);
  }, [code, navigate]);
  return (
    <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <Loader2 className="animate-spin" aria-label="Opening Ministry OS" />
    </div>
  );
}
