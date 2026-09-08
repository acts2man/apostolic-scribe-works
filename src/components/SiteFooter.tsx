import { Link } from "react-router-dom";
import { MinistryBrand } from "./SiteNav";
const columns = [
  { title: "The platform", links: [["Features", "/features"], ["How it works", "/how-it-works"], ["Victory Assistant", "/victory-assistant"]] },
  { title: "Your calling", links: [["For ministers", "/for-ministers"], ["For believers", "/for-believers"], ["Our purpose", "/about"]] },
  { title: "Begin here", links: [["Get started free", "/auth"], ["Sign in", "/auth"], ["Contact", "/contact"]] },
];
export default function SiteFooter() {
  return <footer className="mos-footer"><div className="mos-container"><div className="mos-footer-grid">
    <div className="mos-footer-brand"><MinistryBrand /><p>A considered space for the work of ministry.<br />Rooted in scripture. Built around your calling.</p></div>
    {columns.map(c=><div key={c.title}><h4>{c.title}</h4>{c.links.map(([name,path])=><Link to={path} key={name}>{name}</Link>)}</div>)}
    </div><div className="mos-footer-bottom"><span>© {new Date().getFullYear()} MinistryOS. All rights reserved.</span><span>Study deeply. Preach clearly. Walk in victory.</span></div></div></footer>;
}
