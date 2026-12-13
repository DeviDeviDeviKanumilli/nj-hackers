import { lazy, useEffect } from "react";
import { getInvolved, leads, mission, partners, partnersBand, sponsors, sponsorsBand, team, teamBand, volunteers, type Member, type Partner } from "../../content";
import photos from "../../photos.json";
import { Rift } from "../../components/Rift";
import { Enhance } from "../../lib/Enhance";
import "../../components/ascii/ascii.css";
import "./HomeBands.css";

// The spinning ASCII coin on the closing card (src/components/ascii), loaded as it comes near.
// Until then, and when saving data or without JavaScript, the monogram itself stands in.
const AsciiCoin = lazy(() => import("../../components/ascii/AsciiCoin"));
const coinStill = <div className="ascii ascii-coin" aria-hidden="true"><img className="ascii-coin__still" src="/art/mark-nj-gothic.svg" alt="" width={512} height={512} loading="lazy" decoding="async" /></div>;

const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;

// A row of logo tiles, each on its logo's own background colour.
function Logos({ items }: { items: (Partner & { placeholder?: boolean })[] }) {
  return (
    <ul className="home-logos">
      {items.map((item, index) => {
        if (item.placeholder) return <li key={index} className="is-empty"><span>{item.name}</span></li>;
        const mark = item.logo
          ? <img src={item.logo.src} alt={item.name} width={item.logo.width} height={item.logo.height} loading="lazy" decoding="async" />
          : <span>{item.name}</span>;
        const square = item.logo && item.logo.width / item.logo.height < 1.4;
        return <li key={item.name} className={square ? "is-square" : undefined} style={item.tile ? { ["--tile" as string]: item.tile } : undefined}>{item.href ? <a href={item.href} target="_blank" rel="noopener">{mark}</a> : mark}</li>;
      })}
    </ul>
  );
}

// One person: a round portrait, then their name and role (or the role alone until a name is filled in).
function Person({ member }: { member: Member }) {
  return (
    <li className={`staff__card${member.placeholder ? " is-empty" : ""}`}>
      <div className="home-team__photo">
        {member.photo ? <img src={member.photo} alt={member.name ?? member.role} width={400} height={400} loading="lazy" decoding="async" /> : <span aria-hidden="true">{member.placeholder ? "" : initials(member.name)}</span>}
      </div>
      {member.name
        ? <><h3>{member.href ? <a href={member.href} target="_blank" rel="noopener">{member.name}</a> : member.name}</h3><p>{member.role}</p></>
        : <h3>{member.role}</h3>}
    </li>
  );
}

// The staff as a masthead, like the credits page of a magazine: one quiet row per group, the group's
// name on the left and its people on the right, with hairlines between.
function Staff() {
  const groups = [
    { key: "founders", title: "Founders", people: team.filter((m) => m.role === "Founder") },
    { key: "core", title: "Core team", people: team.filter((m) => m.role !== "Founder") },
    { key: "regional", title: "Regional leads", people: leads.filter((m) => /regional/i.test(m.role)) },
    // Under the "Sponsorships and partnerships" heading, the liaisons' cards just say "Liaison".
    { key: "partnerships", title: "Sponsorships and partnerships", people: leads.filter((m) => !/regional/i.test(m.role)).map((m) => ({ ...m, role: m.role.replace(/^Sponsorships and Partnerships /, "") })) },
    { key: "volunteers", title: "Volunteers", people: volunteers },
  ].filter((g) => g.people.length > 0);
  return (
    <div className="staff">
      {groups.map((group) => (
        <section key={group.key} className="staff__row" aria-labelledby={`staff-${group.key}`}>
          <h3 className="staff__label" id={`staff-${group.key}`}>{group.title}</h3>
          <ul className="staff__people">
            {group.people.map((member, i) => <Person key={i} member={member} />)}
          </ul>
        </section>
      ))}
      <p className="staff__join">Want to help run NJ Hackers? <a href="/get-involved/">Join the team <span aria-hidden="true">→</span></a></p>
    </div>
  );
}

