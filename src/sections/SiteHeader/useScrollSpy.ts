import { useEffect, useState } from "react";

// The band of the viewport that decides which section is "current": a strip from 45% to 50%
// of the way down. A section is lit while any part of it crosses that strip.
export const SPY_MARGIN = "-45% 0px -50% 0px";

export type SpyState = { href: string; hit: boolean };

// Sections in document order, each marked by whether it crosses the band. At a seam two
// neighbours can cross it for a moment; the lower one (the one being scrolled into) wins.
// Nothing crossing (the hero, the marquee, the closing band, the footer) means no link is lit.
export function pickActive(sections: readonly SpyState[]): string {
  for (let i = sections.length - 1; i >= 0; i--) {
    if (sections[i].hit && sections[i].href) return sections[i].href;
  }
  return "";
}

// Scroll spy over every [data-nav-section] element: returns that element's data-nav-section
// value ("#why", "#faq"...) or "" when none is current. Never undefined: PillNav treats
// undefined as "uncontrolled" and would light its first link on the hero. State only changes
// when the section changes, so the header re-renders a handful of times per page, not per frame.
export function useScrollSpy(): string {
  const [active, setActive] = useState("");
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-nav-section]"));
    if (!sections.length || typeof IntersectionObserver === "undefined") return;
    const hits = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) hits.add(entry.target);
          else hits.delete(entry.target);
        }
        setActive(pickActive(sections.map((el) => ({ href: el.dataset.navSection ?? "", hit: hits.has(el) }))));
      },
      { rootMargin: SPY_MARGIN },
    );
    for (const el of sections) io.observe(el);
    return () => io.disconnect();
  }, []);
  return active;
}
