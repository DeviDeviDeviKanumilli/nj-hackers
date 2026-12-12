import type React from "react";
import { builtThings, competitions, howItWorks, links } from "../content";
import photos from "../photos.json";
import { AsciiFlag } from "../components/ascii/AsciiFlag";
import "./competitions.css";

// The Competitions page body, in two chapters: hackathons (what one is and who it's for, how it
// works, what people build, where to find one), then CTFs (the kinds of challenges, where to start).
// The title band and closing band come from ContentPage.

const Diagonal = () => <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 13 13 3M3 3h10v10" /></svg>;
const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;

// Outside links, one ruled row each: who runs it and what it is. They open in a new tab.
function OutLinks({ items }: { items: readonly { href: string; name: string; body: string }[] }) {
  return (
    <ul className="out-links">
      {items.map((item) => <li key={item.href}>
        <a href={item.href} target="_blank" rel="noopener">
          <span className="out-links__name">{item.name}</span>
          <span className="out-links__body">{item.body}</span>
          <Diagonal />
        </a>
      </li>)}
    </ul>
  );
}

/** The next-event card in the title band. */
export function NextEventCard() {
  return (
    <div className="next-card">
      <p className="next-card__label">{competitions.board.label}</p>
      <p className="next-card__status">{competitions.board.status}</p>
      <a className="next-card__link" href={links.updates} target="_blank" rel="noopener">Get event updates <Arrow /></a>
    </div>
  );
}

/** Links in the title band down to the page's two chapters. */
export function ChapterLinks() {
  return (
    <nav className="chapter-links" aria-label="On this page">
      <a href="#hackathons"><span>01</span> Hackathons</a>
      <a href="#ctfs"><span>02</span> CTFs</a>
    </nav>
  );
}

// A chapter's opening: its number, its name big in the gothic, and what it is beside it.
function ChapterHead({ id, number, title, children }: { id: string; number: string; title: string; children: React.ReactNode }) {
  return (
    <header className="chapter-head">
      <div>
        <p className="chapter-head__number">{number}</p>
        <h2 id={`${id}-heading`} className="chapter-head__title">{title}</h2>
      </div>
      <div className="chapter-head__body">{children}</div>
    </header>
  );
}

export function Competitions() {
  const { hackathons, ctfs } = competitions;
  return (
    <>
      <section className="chapter" id="hackathons" aria-labelledby="hackathons-heading">
        <div className="wrap chapter__body">
          <ChapterHead id="hackathons" number="01" title={hackathons.title}>
            <p className="chapter-head__lede">{hackathons.body}</p>
            <p>It’s for anyone curious who wants to make something with other people. Teams need coding, design, research, writing, and testing, and many hackathons welcome beginners with mentors and workshops. You can often come without a team or an idea and find both there.</p>
            <a className="page-link" href="/faq/">More questions, answered <Arrow /></a>
          </ChapterHead>

          <section aria-labelledby="how-heading">
            <h3 id="how-heading" className="chapter-h3">{howItWorks.title}</h3>
            <ol className="steps">
              {howItWorks.steps.map((step, index) => <li key={step.title}>
                <span className="steps__number" aria-hidden="true">{index + 1}</span><h4>{step.title}</h4><p>{step.body}</p>
              </li>)}
            </ol>
          </section>

          <section aria-labelledby="builds-heading">
            <div className="chapter-row">
              <h3 id="builds-heading" className="chapter-h3">{howItWorks.buildsTitle}</h3>
              <p>Apps, hardware, games, and fixes for something nearby. It doesn’t need to be finished by the demo: trying something and showing what you figured out is the point.</p>
            </div>
            {/* The real thing: projects from the gallery, each labelled with what it is. */}
            <ul className="built built--row" aria-label="Things people built, from the gallery">
              {builtThings.map((thing) => {
                const item = photos[thing.photo - 1];
                return <li key={thing.photo}>
                  <img src={item.src} srcSet={item.srcSet} sizes="(max-width: 899px) 45vw, 300px" alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
                  <h4>{thing.label}</h4>
                  <p>{item.caption}</p>
                </li>;
              })}
            </ul>
            <a className="page-link" href="/photos/">See the gallery <Arrow /></a>
          </section>

          <section className="chapter-row chapter-row--links" aria-labelledby="find-heading">
            <div>
              <h3 id="find-heading" className="chapter-h3">Find one now</h3>
              <p>Run by their own organizers, not by NJ Hackers.</p>
            </div>
            <OutLinks items={hackathons.links} />
          </section>
        </div>
      </section>

      <section className="chapter chapter--ctf" id="ctfs" aria-labelledby="ctfs-heading">
        <div className="wrap chapter__body">
          <ChapterHead id="ctfs" number="02" title={ctfs.title}>
            <p className="chapter-head__lede">{ctfs.body}</p>
          </ChapterHead>

          <section aria-labelledby="kinds-heading">
            <h3 id="kinds-heading" className="chapter-h3">The kinds of challenges</h3>
            <ul className="ruled-grid ruled-grid--three">
              {ctfs.categories.map((item) => <li key={item.title} className={item.title === "The one rule" ? "is-rule" : undefined}><h4>{item.title}</h4><p>{item.body}</p></li>)}
            </ul>
          </section>

          <section className="chapter-row chapter-row--links" aria-labelledby="start-heading">
            <div>
              <h3 id="start-heading" className="chapter-h3">Where to start</h3>
              <p>{competitions.fine}</p>
              <AsciiFlag className="chapter-flag" />
            </div>
            <OutLinks items={ctfs.links} />
          </section>
        </div>
      </section>
    </>
  );
}
