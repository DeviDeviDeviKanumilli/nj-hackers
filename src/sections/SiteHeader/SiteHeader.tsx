import type { CSSProperties } from "react";
// PillNav is prerendered as-is (complete, working links with JS off), so it is imported directly,
// not lazily: a lazy component would leave the desktop nav out of the prerendered HTML.
import PillNav, { type PillNavItem } from "../../components/reactbits/PillNav/PillNav";
import { brand } from "../../lib/brand";
import { nav, site } from "../../content";
import { MenuFallback } from "./MobileMenu";
import "./SiteHeader.css";

const NAV_ITEMS: PillNavItem[] = nav.map(({ href, label }) => ({ href, label }));

// The nav sits in the bar like a switch plate: flat (no floating shadow), a hairline rim, a filament
// focus ring. The active link's dot is the indicator lamp; SiteHeader.css gives it its glow.
const PILL_VARS = {
  "--pn-ring": brand.filament,
  "--pn-shadow": "none",
  "--pn-font": "15px",
  "--pn-x": "17px",
} as CSSProperties;

export function SiteHeader({ activeHref = "" }: { activeHref?: string }) {
  return (
    <header className="site-header theme-dark">
      <div className="site-header__inner">
        <a className="site-header__brand notranslate" href="/" translate="no" aria-label="NJ Hackers home">
          <img className="site-header__seal" src="/art/seal-80.webp" srcSet="/art/seal-80.webp 2x, /art/seal-120.webp 3x" alt="" width={40} height={40} decoding="async" />
          <span>{site.name}</span>
        </a>

        <div className="site-header__desktop">
          <PillNav
            items={NAV_ITEMS}
            activeHref={activeHref}
            ariaLabel="Primary"
            theme="dark"
            size="md"
            surface="solid"
            barColor={brand.night}
            textColor={brand.snow}
            itemStyle="plain"
            hoverEffect="fill"
            indicator="dot"
            highlightColor={brand.filament}
            highlightTextColor={brand.graphite}
            collapse="never"
            intro={false}
            style={PILL_VARS}
          />
        </div>

        <div className="site-header__mobile"><MenuFallback activeHref={activeHref} /></div>
      </div>
    </header>
  );
}
