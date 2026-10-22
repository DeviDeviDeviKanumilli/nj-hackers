import { lazy, type ReactNode } from "react";
// ClickSpark wraps the prerendered page and renders its children unchanged on the server, so it is
// imported directly (not lazily, not through <Enhance>, which would swap the whole site).
import ClickSpark from "../../components/reactbits/ClickSpark/ClickSpark";
import { Enhance } from "../../lib/Enhance";
import { useFinePointer, useReducedMotion } from "../../lib/media";
import { brand } from "../../lib/brand";
import "./GlobalEffects.css";

const Noise = lazy(() => import("../../components/reactbits/Noise/Noise"));

// Canvas colours must be literal. Filament leads; copper and the arc blue keep some of every burst
// visible on the light paper bands, where filament alone would vanish.
const SPARKS = [brand.filament, brand.copper, brand.filament, brand.arc];

export function GlobalEffects({ children }: { children?: ReactNode }) {
  // True while prerendering and hydrating, then the visitor's real setting: sparks stay off for
  // anyone who asked for less motion.
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  return (
    <>
      <ClickSpark
        className="fx-sparks"
        sparkColor={SPARKS}
        shape="streak"
        sparkSize={12}
        sparkRadius={32}
        sparkCount={9}
        sparkWidth={2.2}
        duration={520}
        easing="ease-out"
        randomness={0.45}
        gravity={0.4}
        glow={0.6}
        disabled={reduced}
      >
        {children}
      </ClickSpark>

      {/* One grain over the whole page. when="mount": a fixed overlay has no position of its own to
          come near. motion={false}: under reduced motion Noise paints its grain once and holds it. */}
      <Enhance when="mount" motion={false} aria-hidden fallback={null}>
        {() => <Noise className="fx-grain" fixed zIndex={90} opacity={0.15} blendMode="normal" contrast={0.75} fps={fine ? 8 : 0} />}
      </Enhance>
    </>
  );
}
