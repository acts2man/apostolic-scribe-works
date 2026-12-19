import { Link } from "react-router-dom";
import { PageHero, Site } from "@/components/site/kit";
import { LEGAL } from "@/components/site/Legal";
import { AgreementText } from "@/components/affiliate/AgreementText";

/** /affiliate-agreement — the affiliate agreement, public, the same text members sign in the dashboard. */
export default function AffiliateAgreementPage() {
  return (
    <Site title="Affiliate Agreement — MinistryOS" description="The agreement every MinistryOS affiliate signs.">
      <PageHero eye="Affiliate program" title={<>Affiliate Agreement</>}
        lede={<>The agreement you sign to share MinistryOS and earn. You sign it in your <Link to="/account/referrals">affiliate dashboard</Link>.</>} />
      <section className="s-band paper tight">
        <div className="s-wrap narrow s-legal">
          <AgreementText />
          <p className="s-legal-meta">
            Questions? Write to {LEGAL.email} or use the <Link to="/contact">contact page</Link>. See also the <Link to="/terms">Terms of Service</Link>.
          </p>
        </div>
      </section>
    </Site>
  );
}
