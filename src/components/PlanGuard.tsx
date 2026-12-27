import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Lock } from "lucide-react";
import { areaOf, useAccess, type Area } from "@/hooks/useAccess";
import { TRIAL } from "@/data/plans";

const COPY: Record<Area, { title: string; body: string }> = {
  study: {
    title: "This is part of the Believer and Minister plans",
    body: `Free keeps the Bible Reader, notes and Verse Reference. Believer adds the Study Engine, the Study Builder (your own Bible studies, with handouts) and the study assistant, with a ${TRIAL.days}-day free trial.`,
  },
  preach: {
    title: "This is part of the Minister plan",
    body: `The Message Builder, your sermons, the Knowledge Base, topics and illustrations come with Minister, which starts with a ${TRIAL.days}-day free trial.`,
  },
  victory: {
    title: "Walk in Victory is an add-on",
    body: "Add Walk in Victory to a Believer or Minister plan to open it.",
  },
};

/**
 * Stands in front of every signed-in screen. The menus already hide what a plan
 * does not include; this catches an address typed in or followed from an old link.
 */
export default function PlanGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const access = useAccess();
  const area = areaOf(pathname);
  if (!area) return <>{children}</>;
  if (access.loading) return null;
  if (access[area]) return <>{children}</>;
  const c = COPY[area];
  return (
    <div className="mx mx-main" style={{ display: "grid", placeItems: "center", minHeight: "60vh", padding: 24 }}>
      <div style={{ maxWidth: 520, textAlign: "center" }}>
        <Lock style={{ width: 28, height: 28, margin: "0 auto 14px", opacity: 0.7 }} aria-hidden />
        <h1 className="mx-v" style={{ fontSize: 30, marginBottom: 10 }}>{c.title}</h1>
        <p style={{ opacity: 0.8, lineHeight: 1.6, marginBottom: 22 }}>{c.body}</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to={`/account?tab=plan&plan=${area === "preach" || access.plan === "minister" ? "minister" : "believer"}&victory=1`} className="mx-btn mx-lamp">See your options</Link>
          <Link to="/dashboard" className="mx-btn mx-ghost">Back to Overview</Link>
        </div>
      </div>
    </div>
  );
}
