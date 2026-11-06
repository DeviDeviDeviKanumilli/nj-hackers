import { lazy, useEffect, useRef, useState } from "react";
import { Enhance } from "../../lib/Enhance";
import { brand } from "../../lib/brand";
import { useWebGL2 } from "../../lib/media";
import { hero } from "../../content";
import { HeroTitle } from "./HeroTitle";
import { HeroArt, HeroOutline } from "./HeroArt";
import { HeroCta } from "./HeroCta";
import { markPowerOn } from "./power-on";
import "./Hero.css";

const DotGrid = lazy(() => import("../../components/reactbits/DotGrid/DotGrid"));

// The hero: headline | New Jersey | intro and the way in. On load it powers on once: the
// perfboard behind it lights up from the centre, the coastline ramps up to a live wire, the
// headline shuffles into place and the button's frame sweeps on, all within about 1.5 s.
// After that it only answers the pointer.
export function Hero() {
  const webgl2 = useWebGL2();
  const heroRef = useRef<HTMLElement>(null);
  const artRef = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(false);
  useEffect(markPowerOn, []);

  return (
    <section ref={heroRef} id="top" className="band theme-dark hero" aria-labelledby="hero-heading">
      <Enhance
        className="hero__field"
        aria-hidden
        when="mount"
        keep
        enabled={webgl2}
        fallback={<div className="hero__field-still" />}
      >
        {() => (
          <DotGrid
            className="hero__field-live"
            dotSize={2.5}
            gap={21.5} /* a 24px perfboard pitch */
            shape="square"
            baseColor="#2a3038" /* steel at about 12% over graphite, pre-blended: `opacity` would dim the glow too */
            activeColor={brand.arc}
            fade={0.6}
            proximity={130}
            strength={0.7}
            bounce={0.5}
            tension={0.4}
            returnDuration={0.9}
            shockRadius={260}
            shockStrength={3}
            swell={0.6}
            stretch={0.4}
            glow={0.6}
            dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
          />
        )}
      </Enhance>

      <div className="hero__inner">
        <HeroTitle />
        <HeroArt artRef={artRef} lit={lit} />
        <div className="hero__side">
          <p className="hero__lede">{hero.lede}</p>
          <HeroCta />
        </div>
      </div>
      <HeroOutline artRef={artRef} interactionRef={heroRef} onLit={setLit} />
    </section>
  );
}
