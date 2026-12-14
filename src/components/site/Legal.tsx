import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageHero, Site } from "@/components/site/kit";

/**
 * Facts the Privacy Policy and Terms depend on. These are the owner's to fill in
 * (and worth a lawyer's read) before launch; the pages show them as written.
 */
export const LEGAL = {
  effective: "[Effective date]",
  company: "[Legal name of the business that runs Ministry OS]",
  state: "[State]",
  email: "[privacy / support email]",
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
