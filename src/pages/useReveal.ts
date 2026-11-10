import { useEffect, useRef } from "react";
import "./reveal.css";

// Scroll-in motion for the inner pages (styles in reveal.css). Each kind of element gets its own
// entrance; everything that comes into view together is staggered in reading order.
//
// Only elements still below the fold when the script starts are hidden and animated, so nothing
// already on screen blinks out and back in. The title band animates on load in CSS alone.
const KINDS: [selector: string, kind: string][] = [
  [".page-body .page-h2, .page-close h2", "snap"],
  [".steps li", "rise"],
  [".ruled-grid li", "pop"],
  // Cards on screen at load play their entrance from CSS; any below the fold (phones) wait for scroll.
  [".role", "slap"],
  [".question", "slide"],
  [".page-prose > *, .split__lede, .faq-aside > p, .faq-aside .page-link, .page-close p, .page-close .button", "rise"],
  [".state-art", "draw"],
  [".gallery li", "wipe"],
];

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const fold = window.innerHeight;
    const pending: HTMLElement[] = [];
    for (const [selector, kind] of KINDS) {
      root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        if (el.dataset.r || el.getBoundingClientRect().top < fold) return;
        el.dataset.r = kind;
        pending.push(el);
      });
    }
    const observer = new IntersectionObserver((entries) => {
      const arriving = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target as HTMLElement);
      arriving.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      arriving.forEach((el, index) => {
        el.style.setProperty("--i", String(Math.min(index, 8)));
        el.classList.add("is-in");
        observer.unobserve(el);
        // Once played, drop the markers so hover effects and later styles behave normally.
        el.addEventListener("animationend", function done(event) {
          if (event.target !== el) return;
          el.removeEventListener("animationend", done);
          el.classList.remove("is-in");
          delete el.dataset.r;
          el.style.removeProperty("--i");
        });
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    pending.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return ref;
}
