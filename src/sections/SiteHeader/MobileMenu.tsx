import type { KeyboardEvent } from "react";
import { nav } from "../../content";

// Native disclosure: navigation works before hydration and without JavaScript.
export function MenuFallback({ activeHref = "" }: { activeHref?: string }) {
  const onKeyDown = (event: KeyboardEvent<HTMLDetailsElement>) => {
    if (event.key === "Escape" && event.currentTarget.open) {
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }
  };
  return (
    <details className="site-menu-nojs" onKeyDown={onKeyDown}>
      <summary className="site-menu-toggle">
        <span>Menu</span><span className="site-menu-toggle__icon" aria-hidden="true" />
      </summary>
      <nav className="site-menu-nojs__panel" aria-label="Primary">
        <ul>{nav.map(({ href, label }) => (
          <li key={href}><a href={href} aria-current={href === activeHref ? "page" : undefined}>{label}</a></li>
        ))}</ul>
      </nav>
    </details>
  );
}
