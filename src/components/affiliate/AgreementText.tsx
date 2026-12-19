import { AFFILIATE_AGREEMENT_EFFECTIVE, AFFILIATE_AGREEMENT_VERSION, affiliateAgreement, type AgreementTerms } from "@/data/affiliateAgreement";

/** Sections whose paragraphs read as a list of rules. */
const LISTS = new Set(["conduct"]);

/**
 * The affiliate agreement as text. Used by the public page (/affiliate-agreement) and the sign-up
 * step of the dashboard, so both always show the same words. Heading levels follow the host page.
 */
export function AgreementText({ terms, compact = false }: { terms?: AgreementTerms; compact?: boolean }) {
  const H = compact ? "h4" : "h2";
  return (
    <>
      <p className="mos-agree-meta">MinistryOS Affiliate Agreement · Version {AFFILIATE_AGREEMENT_VERSION} · Effective {AFFILIATE_AGREEMENT_EFFECTIVE}</p>
      {affiliateAgreement(terms).map((s) => (
        <section key={s.id} id={`agreement-${s.id}`}>
          <H>{s.title}</H>
          {LISTS.has(s.id) ? (
            <ul>{s.body.map((b, i) => <li key={i}>{b}</li>)}</ul>
          ) : (
            s.body.map((b, i) => <p key={i}>{b}</p>)
          )}
        </section>
      ))}
    </>
  );
}
