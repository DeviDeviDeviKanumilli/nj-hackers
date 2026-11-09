import { nav, site } from "../../content";
import { MenuFallback } from "./MobileMenu";
import "./SiteHeader.css";

export function SiteHeader({ activeHref = "" }: { activeHref?: string }) {
  return (
    <header className="site-header theme-light">
      <div className="site-header__inner">
        <a className="site-header__brand notranslate" href="/" translate="no" aria-label="NJ Hackers home">
          <img className="site-header__seal" src="/art/seal-80.webp" srcSet="/art/seal-80.webp 2x, /art/seal-120.webp 3x" alt="" width={40} height={40} decoding="async" />
          <span>{site.name}</span>
        </a>
        <nav className="site-header__desktop site-nav" aria-label="Primary"><ul>{nav.map(({href,label}) => <li key={href}><a href={href} aria-current={href === activeHref ? "page" : undefined}>{label}</a></li>)}</ul></nav>
        <div className="site-header__mobile"><MenuFallback activeHref={activeHref} /></div>
      </div>
    </header>
  );
}
