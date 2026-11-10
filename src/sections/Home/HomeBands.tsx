import { mission, partners, partnersBand } from "../../content";
import photos from "../../photos.json";
import "./HomeBands.css";

const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;

// The home page under the landing: what we are for, and who we work with. No effects.
export function HomeBands() {
  // Two columns of photos for the reel, dealt out alternately so each gets a mix.
  const columns = [photos.filter((_, index) => index % 2 === 0), photos.filter((_, index) => index % 2 === 1)];
  return (
    <>
      <section id="mission" className="home-band home-mission" aria-labelledby="mission-heading">
        <div className="wrap home-mission__grid">
          <div className="home-mission__text">
            <h2 id="mission-heading" className="home-title">{mission.title}</h2>
            <p className="home-mission__statement">{mission.statement}</p>
            <ul className="home-mission__points">
              {mission.points.map((point) => (
                <li key={point.title}>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </li>
              ))}
            </ul>
            <div className="home-mission__links">
              <a className="home-link" href="/photos/">See the gallery <Arrow /></a>
            </div>
          </div>
          {/* Two columns of photos drifting in opposite directions. Each column holds its photos
              twice so the loop is seamless; the second copy is hidden from screen readers. */}
          <a className="home-reel" href="/photos/" aria-label="See the gallery">
            {columns.map((column, side) => (
              <div className="home-reel__col" data-dir={side === 0 ? "up" : "down"} key={side}>
                {[0, 1].map((copy) => (
                  <div className="home-reel__set" key={copy} aria-hidden={copy === 1 ? true : undefined}>
                    {column.map((item) => (
                      <img key={item.id} src={item.src} srcSet={item.srcSet} sizes="(max-width: 999px) 46vw, 300px" alt={copy === 0 ? item.alt : ""}
                        width={item.width} height={item.height} loading="lazy" decoding="async" />
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </a>
        </div>
      </section>

      <section className="home-band home-partners" aria-labelledby="partners-heading">
        <div className="wrap">
          <div className="home-partners__head">
            <h2 id="partners-heading" className="home-title">{partnersBand.title}</h2>
            <p>{partnersBand.note}</p>
          </div>
          {partners.length > 0 && (
            <ul className="home-partners__list">
              {partners.map((partner) => {
                const mark = partner.logo
                  ? <img src={partner.logo.src} alt={partner.name} width={partner.logo.width} height={partner.logo.height} loading="lazy" decoding="async" />
                  : <span>{partner.name}</span>;
                const square = partner.logo && partner.logo.width / partner.logo.height < 1.4;
                return <li key={partner.name} className={square ? "is-square" : undefined} style={partner.tile ? { ["--tile" as string]: partner.tile } : undefined}>{partner.href ? <a href={partner.href} target="_blank" rel="noopener">{mark}</a> : mark}</li>;
              })}
            </ul>
          )}
          <div className="home-partners__invite">
            <p>{partnersBand.invite}</p>
            <a className="button button--blue" href={partnersBand.cta.href}>{partnersBand.cta.label}<Arrow /></a>
          </div>
        </div>
      </section>
    </>
  );
}
