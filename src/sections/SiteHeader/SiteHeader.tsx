import { useEffect, useRef } from "react";
import { nav, site } from "../../content";
import { MenuFallback } from "./MobileMenu";
import "./SiteHeader.css";

export function SiteHeader({ activeHref = "" }: { activeHref?: string }) {
  const ref = useRef<HTMLElement>(null);
  // The bar slides away while you scroll down and comes back the moment you scroll up. It stays
  // put near the top of the page, while the phone menu is open, and while a link in it has focus.
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let last = window.scrollY;
    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY;
      const pinned = y < 120 || !!header.querySelector("details[open]") || header.contains(document.activeElement);
      if (pinned || y < last - 4) delete header.dataset.hidden;
      else if (y > last + 4) header.dataset.hidden = "";
      last = y;
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    const onFocus = () => { delete header.dataset.hidden; };
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", onFocus);
    return () => { window.removeEventListener("scroll", onScroll); header.removeEventListener("focusin", onFocus); };
  }, []);
  return (
    <header ref={ref} className="site-header theme-light">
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
