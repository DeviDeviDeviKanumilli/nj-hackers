import { lazy, useEffect, useState, type ReactNode } from "react";
import { Enhance } from "../../lib/Enhance";
import { brand } from "../../lib/brand";
import { useFinePointer, useWebGL2 } from "../../lib/media";
import { hero } from "../../content";
import { cue, sincePowerOn } from "./power-on";

const Magnet = lazy(() => import("../../components/reactbits/Magnet/Magnet"));
const ElectricBorder = lazy(() => import("../../components/reactbits/ElectricBorder/ElectricBorder"));

// The one call to action: the real link, always. Once the page is live it leans toward a mouse
// (Magnet, fine pointers only) and its frame powers on with a filament sweep (ElectricBorder)
// just after the outline and the headline start, so all three land together.
export function HeroCta() {
  const webgl2 = useWebGL2();
  const link = (
    <a className="button hero-cta__link" href={hero.cta.href}>
      {hero.cta.label}
    </a>
  );
  return (
    <Enhance className="hero-cta" when="mount" fallback={link}>
      {() => <LiveCta electric={webgl2}>{link}</LiveCta>}
    </Enhance>
  );
}

function LiveCta({ electric, children }: { electric: boolean; children: ReactNode }) {
  const fine = useFinePointer();
  const [armed, setArmed] = useState(() => sincePowerOn() >= cue.cta);
  useEffect(() => {
    if (armed) return;
    const id = window.setTimeout(() => setArmed(true), Math.max(0, cue.cta - sincePowerOn()));
    return () => window.clearTimeout(id);
  }, [armed]);

  return (
    <Magnet
      disabled={!fine}
      padding={72}
      magnetStrength={4}
      maxOffset={14}
      scale={1.02}
      spring={{ stiffness: 220, damping: 18 }}
      wrapperClassName="hero-cta__magnet"
    >
      {electric ? (
        <ElectricBorder
          className="hero-cta__frame"
          active={armed}
          theme="dark"
          color={brand.filament}
          glowColor={brand.copper}
          borderRadius={4}
          offset={3}
          thickness={1.4}
          strands={3}
          chaos={0.35}
          spread={0.35}
          glow={0.8}
          intensity={0.9}
          arcs={1}
          flicker={0.35}
          speed={0.8}
          cursorRadius={70}
          interactive
        >
          {children}
        </ElectricBorder>
      ) : (
        children
      )}
    </Magnet>
  );
}
