import { lazy, useCallback, useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";
import type { StaggeredMenuItem } from "../../components/reactbits/StaggeredMenu/StaggeredMenu";
import { brand } from "../../lib/brand";
import { nav } from "../../content";

// The full-screen menu for phones and small tablets (< 1000px). Client-only: SiteHeader mounts it
// through <Enhance>, and GSAP comes with it in its own chunk, so desktop never downloads either.
const StaggeredMenu = lazy(() => import("../../components/reactbits/StaggeredMenu/StaggeredMenu"));

const MENU_ITEMS: StaggeredMenuItem[] = nav.map(({ href, label }) => ({ label, ariaLabel: label, link: href }));
// Ink blue, then copper, sweep in ahead of the graphite panel.
const SWEEP = [brand.ink, brand.copper];

// While the menu covers the screen, everything outside the header is inert (no focus, no clicks,
// hidden from assistive tech) and the page behind can't scroll. The brand and the toggle stay live.
function lockPage(keep: Element): () => void {
  const changed: Element[] = [];
  for (let node: Element = keep; node !== document.body && node.parentElement; node = node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || sibling.hasAttribute("inert") || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(sibling.tagName)) continue;
      sibling.setAttribute("inert", "");
      changed.push(sibling);
    }
  }
  const root = document.documentElement;
  const overflow = root.style.overflow;
  root.style.overflow = "hidden";
  return () => {
    for (const el of changed) el.removeAttribute("inert");
    root.style.overflow = overflow;
  };
}

export function MobileMenu() {
  const ref = useRef<HTMLDivElement>(null);
  const release = useRef<(() => void) | null>(null);

  const onMenuClose = useCallback(() => {
    release.current?.();
    release.current = null;
  }, []);
  const onMenuOpen = useCallback(() => {
    release.current?.();
    const header = ref.current?.closest("header");
    if (header) release.current = lockPage(header);
  }, []);
  // Crossing into desktop width unmounts the menu, possibly while it's open: let the page go.
  useEffect(() => onMenuClose, [onMenuClose]);

  return (
    <div ref={ref} className="site-menu">
      <StaggeredMenu
        className="site-menu__sm"
        items={MENU_ITEMS}
        position="right"
        colors={SWEEP}
        accentColor={brand.filament}
        menuButtonColor={brand.snow}
        openMenuButtonColor={brand.filament}
        displayItemNumbering={false}
        displaySocials={false}
        onMenuOpen={onMenuOpen}
        onMenuClose={onMenuClose}
      />
    </div>
  );
}

function closeDetails(details: HTMLDetailsElement | null) {
  if (details?.open) details.open = false;
}

// What the prerendered page shows below 1000px before the menu above loads, and what it keeps
// with JavaScript off: a native disclosure with the same "Menu" button, so nothing moves on swap.
export function MenuFallback() {
  const onKeyDown = (event: KeyboardEvent<HTMLDetailsElement>) => {
    if (event.key !== "Escape" || !event.currentTarget.open) return;
    closeDetails(event.currentTarget);
    event.currentTarget.querySelector("summary")?.focus();
  };
  const onClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a")) closeDetails(event.currentTarget.closest("details"));
  };
  return (
    <details className="site-menu-nojs" onKeyDown={onKeyDown}>
      <summary className="site-menu-toggle">
        <span>Menu</span>
        <span className="site-menu-toggle__icon" aria-hidden="true" />
      </summary>
      <nav className="site-menu-nojs__panel" aria-label="Primary" onClick={onClick}>
        <ul>
          {nav.map(({ href, label }) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
