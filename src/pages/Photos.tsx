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

  const photo = (index: number, featured = false) => {
    const item = photos[index];
    return (
      <figure className={featured ? "photo photo--featured" : "photo"} key={item.id}>
        <a href={item.large} onClick={(event) => open(event, index)} aria-label={`View photo: ${item.alt}`}>
          <img src={item.src} srcSet={item.srcSet} sizes={featured ? "(max-width: 1080px) 92vw, 968px" : "(max-width: 650px) 90vw, (max-width: 1080px) 44vw, 472px"}
            alt={item.alt} width={item.width} height={item.height} loading={featured ? "eager" : "lazy"} decoding="async" />
        </a>
        <figcaption><span>{item.caption}</span><span className="photo__index">{String(index + 1).padStart(2, "0")}</span></figcaption>
      </figure>
    );
  };

  return (
    <article className="content-page photos-page">
      <header className="page-intro">
        <p className="eyebrow">Photos</p>
        <h1>Made together.</h1>
        <p className="page-intro__note">A few moments from our community. Projects, presentations, and the people we meet along the way.</p>
      </header>
      {photo(0, true)}
      <div className="photo-section-label"><h2>From the community</h2><p>At events, at hackathons, and in between.</p></div>
      <div className="photo-grid">{photos.slice(1).map((_, index) => photo(index + 1))}</div>
      <p className="photo-credit">Photos shared by the NJ Hackers community.</p>

      <dialog ref={dialog} className="photo-viewer" aria-label="Community photo viewer" onClose={() => setActive(null)} onCancel={() => setActive(null)} onKeyDown={keyDown}
        onClick={(event) => { if (event.target === event.currentTarget) setActive(null); }}>
        {selected && <div className="photo-viewer__inner">
          <header className="photo-viewer__header"><p>{selected.caption}</p><button type="button" autoFocus onClick={() => setActive(null)} aria-label="Close photo">Close <span aria-hidden="true">×</span></button></header>
          <img key={selected.id} className="photo-viewer__image" src={selected.large} alt={selected.alt} width={selected.width} height={selected.height} />
          <div className="photo-viewer__nav">
            <button type="button" disabled={active === 0} onClick={() => setActive(Math.max(0, active! - 1))}>Previous</button>
            <p aria-live="polite">{active! + 1} / {photos.length}</p>
            <button type="button" disabled={active === photos.length - 1} onClick={() => setActive(Math.min(photos.length - 1, active! + 1))}>Next</button>
          </div>
        </div>}
      </dialog>
    </article>
  );
}
