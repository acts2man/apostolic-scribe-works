import { Link } from "react-router-dom";
import flameLogo from "@/assets/flame-logo.webp";

/**
 * The brand mark used inside the app (the sidebar). The public site has its
 * own navigation and brand in components/site/kit.tsx.
 */
export function MinistryBrand() {
  return <Link to="/" className="mos-brand" aria-label="Ministry OS home"><img src={flameLogo} alt="" /><span>Ministry<b>OS</b></span></Link>;
}
