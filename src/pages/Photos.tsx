import { useEffect, useRef, useState, type MouseEvent, type KeyboardEvent } from "react";
import { GlitchBand, SpotGlitch } from "./PageGlitch";
import { useReveal } from "./useReveal";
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

export function Photos() {
  const revealRef = useReveal<HTMLElement>();
  const [active, setActive] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = active === null ? null : photos[active];
  const viewing = active !== null;

  // Warm the neighboring photos so moving through the viewer stays responsive.
  useEffect(() => {
    if (active === null) return;
    [photos[active - 1], photos[active + 1]].filter(Boolean).forEach((item) => {
      const image = new Image();
      image.src = item.large;
    });
  }, [active]);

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
      <SpotGlitch />
      <GlitchBand className="gallery-head">
        <h1>Gallery</h1>
        <div>
          <p>A few moments from our community. Projects, presentations, and the people we meet along the way.</p>
          <p className="gallery-head__count">{photos.length} photos</p>
        </div>
      </GlitchBand>
      {/* A tiled wall on a grid of 4:3 cells: landscapes take one cell, portraits two stacked,
          and the opening photo plus one more take a 2×2 block. */}
      <ul className="gallery">
        {photos.map((item, index) => (
          <li key={item.id} data-size={tileSize(item, index)}>
            <a href={item.large} onClick={(event) => open(event, index)} aria-label={`View photo: ${item.alt}`}>
              <img src={item.src} srcSet={item.srcSet} sizes="(max-width: 700px) 92vw, (max-width: 1300px) 48vw, 620px"
                alt={item.alt} width={item.width} height={item.height} loading={index < 6 ? "eager" : "lazy"} decoding="async" />
              <span className="gallery__caption" aria-hidden="true">{item.caption}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="gallery-credit">Photos shared by the NJ Hackers community.</p>

      <dialog ref={dialog} className="photo-viewer" aria-label="Community photo viewer" onClose={() => setActive(null)} onCancel={() => setActive(null)} onKeyDown={keyDown}
        onClick={(event) => { if (event.target === event.currentTarget) setActive(null); }}>
        {selected && <div className="photo-viewer__inner">
          <header className="photo-viewer__header">
            <p aria-live="polite">{active! + 1} / {photos.length}</p>
            <button type="button" autoFocus onClick={() => setActive(null)} aria-label="Close photo">Close <span aria-hidden="true">×</span></button>
          </header>
          <div className="photo-viewer__stage">
            <button type="button" className="photo-viewer__arrow" disabled={active === 0} onClick={() => setActive(Math.max(0, active! - 1))} aria-label="Previous photo"><Chevron flip /></button>
            <img key={selected.id} className="photo-viewer__image" src={selected.large} alt={selected.alt} width={selected.width} height={selected.height} />
            <button type="button" className="photo-viewer__arrow" disabled={active === photos.length - 1} onClick={() => setActive(Math.min(photos.length - 1, active! + 1))} aria-label="Next photo"><Chevron /></button>
          </div>
          <p className="photo-viewer__caption">{selected.caption}</p>
        </div>}
      </dialog>
    </article>
  );
}