const initials = (name = "") => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

// The home page under the landing: what we are for, who we work with, who backs us, and who we are. No effects.
// Partners and sponsors expand out as they scroll up into view (see HomeBands.css).
function useExpandingBands() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bands = Array.from(document.querySelectorAll<HTMLElement>(".home-partners, .home-sponsors"));
    let queued = 0;
    const update = () => {
      queued = 0;
      const h = window.innerHeight;
      for (const band of bands) {
        const top = band.getBoundingClientRect().top;
        // 0 as its top enters at the bottom of the screen, 1 once it nears the top.
        const p = Math.min(1, Math.max(0, (h - top) / (h * 0.8)));
        // Ease out, so it opens quickly at first and settles into place.
        band.style.setProperty("--p", (1 - Math.pow(1 - p, 2.2)).toFixed(3));
      }
    };
    const onScroll = () => { if (!queued) queued = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(queued);
      bands.forEach((band) => band.style.removeProperty("--p"));
    };
  }, []);
}

// The photo reel loops forever; it stops while it's off screen, so a phone isn't redrawing it for
// nobody.
function usePauseOffscreen() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const loops = Array.from(document.querySelectorAll<HTMLElement>(".home-reel"));
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) delete el.dataset.offscreen;
        else el.dataset.offscreen = "";
      }
    }, { rootMargin: "100px 0px" });
    loops.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

export function HomeBands({ dark = false }: { dark?: boolean }) {
  useExpandingBands();
  usePauseOffscreen();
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
          {partners.length > 0 && <Logos items={partners} />}
        </div>
      </section>

      {/* Sponsors, then the team. The sponsors band carries on over the top of the team band, then
          tears open and peels back; both bands hold still on screen for a stretch of scrolling while
          it does (Rift.css). */}
      <div className="rift-pin">
        <div className="rift-pin__stage">
          {sponsors.length > 0 && (
            <section className="home-band home-sponsors" aria-labelledby="sponsors-heading">
              <div className="wrap">
                <div className="home-band__head">
                  <h2 id="sponsors-heading" className="home-title">{sponsorsBand.title}</h2>
                  <p>{sponsorsBand.note}</p>
                </div>
                <Logos items={sponsors} />
              </div>
            </section>
          )}

          {team.length > 0 && (
            <section id="team" className="home-band home-team has-rift" aria-labelledby="team-heading">
              <Rift color={dark ? "#303030" : "#a3a3a3"} />
              <div className="wrap">
                <div className="home-band__head">
                  <h2 id="team-heading" className="home-title">{teamBand.title}</h2>
                  <p>{teamBand.note}</p>
                </div>
                <Staff />
              </div>
            </section>
          )}
        </div>
        {team.length > 0 && <div className="rift-pin__hold" aria-hidden="true" />}
      </div>

      {/* The close: every photo from the gallery as a wall, the invitation on a card in front. */}
      <section className="home-close" aria-labelledby="close-heading">
        <ul className="home-close__wall" aria-hidden="true">
          {photos.map((item) => <li key={item.id}>
            <img src={item.src} srcSet={item.srcSet} sizes="(max-width: 899px) 34vw, 260px" alt="" width={item.width} height={item.height} loading="lazy" decoding="async" />
          </li>)}
        </ul>
        <div className="home-close__card">
          <Enhance motion={false} keep margin="30% 0px" aria-hidden fallback={coinStill}>{() => <AsciiCoin />}</Enhance>
          <h2 id="close-heading" className="home-title">Come build with us.</h2>
          <p>{getInvolved.note}</p>
          <div className="home-close__actions">
            <a className="button" href="/get-involved/">Get involved <Arrow /></a>
            <a className="home-close__more" href="/competitions/">Hackathons and CTFs <Arrow /></a>
          </div>
        </div>
      </section>
    </>
  );
}
