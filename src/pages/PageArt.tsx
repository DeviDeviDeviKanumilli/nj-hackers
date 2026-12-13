import { useEffect, useRef } from "react";
import { NJ_PATH, NJ_VIEWBOX } from "../sections/Hero/nj-path";
import { NJ_COUNTIES } from "../sections/Hero/nj-counties";
import { HERO_NJ_OUTLINE, HERO_NJ_VIEWBOX, NJ_COUNTY_LINES } from "../sections/Hero/hero-map";

// Art for the inner pages, from tools/planet and tools/mascot. Hackathons and the 404 get the
// toon-shaded tiny planet; Get involved the floating New Jersey. FAQ gets a mascot sticker: a cel-shaded, brush-inked
// character in front of a tagged poster wall, which turns a little as the page scrolls; the
// other mascot stands in FAQ's "Still wondering?" column. Decoration, so alt text is empty.
const WORLD = {
  build: { name: "planet-hack", height: 939 },
  lost: { name: "planet-shore", height: 939 },
  island: { name: "island-plug", height: 961 },
} as const;
const MASCOTS = { plug: { height: 1392 }, ask: { height: 1399 } } as const;
const TURNS = [0, 10, 20, 30, 40];
export type ArtScene = keyof typeof WORLD | "ask";

export function PageArt({ scene }: { scene: ArtScene }) {
  if (scene === "ask") return <MascotArt scene="ask" />;
  const { name, height } = WORLD[scene];
  return (
    <figure className="page-art" aria-hidden="true">
      <div className="page-art__float">
        <img src={`/art/world/${name}-560.webp`} srcSet={`/art/world/${name}-560.webp 560w, /art/world/${name}-1000.webp 1000w`}
          sizes="(max-width: 899px) 90vw, 660px" alt="" width={1000} height={height} decoding="async" fetchPriority="high" />
      </div>
    </figure>
  );
}

// The mascot turns as you scroll: one held frame at a time, like drawn animation on twos, never a
// smooth spin. In a title band it turns as the band scrolls away; elsewhere (`inSection`) as the
// section around it passes up the screen.
export function MascotArt({ scene, inSection = false, className = "" }: { scene: keyof typeof MASCOTS; inSection?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = Array.from(host.querySelectorAll<HTMLImageElement>("img"));
    let shown = 0, queued = 0, idle = 0;
    // Only the first frame is in the page's HTML. The turn frames load once the page has settled
    // (or on the first scroll), so they never compete with the first paint; a frame is only shown
    // once it has loaded, so the turn never flashes empty.
    const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;
    const loadFrames = () => {
      window.removeEventListener("scroll", loadFrames);
      for (const img of frames) {
        if (!img.dataset.srcset) continue;
        img.addEventListener("load", onScroll, { once: true });
        img.srcset = img.dataset.srcset;
        img.src = img.dataset.src ?? "";
        delete img.dataset.srcset;
        delete img.dataset.src;
      }
    };
    const update = () => {
      queued = 0;
      let progress: number;
      if (inSection) {
        const box = (host.closest("section, .faq-layout") ?? host).getBoundingClientRect();
        progress = (window.innerHeight * 0.75 - box.top) / Math.max(300, box.height * 0.8);
      } else {
        const band = host.closest("header");
        progress = Math.max(0, window.scrollY) / Math.max(240, (band?.offsetHeight ?? 600) * 0.75);
      }
      const next = Math.min(frames.length - 1, Math.max(0, Math.round(progress * (frames.length - 1))));
      if (next === shown || !ready(frames[next])) return;
      frames[shown].removeAttribute("data-on");
      frames[next].setAttribute("data-on", "");
      shown = next;
    };
    const onScroll = () => { if (!queued) queued = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", loadFrames, { passive: true, once: true });
    const hasIdle = typeof window.requestIdleCallback === "function";
    const whenIdle = () => { idle = hasIdle ? window.requestIdleCallback(loadFrames, { timeout: 3000 }) : globalThis.setTimeout(loadFrames, 1200); };
    if (document.readyState === "complete") whenIdle(); else window.addEventListener("load", whenIdle, { once: true });
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", loadFrames);
      window.removeEventListener("load", whenIdle);
      if (hasIdle) window.cancelIdleCallback(idle); else globalThis.clearTimeout(idle);
      cancelAnimationFrame(queued);
    };
  }, [inSection]);
  const { height } = MASCOTS[scene];
  return (
    <figure className={`page-art page-art--mascot ${className}`} aria-hidden="true">
      <div ref={ref} className="page-art__float">
        {TURNS.map((turn, i) => {
          const src = `/art/mascot/${scene}-${turn}-520.webp`;
          const srcSet = `${src} 520w, /art/mascot/${scene}-${turn}-900.webp 900w`;
          // The first frame loads with the page; the rest wait (see loadFrames above).
          const files = i === 0 ? { src, srcSet } : { "data-src": src, "data-srcset": srcSet };
          return (
            <img key={turn} className="page-art__frame" data-on={i === 0 ? "" : undefined} {...files}
              sizes={inSection ? "(max-width: 899px) 220px, 260px" : "(max-width: 899px) min(80vw, 320px), 440px"} alt="" width={900} height={height} decoding="async"
              loading={inSection ? "lazy" : undefined} fetchPriority={inSection ? undefined : i === 0 ? "high" : "low"} />
          );
        })}
      </div>
    </figure>
  );
}

// The state itself, drawn in white line on the dark closing band.
export function StateArt({ drawCounties = false }: { drawCounties?: boolean }) {
  return (
    <svg className="state-art" viewBox={drawCounties ? HERO_NJ_VIEWBOX : NJ_VIEWBOX} aria-hidden="true" focusable="false" fill="none" strokeLinejoin="round">
      {drawCounties ? (
        <g className="state-art__county-lines" stroke="rgb(255 255 255 / .45)" strokeWidth="2" strokeLinecap="round">
          {NJ_COUNTY_LINES.map((line, index) => <path key={index} d={line} pathLength={1} />)}
        </g>
      ) : (
        <g className="state-art__county-fade" stroke="rgb(255 255 255 / .22)" strokeWidth="2">
          {NJ_COUNTIES.map((county) => <path key={county.name} d={county.d} />)}
        </g>
      )}
      <path className="state-art__outline" d={drawCounties ? HERO_NJ_OUTLINE : NJ_PATH} stroke="#fff" strokeWidth="5" pathLength={1} />
    </svg>
  );
}

// Hackathons' list sits on the planet's hexagon isles; Get involved's are stickers in the
// mascot's cel-shaded style (tools/mascot/sticker.js).
const ICONS: Record<string, { file: string; height: number }> = {
  "Apps and websites": { file: "world/isle-laptop", height: 426 }, Hardware: { file: "world/isle-rover", height: 426 },
  Games: { file: "world/isle-arcade", height: 426 }, "Local fixes": { file: "world/isle-watertower", height: 426 },
  Space: { file: "mascot/icon-venue", height: 394 }, Food: { file: "mascot/icon-picnic", height: 394 },
  Mentors: { file: "mascot/icon-mentors", height: 394 }, Prizes: { file: "mascot/icon-trophy", height: 394 },
};

export function ItemIcon({ name }: { name: string }) {
  const icon = ICONS[name];
  if (!icon) return null;
  const { file, height } = icon;
  return (
    <span className="item-art">
      <img src={`/art/${file}-200.webp`} srcSet={`/art/${file}-200.webp 200w, /art/${file}-400.webp 400w`}
        sizes="200px" alt="" width={400} height={height} loading="lazy" decoding="async" />
    </span>
  );
}
