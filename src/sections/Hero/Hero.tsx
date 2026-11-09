import { lazy, useRef } from "react";
import { Enhance } from "../../lib/Enhance";
import { useFinePointer, useWebGL2 } from "../../lib/media";
import { brand } from "../../lib/brand";
import { hero } from "../../content";
import { HeroTitle } from "./HeroTitle";
import { HeroArt } from "./HeroArt";
import { HeroCta } from "./HeroCta";
import { GlitchFilter, useGlitch } from "./useGlitch";
import "./Hero.css";

const DotGrid = lazy(() => import("../../components/reactbits/DotGrid/DotGrid"));

export function Hero() {
  const webgl = useWebGL2();
  // The dot grid only reacts to a mouse, so touch screens keep the still dots and skip WebGL.
  const finePointer = useFinePointer();
  const heroRef = useRef<HTMLElement>(null);
  const artRef = useRef<HTMLElement>(null);
  const pink = useGlitch(heroRef);
  return (
    <section ref={heroRef} id="top" className="band theme-light hero" aria-labelledby="hero-heading">
      <Enhance className="hero__field" aria-hidden when="mount" enabled={webgl && finePointer} fallback={<div className="hero__field-still" />}>
        {() => <DotGrid className="hero__field-live" dotSize={2.5} gap={21.5} shape="square" baseColor={brand.dot} activeColor={pink ? brand.pink : brand.bolt} fade={0.6} proximity={130} strength={0.7} bounce={0.5} tension={0.4} returnDuration={0.9} shockRadius={260} shockStrength={3} swell={0.6} stretch={0.4} glow={0.6} dpr={Math.min(window.devicePixelRatio || 1, 1.25)} />}
      </Enhance>
      <GlitchFilter />
      <div className="hero__inner">
        <HeroTitle />
        <HeroArt artRef={artRef} />
        <div className="hero__side"><p className="hero__lede">{hero.lede}</p><HeroCta /></div>
      </div>
    </section>
  );
}
