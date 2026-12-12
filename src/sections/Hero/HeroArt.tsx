import { useEffect, useState, type PointerEvent, type RefObject } from "react";
import { hero } from "../../content";
import { useFinePointer } from "../../lib/media";
import { HERO_NJ_COUNTIES, HERO_NJ_MAINLAND, HERO_NJ_OUTLINE, HERO_NJ_VIEWBOX } from "./hero-map";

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
  const [hovered, setHovered] = useState<{ name: string; x: number; y: number } | null>(null);
  const hoverCounty = (event: PointerEvent<SVGPathElement>, name: string) => {
    if (event.pointerType === "touch") return;
    const art = artRef.current?.getBoundingClientRect();
    if (!art) return;
    const county = event.currentTarget.getBoundingClientRect();
    setHovered({ name, x: county.left + county.width / 2 - art.left, y: county.top + county.height / 2 - art.top });
  };
  return (
    <figure ref={artRef} className="hero-art" role="img" aria-label={hero.art}>
      <svg className="hero-art__still" viewBox={HERO_NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false"><path id="hero-nj-outline" d={HERO_NJ_OUTLINE} /></svg>
      {/* A real map: the 21 counties, shaded so no two neighbours match, like an old atlas plate. */}
      <svg className="hero-art__counties" viewBox={HERO_NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g pointerEvents="fill">
          {HERO_NJ_COUNTIES.map((county) => (
            <path key={county.name} id={`hero-county-${county.name}`} className="hero-art__county" data-tone={county.tone} d={county.d}
              onPointerEnter={(event) => hoverCounty(event, county.name)} onPointerLeave={() => setHovered(null)} />
          ))}
        </g>
      </svg>
      <svg className="hero-art__edge" viewBox={HERO_NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#hero-nj-outline" /></svg>
      <svg className="hero-art__mono" viewBox={HERO_NJ_VIEWBOX} aria-hidden="true" focusable="false"><text x="268" y="566" textAnchor="middle">NJ</text></svg>
      {bolt && (
        <svg className="hero-art__bolt" viewBox={HERO_NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false" style={{ ["--lap" as string]: `${LAP}ms` }}>
          <defs>
            <path id="hero-nj-circuit" d={HERO_NJ_MAINLAND} pathLength={1000} />
            {crackle && (
              <filter id="hero-crackle" x="-4%" y="-4%" width="108%" height="108%">
                <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="2">
                  <animate attributeName="seed" values="2;7;3;9;5;1;8;4" dur="0.6s" calcMode="discrete" repeatCount="indefinite" />
                </feTurbulence>
                <feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            )}
          </defs>
          {["blue", "red", "green"].map((colour) => (
            <g key={colour} className="hero-art__bolt-trail" data-colour={colour}>
              <use className="hero-art__bolt-glow" href="#hero-nj-circuit" />
              <use className="hero-art__bolt-arc" href="#hero-nj-circuit" filter={crackle ? "url(#hero-crackle)" : undefined} />
              <use className="hero-art__bolt-core" href="#hero-nj-circuit" />
            </g>
          ))}
        </svg>
      )}
      {/* Keep the hit areas in place while the visual copies lift and settle. */}
      <svg className="hero-art__lift" viewBox={HERO_NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {HERO_NJ_COUNTIES.map((county) => (
          <use key={county.name} href={`#hero-county-${county.name}`} data-raised={hovered?.name === county.name} />
        ))}
      </svg>
      {hovered && <span className="hero-art__label" aria-hidden="true" style={{ left: hovered.x, top: hovered.y }}>{hovered.name} County</span>}
    </figure>
  );
}
