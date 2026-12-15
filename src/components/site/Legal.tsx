import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageHero, Site } from "@/components/site/kit";

/** Facts the Privacy Policy and Terms depend on (given by the owner, 2026-12-14). */
export const LEGAL = {
  effective: "February 20, 2020",
  company: "Reputation Guardians",
  state: "California",
  email: "support@reputationguardians.net",
};

export function LegalPage({ title, eye, lede, children }: { title: string; eye: string; lede: ReactNode; children: ReactNode }) {
  return (
    <Site title={`${title} — Ministry OS`} description={`${title} for Ministry OS.`}>
      <PageHero eye={eye} title={<>{title}</>} lede={lede} />
      <section className="s-band paper tight">
        <div className="s-wrap narrow s-legal">
          <p className="s-legal-meta">Effective {LEGAL.effective}</p>
          {children}
          <p className="s-legal-meta">
            Questions? Write to {LEGAL.email} or use the <Link to="/contact">contact page</Link>.
          </p>
        </div>
      </section>
    </Site>
  );
}
