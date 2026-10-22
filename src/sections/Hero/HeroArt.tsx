import { lazy, useEffect, useRef, useState } from "react";
import { Enhance } from "../../lib/Enhance";
import { brand } from "../../lib/brand";
import { useWebGL2 } from "../../lib/media";
import { hero } from "../../content";
import { NJ_PATH, NJ_VIEWBOX } from "./nj-path";

const ElectricLogo = lazy(() => import("../../components/reactbits/ElectricLogo/ElectricLogo"));

// The logo art: New Jersey cut from a circuit-board photo, its coastline lit like a live wire,
// and the blue blackletter NJ on top. Back to front:
//   silhouette (solid NJ, so the photo's soft edge never shows the background through)
//   board photo (the LCP image: a plain <img>, masked to the vector New Jersey)
//   still outline (a static glowing coastline: what prerender, reduced motion and no-WebGL get)
//   live outline (ElectricLogo; the still outline fades out under it once it draws)
//   NJ monogram (real SVG text, crisp above the glow)
export function HeroArt() {
  const webgl2 = useWebGL2();
  const [lit, setLit] = useState(false);

  return (
    <figure className="hero-art" data-lit={lit || undefined}>
      <div className="hero-art__silhouette" aria-hidden="true" />
      <img
        className="hero-art__board"
        // NJ Hackers perf: the photo is drawn blurred (5px) under a vector mask, so a 480px copy
        // (7 KB) looks the same as the full-size one at any screen density.
        src="/art/nj-board-480.webp"
        width={954}
        height={1800}
        alt={hero.art}
        fetchPriority="high"
      />
      <svg className="hero-art__still" viewBox={NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={NJ_PATH} />
      </svg>
      <Enhance className="hero-art__fx" aria-hidden when="mount" keep enabled={webgl2} fallback={null}>
        {() => <LiveOutline onLit={setLit} />}
      </Enhance>
      <svg className="hero-art__mono" viewBox={NJ_VIEWBOX} aria-hidden="true" focusable="false">
        <text x="268" y="566" textAnchor="middle">
          NJ
        </text>
      </svg>
    </figure>
  );
}

// The coastline as a live wire: a filament-hot core with an arc-blue glow. It fills a bleed box
// (inset -14% -45% around the board) so the glow and the arcs have room; at scale 0.773 the
// traced outline sits on the photo's masked edge (0.9897 x board height / bleed height).
function LiveOutline({ onLit }: { onLit: (lit: boolean) => void }) {
  const drawn = useRef(false);
  // If the effect goes away (say reduced motion was switched on), bring the still outline back.
  useEffect(
    () => () => {
      drawn.current = false;
      onLit(false);
    },
    [onLit],
  );
  return (
    <ElectricLogo
      src="/art/nj-shape.svg"
      scale={0.773}
      color={brand.filament}
      glowColor={brand.arc}
      theme="dark"
      intensity={1}
      glow={0.9}
      thickness={1.4}
      strands={3}
      bend={0.45}
      crackle={1.2}
      arcs={0.8}
      flicker={0.4}
      speed={1.6}
      fill={0}
      cursorIntensity={0.6}
      cursorRadius={90}
      onRender={() => {
        if (drawn.current) return;
        drawn.current = true;
        onLit(true);
      }}
    />
  );
}
