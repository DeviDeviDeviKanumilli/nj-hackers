import { lazy, useEffect, useRef, useState, type RefObject } from "react";
import { why } from "../../content";
import { brand } from "../../lib/brand";
import { Enhance } from "../../lib/Enhance";
import { useDesktop, useWebGL2 } from "../../lib/media";
import "./Why.css";

const HalftoneReveal = lazy(() => import("../../components/reactbits/HalftoneReveal/HalftoneReveal"));
const ScrollReveal = lazy(() => import("../../components/reactbits/ScrollReveal/ScrollReveal"));

// The engraving is a 2000 x 1105 grayscale scan; phones get the 1200 px copy.
const ART_SRCSET = "/art/menlo-park-lab-800.webp 800w, /art/menlo-park-lab-1200.webp 1200w, /art/menlo-park-lab-2000.webp 2000w";
const ART_SIZES = "(min-width: 1000px) 54vw, 100vw";

// The halftone print starts from the exact file the <img> already loaded (no second download),
// and only once it has decoded, so the canvas never has to show an empty sheet.
function useDecodedArt(img: RefObject<HTMLImageElement | null>, wanted: boolean): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const el = img.current;
    if (!wanted || !el) return;
    let live = true;
    const ready = () => {
      el.decode()
        .then(() => live && setSrc(el.currentSrc || el.src))
        .catch(() => {});
    };
    if (el.complete && el.naturalWidth) ready();
    else el.addEventListener("load", ready, { once: true });
    return () => {
      live = false;
      el.removeEventListener("load", ready);
    };
  }, [img, wanted]);
  return src;
}

// Newsprint: the engraving as ink dots on the band's own paper. Under the cursor the dots swell
// back into the real 1880 drawing. The canvas fades in over the static picture once it has drawn.
function Print({ src, section, desktop }: { src: string; section: RefObject<HTMLElement | null>; desktop: boolean }) {
  const [ready, setReady] = useState(false);
  return (
    <HalftoneReveal
      src={src}
      eventTarget={section}
      onReady={() => setReady(true)}
      className={ready ? "why-print is-ready" : "why-print"}
      fit="cover"
      mode="mono"
      shape="dot"
      cellSize={desktop ? 4.5 : 3.5}
      angle={45}
      dotScale={0.7}
      inkColor={brand.graphite}
      paperColor={brand.paper}
      contrast={1.15}
      brightness={0.06}
      revealRadius={desktop ? 130 : 96}
      softness={0.7}
      linger={1.2}
      clickBurst={false}
      wander={false}
      intro={false}
    />
  );
}

export function Why() {
  const sectionRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const desktop = useDesktop();
  const webgl2 = useWebGL2();
  const src = useDecodedArt(imgRef, webgl2);

  return (
    <section
      ref={sectionRef}
      id="why"
      data-nav-section="#why"
      className="band theme-light why"
      aria-labelledby="why-heading"
    >
      <div className="why-grid">
        <h2 id="why-heading" className="title why-title">
          {why.title}
        </h2>

        <Enhance
          className="why-say"
          keep
          fallback={<p className="why-statement">{why.statement}</p>}
        >
          {() => (
            <ScrollReveal
              as="p"
              containerClassName="why-statement"
              textClassName="why-statement-text"
              splitBy="words"
              effect="fade"
              enableBlur
              blurStrength={3}
              baseOpacity={0.18}
              baseRotation={0}
              stagger={0.05}
              smoothing={0.3}
              highlightColor={brand.copper}
              wordAnimationEnd="bottom 60%"
            >
              {why.statement}
            </ScrollReveal>
          )}
        </Enhance>

        <figure className="why-figure">
          <div className="why-plate">
            <img
              ref={imgRef}
              className="why-plate-img"
              src="/art/menlo-park-lab-1200.webp"
              srcSet={ART_SRCSET}
              sizes={ART_SIZES}
              width={2000}
              height={1105}
              alt={why.art}
              loading="lazy"
              decoding="async"
            />
            <Enhance className="why-plate-fx" aria-hidden fallback={null} enabled={webgl2 && src !== null}>
              {() => <Print src={src!} section={sectionRef} desktop={desktop} />}
            </Enhance>
          </div>
          <figcaption className="why-caption small">{why.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
