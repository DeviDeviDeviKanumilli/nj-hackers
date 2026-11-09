import { mission, partners, partnersBand } from "../../content";
import photos from "../../photos.json";
import "./HomeBands.css";

const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;

// The home page under the landing: what we are for, and who we work with. No effects.
export function HomeBands() {
  const photo = photos.find((item) => item.id === "community-01")!;
  return (
    <>
      <section className="home-band home-mission" aria-labelledby="mission-heading">
        <div className="wrap">
          <div className="home-mission__top">
            <div>
              <h2 id="mission-heading" className="home-title">{mission.title}</h2>
              <p className="home-mission__statement">{mission.statement}</p>
              <a className="home-link" href={mission.link.href}>{mission.link.label} <Arrow /></a>
            </div>
            <figure className="home-mission__photo">
              <img src={photo.src} srcSet={photo.srcSet} sizes="(max-width: 999px) 92vw, 520px" alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async" />
            </figure>
          </div>
          <ul className="home-mission__points">
            {mission.points.map((point) => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </li>
            ))}
          </ul>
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
                return <li key={partner.name}>{partner.href ? <a href={partner.href} rel="noopener">{mark}</a> : mark}</li>;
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
