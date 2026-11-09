import { useEffect, useState, type RefObject } from "react";
import { hero } from "../../content";
import { useFinePointer } from "../../lib/media";
import { NJ_PATH, NJ_VIEWBOX } from "./nj-path";
import { NJ_COUNTIES } from "./nj-counties";

const LAP = 2600; // ms for the current to travel once around the state

// The lightning is drawn on the exact path of the black outline, so it can never drift off it.
// It runs while the map is on screen and the tab is in front; never for reduced motion.
function useBolt(artRef: RefObject<HTMLElement | null>): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = artRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let inView = false;
    const update = () => setOn(inView && !document.hidden);
    const io = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, [artRef]);
  return on;
}

export function HeroArt({ artRef }: { artRef: RefObject<HTMLElement | null> }) {
  const bolt = useBolt(artRef);
  // The crackle is a live turbulence filter: worth it with a mouse on a big screen, too heavy for phones.
  const crackle = useFinePointer();
  return (
    <figure ref={artRef} className="hero-art" role="img" aria-label={hero.art}>
      <svg className="hero-art__still" viewBox={NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={NJ_PATH} /></svg>
      {/* A real map: the 21 counties, shaded so no two neighbours match, like an old atlas plate. */}
      <svg className="hero-art__counties" viewBox={NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><clipPath id="hero-nj-clip"><path d={NJ_PATH} /></clipPath></defs>
        <g clipPath="url(#hero-nj-clip)">
          {NJ_COUNTIES.map((county) => <path key={county.name} data-tone={county.tone} d={county.d} />)}
        </g>
      </svg>
      <svg className="hero-art__edge" viewBox={NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={NJ_PATH} /></svg>
      {bolt && (
        <svg className="hero-art__bolt" viewBox={NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false" style={{ ["--lap" as string]: `${LAP}ms` }}>
          {crackle && (
            <defs>
              <filter id="hero-crackle" x="-4%" y="-4%" width="108%" height="108%">
                <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="2">
                  <animate attributeName="seed" values="2;7;3;9;5;1;8;4" dur="0.6s" calcMode="discrete" repeatCount="indefinite" />
                </feTurbulence>
                <feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            </defs>
          )}
          <path className="hero-art__bolt-glow" d={NJ_PATH} pathLength={1000} />
          <path className="hero-art__bolt-arc" d={NJ_PATH} pathLength={1000} filter={crackle ? "url(#hero-crackle)" : undefined} />
          <path className="hero-art__bolt-core" d={NJ_PATH} pathLength={1000} />
        </svg>
      )}
      <svg className="hero-art__mono" viewBox={NJ_VIEWBOX} aria-hidden="true" focusable="false"><text x="268" y="566" textAnchor="middle">NJ</text></svg>
    </figure>
  );
}
