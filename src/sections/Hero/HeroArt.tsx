import { lazy, useEffect, useRef, type RefObject } from "react";
import { Enhance } from "../../lib/Enhance";
import { useWebGL2 } from "../../lib/media";
import { brand } from "../../lib/brand";
import { hero } from "../../content";
import { NJ_PATH, NJ_VIEWBOX } from "./nj-path";

const ElectricLogo = lazy(() => import("../../components/reactbits/ElectricLogo/ElectricLogo"));

export function HeroArt({ artRef, lit = false }: { artRef: RefObject<HTMLElement | null>; lit?: boolean }) {
  return (
    <figure ref={artRef} className="hero-art" role="img" aria-label={hero.art} data-lit={lit || undefined}>
      <svg className="hero-art__still" viewBox={NJ_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={NJ_PATH} /></svg>
      <svg className="hero-art__mono" viewBox={NJ_VIEWBOX} aria-hidden="true" focusable="false"><text x="268" y="566" textAnchor="middle">NJ</text></svg>
    </figure>
  );
}

type OutlineProps = { artRef: RefObject<HTMLElement | null>; interactionRef: RefObject<HTMLElement | null>; onLit: (lit: boolean) => void };

export function HeroOutline(props: OutlineProps) {
  const webgl = useWebGL2();
  return <Enhance className="hero__electric-field" aria-hidden when="mount" enabled={webgl} fallback={null}>{() => <LiveOutline {...props} />}</Enhance>;
}

function LiveOutline({ artRef, interactionRef, onLit }: OutlineProps) {
  const drawn = useRef(false);
  useEffect(() => () => { drawn.current = false; onLit(false); }, [onLit]);
  return <ElectricLogo src="/art/nj-shape.svg" anchorRef={artRef} interactionRef={interactionRef} scale={0.9897} color={brand.ink} glowColor={brand.arc} theme="light" intensity={0.72} glow={0.1} thickness={1} strands={2} bend={0.3} crackle={0.8} arcs={0.8} flicker={0.4} speed={1.6} fill={0} cursorIntensity={0.6} cursorRadius={90} maxFps={30} pixelBudget={1_500_000} idleAfter={2200} onRender={() => { if (!drawn.current) { drawn.current = true; onLit(true); } }} />;
}
