import { lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { Enhance } from "../../lib/Enhance";
import { brand } from "../../lib/brand";
import { useFinePointer, useWebGL2 } from "../../lib/media";
import { madeInNJ, madeTitle, type Invention } from "../../content";
import "./MadeInNJ.css";

const Counter = lazy(() => import("../../components/reactbits/Counter/Counter"));
const Lightning = lazy(() => import("../../components/reactbits/Lightning/Lightning"));
const CursorGrid = lazy(() => import("../../components/reactbits/CursorGrid/CursorGrid"));
const Radar = lazy(() => import("../../components/reactbits/Radar/Radar"));
const FaultyTerminal = lazy(() => import("../../components/reactbits/FaultyTerminal/FaultyTerminal"));
const TextType = lazy(() => import("../../components/reactbits/TextType/TextType"));

const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

// Each invention gets a live plate, warm to cool across time: Edison's spark, the transistor's
// circuit, the hiss Penzias and Wilson picked up, the Unix terminal. The stills are what reduced
// motion, no WebGL and the prerendered page show.
const art: Record<Invention["art"], { still: string; live: () => ReactNode; margin?: string }> = {
  lightning: {
    still: "made-still--bolt",
    // Heavy shaders compile while the visitor is still further up the page.
    margin: "150% 0px",
    live: () => (
      <Lightning color={brand.filament} bolts={1} xOffset={0.4} branches={0.6} speed={0.6} flicker={0.3} glow={0.9} intensity={0.9} fade={0.12} dpr={dpr()} />
    ),
  },
  grid: {
    still: "made-still--grid",
    live: () => (
      <CursorGrid cellSize={28} gridStyle="lines" gridColor={brand.copper} gridOpacity={0.16} color={brand.filament} maxOpacity={0.9} fillOpacity={0.06} lineWidth={1} radius={120} falloff="smooth" highlight="area" holdTime={300} fadeDuration={1100} spotlight={0.5} clickPulse pulseSpeed={520} ambient={0.08} edgeFade={0.18} />
    ),
  },
  radar: {
    still: "made-still--radar",
    live: () => (
      <Radar color={brand.arc} backgroundColor="transparent" mode="sweep" speed={0.6} trail={0.45} scale={1.3} centerX={0.68} centerY={0.4} ringCount={5} spokeCount={8} ticks targets={2} clutter={0.5} glow={1.2} brightness={1.25} gridOpacity={0.9} grain={0.06} fade={0.1} dpr={dpr()} />
    ),
  },
  terminal: {
    still: "made-still--terminal",
    margin: "150% 0px",
    live: () => (
      <FaultyTerminal tint={brand.arc} glyphs="characters" scale={1.5} gridMul={[2, 1]} digitSize={1.6} timeScale={0.25} brightness={0.85} glow={0.6} persistence={0.6} scramble={0.35} scanlineIntensity={0.3} glitchAmount={0.6} flickerAmount={0.5} chromaticAberration={0} curvature={0.12} vignette={0.35} mouseGlow={0.5} clickEffect="degauss" variation={1} dpr={dpr()} />
    ),
  },
};

export function MadeInNJ() {
  const webgl2 = useWebGL2();
  const fine = useFinePointer();
  const [year, setYear] = useState(madeInNJ[0].year);
  const list = useRef<HTMLOListElement>(null);

  // Touch screens have no hover: the plate in the middle of the screen sets the year instead.
  useEffect(() => {
    if (fine || !list.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setYear(Number((e.target as HTMLElement).dataset.year));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    list.current.querySelectorAll("li").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, [fine]);

  return (
    <section className="band theme-dark made" data-nav-section="#why" aria-labelledby="made-heading">
      <div className="wrap">
        <div className="made__head">
          <h2 id="made-heading" className="title">{madeTitle}</h2>
          <Enhance className="made__year" aria-hidden when="mount" fallback={<span>{year}</span>}>
            {() => (
              <Counter value={year} format={{ useGrouping: false }} fontSize="inherit" direction="auto" duration={0.8} bounce={0.15} stagger={0.05} fade={0.25} />
            )}
          </Enhance>
        </div>

        <ol ref={list} className="made__tiles">
          {madeInNJ.map((item) => {
            const fx = art[item.art];
            return (
              <li
                key={item.year}
                className={`made-tile made-tile--${item.art}`}
                data-year={item.year}
                onPointerEnter={() => setYear(item.year)}
              >
                <Enhance className="made-tile__fx" aria-hidden enabled={webgl2} margin={fx.margin} fallback={<span className={`made-still ${fx.still}`} />}>
                  {fx.live}
                </Enhance>
                {item.art === "terminal" && (
                  <Enhance as="p" className="made-tile__prompt" aria-hidden fallback={<span>$ ./your-turn</span>}>
                    {() => (
                      <TextType as="span" text={["ls /usr/bell-labs", "make something", "./your-turn"]} prefix="$ " prefixColor={brand.filament} typingSpeed={60} variableSpeed={{ min: 40, max: 110 }} deletingSpeed={28} pauseDuration={1800} deleteMode="backspace" cursorStyle="block" cursorBlinkDuration={0.53} startOnVisible loop />
                    )}
                  </Enhance>
                )}
                <div className="made-tile__text">
                  <span className="made-tile__year">{item.year}</span>
                  <h3>{item.title}</h3>
                  <p className="made-tile__place">{item.place}</p>
                  <p className="made-tile__detail">{item.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
