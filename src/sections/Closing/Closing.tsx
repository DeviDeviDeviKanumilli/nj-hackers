import { Fragment, lazy } from "react";
import { closing } from "../../content";
import { brand } from "../../lib/brand";
import { Enhance } from "../../lib/Enhance";
import { useFinePointer, useMediaQuery, useWebGL2 } from "../../lib/media";
// The prerendered stand-ins below reuse these components' own classes, so their CSS ships with
// the page and swapping in the live effect moves nothing.
import "../../components/reactbits/FallingText/FallingText.css";
import "../../components/reactbits/CircularText/CircularText.css";
import "./Closing.css";

const FallingText = lazy(() => import("../../components/reactbits/FallingText/FallingText"));
const StickerPeel = lazy(() => import("../../components/reactbits/StickerPeel/StickerPeel"));
const CircularText = lazy(() => import("../../components/reactbits/CircularText/CircularText"));

const words = closing.title.split(/\s+/).filter(Boolean);
const HIGHLIGHT = ["Jersey"];
const highlighted = (word: string) => HIGHLIGHT.some((mark) => word.startsWith(mark));

// The same DOM FallingText renders before it falls (classes, spaces between words, highlight).
const restingHeadline = (
  <div className="falling-text closing-fall">
    <div className="falling-text__text">
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="falling-text__piece" data-piece="" data-highlight={highlighted(word) ? "" : undefined}>
            {word}
          </span>
        </Fragment>
      ))}
    </div>
  </div>
);

// Ring geometry. CircularText takes pixel sizes; Closing.css overrides them per breakpoint
// (--ring, --ring-font), which the letters follow because each one is positioned in ems and %.
const RING = { size: 344, fontSize: 13, repeat: 2, line: "rgb(149 162 169 / .32)" };
const ringGlyphs = Array.from({ length: RING.repeat }, () => Array.from(closing.ring)).flat();

// CircularText's own static markup (fill mode spaces glyphs evenly), for the prerender and for
// reduced motion. The live ring takes over with the same geometry and starts turning.
const restingRing = (
  <div
    className="circular-text closing-ring__text"
    style={{ width: RING.size, height: RING.size, fontSize: RING.fontSize, fontWeight: 400, color: brand.copper }}
  >
    <div className="circular-text__tilt">
      <div className="circular-text__plane">
        <span className="circular-text__line" style={{ borderWidth: 1, borderColor: RING.line }} />
        <div className="circular-text__ring">
          {ringGlyphs.map((glyph, i) => (
            <span
              key={i}
              className="circular-text__letter"
              style={{ transform: `rotate(${(360 / ringGlyphs.length) * i}deg)` }}
            >
              <span>{glyph}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const restingSeal = (
  <img className="closing-seal" src="/art/seal-512.webp" alt="" width={512} height={512} loading="lazy" decoding="async" />
);

// Big sticker for a mouse or trackpad on a screen with room for it; smaller, press-to-peel only on touch.
const BIG_STICKER = "(hover: hover) and (pointer: fine) and (min-width: 421px)";

export function Closing() {
  const fine = useFinePointer();
  const big = useMediaQuery(BIG_STICKER, false);
  const webgl2 = useWebGL2();

  return (
    <section id="end" className="band theme-dark closing" aria-labelledby="end-heading">
      <div className="wrap closing-grid">
        <div className="closing-copy">
          <h2 id="end-heading" className="sr-only">
            {closing.title}
          </h2>
          {/* The headline is set in loose type: click it and the words fall into a pile on the
              bench line, then fly back a few seconds after the pointer leaves. */}
          <Enhance className="closing-stage gothic" aria-hidden keep fallback={restingHeadline}>
            {() => (
              <FallingText
                className="closing-fall"
                text={closing.title}
                trigger="click"
                highlightWords={HIGHLIGHT}
                accentColor={brand.filament}
                gravity={1.1}
                bounciness={0.22}
                scatter={0.6}
                stagger={0.035}
                order="random"
                draggable={fine}
                mouseConstraintStiffness={0.2}
                cursorPush={0.6}
                restoreDelay={4}
                fontSize="inherit"
              />
            )}
          </Enhance>
          <p className="note closing-note">{closing.note}</p>
        </div>

        {/* The desk: the seal as a die-cut sticker you can peel (and, with a mouse, drag around),
            with the ring marking its home spot. All decoration; the content is on the left. */}
        <div className="closing-desk" aria-hidden="true">
          <Enhance className="closing-ring" keep fallback={restingRing}>
            {() => (
              <CircularText
                className="closing-ring__text"
                text={closing.ring}
                repeat={RING.repeat}
                size={RING.size}
                fontSize={RING.fontSize}
                fontWeight={400}
                color={brand.copper}
                ring
                ringColor={RING.line}
                spinDuration={40}
                direction="clockwise"
                onHover="slowDown"
              />
            )}
          </Enhance>
          <Enhance className="closing-sticker" keep enabled={webgl2} fallback={restingSeal}>
            {() => (
              <StickerPeel
                imageSrc="/art/seal-512.webp"
                width={big ? 232 : 168}
                rotate={-8}
                peelDirection={35}
                peelBackHoverPct={22}
                peelBackActivePct={42}
                curlRadius={14}
                finish="gloss"
                backColor={brand.snow}
                lightingIntensity={0.55}
                shadowIntensity={0.7}
                friction={0.55}
                bounce={0.3}
                draggable={fine}
                dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
              />
            )}
          </Enhance>
        </div>
      </div>
    </section>
  );
}
