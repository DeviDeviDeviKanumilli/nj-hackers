import { useEffect, useRef, useState, type MouseEvent, type KeyboardEvent, type PointerEvent } from "react";
import { useReveal } from "./useReveal";
import { TypingText } from "../experiments/heading-typing/TypingText";
import photos from "../photos.json";
import "./pages.css";
import "./Photos.css";

// Which block a photo takes. The big ones and the photo order (tools/prepare_photos.py) were
// chosen so the wall packs with no holes at 4 and at 2 columns; recheck if photos change.
const BIG = new Set([0, 14]);
function tileSize(item: { width: number; height: number }, index: number) {
  if (BIG.has(index)) return "big";
  return item.width / item.height < 0.95 ? "tall" : "wide";
}

// The width each photo is actually drawn at, for `sizes`, so phones fetch the 640px file instead
// of the 1200px one. A cell is a quarter of the page width (half on phones); object-fit: cover
// draws a wide photo in a tall block wider than the block, so that is allowed for.
function tileSizes(item: { width: number; height: number }, index: number) {
  const size = tileSize(item, index);
  const span = size === "big" ? 2 : 1;
  const boxRatio = size === "tall" ? 1.55 : 0.75; // block height / width
  const k = Math.max(1, boxRatio * (item.width / item.height)) * span;
  const f = (n: number) => n.toFixed(2);
  return `(max-width: 650px) calc((50vw - 24px) * ${f(k)}), (max-width: 1240px) calc((25vw - 28px) * ${f(k)}), ${Math.ceil(282 * k)}px`;
}

// The viewer shows a photo as large as the screen allows; phones get the 1200px file, not the 1800px one.
const VIEWER_SIZES = "(max-width: 700px) 100vw, min(100vw, 1800px)";

export function Photos() {
  const revealRef = useReveal<HTMLElement>();
  const [active, setActive] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = active === null ? null : photos[active];
  const viewing = active !== null;

  // Warm the neighboring photos so moving through the viewer stays responsive. Same srcset and
  // sizes as the viewer image, so the browser fetches exactly the file it will show.
  useEffect(() => {
    if (active === null) return;
    [photos[active - 1], photos[active + 1]].filter(Boolean).forEach((item) => {
      const image = new Image();
      image.sizes = VIEWER_SIZES;
      image.srcset = item.srcSet;
      image.src = item.large;
    });
  }, [active]);

  // Touch: swipe sideways for the next or previous photo, or down to close. The photo follows the
  // finger while it moves, and springs back if the swipe is too short.
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const image = useRef<HTMLImageElement>(null);
  const settle = (dx = 0, dy = 0) => {
    const el = image.current;
    if (!el) return;
    el.style.transition = dx || dy ? "none" : "transform 220ms var(--ease-out), opacity 220ms ease";
    el.style.transform = dx || dy ? `translate(${dx}px, ${Math.max(0, dy)}px)` : "";
    el.style.opacity = dy > 0 ? String(Math.max(0.4, 1 - dy / 400)) : "";
  };
  const swipeStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  const swipeMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    // Lock to whichever way the finger is mostly going.
    if (Math.abs(dx) > Math.abs(dy)) settle(dx, 0); else settle(0, dy);
  };
  const swipeEnd = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || event.pointerId !== start.id || active === null) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    settle();
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      setActive(dx < 0 ? Math.min(photos.length - 1, active + 1) : Math.max(0, active - 1));
    } else if (dy > 90 && dy > Math.abs(dx) * 1.2) {
      setActive(null);
    }
  };

  useEffect(() => {
    if (viewing && !dialog.current?.open) dialog.current?.showModal();
    if (!viewing && dialog.current?.open) dialog.current.close();
  }, [viewing]);

  useEffect(() => {
    if (!viewing) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = previous; };
  }, [viewing]);

  const open = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setActive(index);
  };
  const keyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (active === null) return;
    if (event.key === "ArrowRight") { event.preventDefault(); setActive(Math.min(photos.length - 1, active + 1)); }
    if (event.key === "ArrowLeft") { event.preventDefault(); setActive(Math.max(0, active - 1)); }
  };

  const Chevron = ({ flip = false }: { flip?: boolean }) => (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M6 3l5 5-5 5" /></svg>
  );

  return (
    <article ref={revealRef} className="photos-page">
      <div className="wrap gallery-body">
      <h1 className="title typing-gallery-title" aria-label="Gallery"><TypingText text="Gallery" /></h1>
      {/* A tiled wall on a grid of 4:3 cells: landscapes take one cell, portraits two stacked,
          and the opening photo plus one more take a 2×2 block. */}
      <ul className="gallery">
        {photos.map((item, index) => (
          <li key={item.id} data-size={tileSize(item, index)}>
            <a href={item.large} onClick={(event) => open(event, index)} aria-label={`View photo: ${item.alt}`}>
              {/* All eager, so the wall never fills in as you scroll; the first rows get the bandwidth first. */}
              <img src={item.src} srcSet={item.srcSet} sizes={tileSizes(item, index)}
                alt={item.alt} width={item.width} height={item.height} loading="eager" decoding="async" fetchPriority={index < 6 ? "high" : "low"} />
              <span className="gallery__caption" aria-hidden="true">{item.caption}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="gallery-credit">Photos shared by the NJ Hackers community.</p>
      </div>

      <dialog ref={dialog} className="photo-viewer" aria-label="Community photo viewer" onClose={() => setActive(null)} onCancel={() => setActive(null)} onKeyDown={keyDown}
        onClick={(event) => { if (event.target === event.currentTarget) setActive(null); }}>
        {selected && <div className="photo-viewer__inner">
          <header className="photo-viewer__header">
            <p aria-live="polite">{active! + 1} / {photos.length}</p>
            <button type="button" autoFocus onClick={() => setActive(null)} aria-label="Close photo">Close <span aria-hidden="true">×</span></button>
          </header>
          <div className="photo-viewer__stage" onPointerDown={swipeStart} onPointerMove={swipeMove} onPointerUp={swipeEnd} onPointerCancel={() => { swipe.current = null; settle(); }}>
            <button type="button" className="photo-viewer__arrow" disabled={active === 0} onClick={() => setActive(Math.max(0, active! - 1))} aria-label="Previous photo"><Chevron flip /></button>
            <img ref={image} key={selected.id} className="photo-viewer__image" src={selected.large} srcSet={selected.srcSet} sizes={VIEWER_SIZES}
              alt={selected.alt} width={selected.width} height={selected.height} draggable={false} />
            <button type="button" className="photo-viewer__arrow" disabled={active === photos.length - 1} onClick={() => setActive(Math.min(photos.length - 1, active! + 1))} aria-label="Next photo"><Chevron /></button>
          </div>
          <p className="photo-viewer__caption">{selected.caption}</p>
        </div>}
      </dialog>
    </article>
  );
}
