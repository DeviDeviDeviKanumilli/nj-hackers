import { useEffect, useRef } from "react";
import { nav, site } from "../../content";
import "./SiteHeader.css";

export function SiteHeader({ activeHref = "", dark = false, onThemeChange }: {
  activeHref?: string;
  dark?: boolean;
  onThemeChange?: (button: HTMLButtonElement) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  // The bar slides away while you scroll down and comes back the moment you scroll up. It stays
  // put near the top of the page and while a link in it has focus.
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let last = window.scrollY;
    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY;
      const pinned = y < 120 || header.contains(document.activeElement);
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
          <img className="site-header__mark site-header__mark--dark" src="/brand/nj-mark-dark.png" alt="" width={32} height={32} decoding="async" />
          <img className="site-header__mark site-header__mark--light" src="/brand/nj-mark-light.png" alt="" width={32} height={32} decoding="async" />
          <span>{site.name}</span>
        </a>
        {/* Every link always on show, no menu to open: beside the name on wider screens, on a
            row of its own under it on phones. */}
        <nav className="site-header__nav site-nav" aria-label="Primary"><ul>{nav.map(({href,label}) => <li key={href}><a href={href} aria-current={href === activeHref ? "page" : undefined}>{label}</a></li>)}</ul></nav>
        <button type="button" className="theme-switch" role="switch" aria-label="Dark mode" aria-checked={dark}
          title={dark ? "Switch to light mode" : "Switch to dark mode"} disabled={!onThemeChange}
          onClick={(event) => onThemeChange?.(event.currentTarget)}>
          <span className="theme-switch__track" aria-hidden="true">
            <span className="theme-switch__knob">
              <svg className="theme-switch__sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
              </svg>
              <svg className="theme-switch__moon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.5 15.3A9 9 0 0 1 8.7 3.5a9 9 0 1 0 11.8 11.8Z" /><path d="m17 4 .8 2.2L20 7l-2.2.8L17 10l-.8-2.2L14 7l2.2-.8Z" />
              </svg>
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}
