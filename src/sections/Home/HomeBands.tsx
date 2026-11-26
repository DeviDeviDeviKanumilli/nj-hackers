import { useEffect } from "react";
import { leads, mission, partners, partnersBand, sponsors, sponsorsBand, team, teamBand, volunteers, type Member, type Partner } from "../../content";
import photos from "../../photos.json";
import "./HomeBands.css";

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

// One row of people drifting sideways on a loop, like the photo reel above, or holding still
// (`still`, the leads and liaisons). A moving row holds the people twice so the loop is seamless (the second
// copy is hidden from screen readers). It pauses while pointed at or focused, and under reduced
// motion it holds still and scrolls by hand instead.
function People({ members, label, still = false, cols }: { members: Member[]; label: string; still?: boolean; cols?: number }) {
  // A short row is repeated within each copy so one copy is always wider than the screen.
  const repeat = still ? 1 : Math.max(1, Math.ceil(10 / members.length));
  const set = Array.from({ length: repeat }, () => members).flat();
  const card = (member: Member, index: number, copy: number) => (
    <li key={`${copy}-${index}`} className={member.placeholder ? "is-empty" : undefined} aria-hidden={copy > 0 || index >= members.length ? true : undefined}>
      <div className="home-team__photo">
        {member.photo ? <img src={member.photo} alt={copy > 0 || index >= members.length ? "" : member.name ?? member.role} width={400} height={400} loading="lazy" decoding="async" /> : <span aria-hidden="true">{member.placeholder ? "" : initials(member.name)}</span>}
      </div>
      {member.name
        ? <><h3>{member.href && copy === 0 ? <a href={member.href} target="_blank" rel="noopener">{member.name}</a> : member.name}</h3><p>{member.role}</p></>
        : <h3>{member.role}</h3>}
    </li>
  );
  return (
    <div className="home-team__rail" data-still={still ? "" : undefined}>
      <ul className="home-team__list" aria-label={label} style={{ ["--count" as string]: set.length, ["--cols" as string]: cols ?? set.length }}>
        {(still ? [0] : [0, 1]).flatMap((copy) => set.map((member, index) => card(member, index, copy)))}
      </ul>
    </div>
  );
}

// The still rows share one column count, so the leads and the volunteers line up card for card.
const stillCols = Math.max(leads.length, volunteers.length);

const initials = (name = "") => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

// The home page under the landing: what we are for, who we work with, who backs us, and who we are. No effects.
// Partners, sponsors and team expand out as they scroll up into view (see HomeBands.css).
function useExpandingBands() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bands = Array.from(document.querySelectorAll<HTMLElement>(".home-partners, .home-sponsors, .home-team"));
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

// The photo reel and the team row loop forever; they stop while they're off screen, so a phone
// isn't redrawing them for nobody.
function usePauseOffscreen() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const loops = Array.from(document.querySelectorAll<HTMLElement>(".home-reel, .home-team__rail:not([data-still])"));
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

export function HomeBands() {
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
        <section className="home-band home-team" aria-labelledby="team-heading">
          <div className="wrap">
            <div className="home-band__head">
              <h2 id="team-heading" className="home-title">{teamBand.title}</h2>
              <p>{teamBand.note}</p>
            </div>
            <People members={team} label="The team" />
            {leads.length > 0 && <>
              <h3 className="home-team__group" id="leads-heading">Leads and liaisons</h3>
              <People members={leads} label="Leads and liaisons" still cols={stillCols} />
            </>}
            {volunteers.length > 0 && <>
              <h3 className="home-team__group" id="volunteers-heading">Volunteers</h3>
              <People members={volunteers} label="Volunteers" still cols={stillCols} />
            </>}
          </div>
        </section>
      )}
    </>
  );
}
