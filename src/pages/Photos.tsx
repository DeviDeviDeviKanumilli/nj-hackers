import { useEffect, useRef, useState, type MouseEvent, type KeyboardEvent } from "react";
import photos from "../photos.json";
import "./pages.css";
import "./Photos.css";

export function Photos() {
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
    <article className="photos-page">
      <header className="gallery-head">
        <h1>Made together.</h1>
        <div>
          <p>A few moments from our community. Projects, presentations, and the people we meet along the way.</p>
          <p className="gallery-head__count">{photos.length} photos</p>
        </div>
      </header>
      {/* Justified rows: every photo keeps its own shape, and each row fills the width at one height. */}
      <ul className="gallery">
        {photos.map((item, index) => (
          <li key={item.id} style={{ ["--r" as string]: (item.width / item.height).toFixed(4) }}>
            <a href={item.large} onClick={(event) => open(event, index)} aria-label={`View photo: ${item.alt}`}>
              <img src={item.src} srcSet={item.srcSet} sizes="(max-width: 650px) 60vw, (max-width: 1200px) 40vw, 480px"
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
