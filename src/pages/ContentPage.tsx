import { faq, getInvolved, howItWorks, links, why } from "../content";
import photos from "../photos.json";
import type { Page } from "./routes";
import "./pages.css";

const isExternal = (href: string) => /^(https?:|mailto:)/.test(href);

// Internal links get a straight arrow; links that leave the site get the diagonal one.
function PageLink({ href, children }: { href: string; children: string }) {
  const external = isExternal(href);
  return (
    <a className="page-link" href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>
      {children}
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d={external ? "M3 13 13 3M3 3h10v10" : "M2 8h11M9 4l4 4-4 4"} />
      </svg>
    </a>
  );
}

function PagePhoto({ id, tall = false }: { id: string; tall?: boolean }) {
  const item = photos.find((photo) => photo.id === id);
  if (!item) return null;
  return (
    <figure className={tall ? "page-photo page-photo--tall" : "page-photo"}>
      <img src={item.src} srcSet={item.srcSet} sizes="(max-width: 700px) 92vw, 380px" alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
      <figcaption>{item.caption}</figcaption>
    </figure>
  );
}

function roleHref(action: (typeof getInvolved.roles)[number]["action"]) {
  if (action.href === "updates") return links.updates;
  return `mailto:${links.email}?subject=${encodeURIComponent(action.subject ?? "NJ Hackers")}`;
}

function EventNote() {
  return (
    <section className="event-note" id="next-event" aria-labelledby="next-event-heading">
      <div className="event-note__copy">
        <h2 id="next-event-heading">Get the date first.</h2>
        <p>We host our own events and partner with other hackathons. New dates and registration details will be shared as they’re announced.</p>
        <p className="event-note__status">Next event: to be announced.</p>
        <a className="button button--blue" href={links.updates} target="_blank" rel="noopener">Get event updates</a>
      </div>
      <PagePhoto id="community-08" />
    </section>
  );
}

export function ContentPage({ page }: { page: Page }) {
  const isAbout = page.path === "/about/";
  const isHackathons = page.path === "/hackathons/";
  const isInvolved = page.path === "/get-involved/";
  const isFaq = page.path === "/faq/";
  const heading = isAbout ? "A community for builders." : isHackathons ? "What is a hackathon?" : isInvolved ? "Make it happen." : isFaq ? "Good questions." : "Lost your way?";
  const intro = isAbout ? "Developers, designers, makers, artists, and anyone with an idea. We bring builders across New Jersey together to learn, collaborate, and make things." : isHackathons ? howItWorks.note : isInvolved ? getInvolved.note : isFaq ? "A few things to know before your first hackathon." : "This page doesn’t exist. There’s plenty to build back home.";

  return (
    <article className="content-page">
      <header className="page-intro">
        <h1>{heading}</h1>
        <p className="page-intro__note">{intro}</p>
      </header>

      {isAbout && <>
        <section className="page-section editorial-row" aria-labelledby="community-heading">
          <div className="editorial-row__lead"><h2 id="community-heading">Find your people.</h2><PagePhoto id="community-05" /></div>
          <div className="page-prose">
            <p>{why.statement}</p>
            <p>Bring an unfinished idea, a project you’re stuck on, or curiosity about something new. Meet people who like making things and learn from each other.</p>
          </div>
        </section>
        <section className="page-section editorial-row" aria-labelledby="our-events-heading">
          <div className="editorial-row__lead"><h2 id="our-events-heading">We host events.</h2><PagePhoto id="community-09" /></div>
          <div className="page-prose">
            <p>Our own events give the community a place to meet, try ideas, share projects, and build together. A hackathon is one way we bring people into the same room.</p>
            <PageLink href="/hackathons/">What is a hackathon?</PageLink>
          </div>
        </section>
        <section className="page-section editorial-row" aria-labelledby="partnerships-heading">
          <h2 id="partnerships-heading">We partner, too.</h2>
          <div className="page-prose">
            <p>We work with other hackathon organizers to connect our community with more places to learn and build. NJ Hackers is part of a wider community of people making things happen.</p>
            <PageLink href="/get-involved/#partners">Partner with NJ Hackers</PageLink>
          </div>
        </section>
        <section className="page-section editorial-row" aria-labelledby="photos-heading">
          <h2 id="photos-heading">The people behind it.</h2>
          <div className="page-prose"><p>A look at our community, the projects we work on, and the places we build together.</p><PageLink href="/photos/">See the photos</PageLink></div>
        </section>
      </>}

      {isHackathons && <>
        <section className="page-section" aria-labelledby="how-heading">
          <h2 id="how-heading">How it works</h2>
          <ol className="steps-list">
            {howItWorks.steps.map((step, index) => <li key={step.title}>
              <span className="list-index" aria-hidden="true">{index + 1}</span><h3>{step.title}</h3><p>{step.body}</p>
            </li>)}
          </ol>
        </section>
        <section className="page-section editorial-row" aria-labelledby="builds-heading">
          <div className="editorial-row__lead"><h2 id="builds-heading">What can you build?</h2><PagePhoto id="community-03" tall /></div>
          <div className="page-prose"><p>An app, a website, a game, a piece of hardware, or a small fix for your school, club, or town. Start with an idea and make a prototype you can share at the demo.</p><p>It doesn’t need to be finished. Trying something, learning along the way, and showing what you figured out are part of the experience.</p></div>
        </section>
        <section className="page-section editorial-row" aria-labelledby="beginners-heading">
          <div className="editorial-row__lead"><h2 id="beginners-heading">Who is it for?</h2><PagePhoto id="community-04" /></div>
          <div className="page-prose"><p>People who are curious and want to make something together. Teams need coding, design, research, writing, and testing. Many hackathons welcome beginners and offer mentors or workshops to help you get started.</p><p>You can often come without a team or an idea and find both at the event. Check each event’s eligibility and requirements before signing up.</p><PageLink href="/faq/">More questions, answered</PageLink></div>
        </section>
      </>}

      {isInvolved && <>
        <section className="role-list" aria-label="Ways to get involved">
          {getInvolved.roles.map((role) => <div className="role-row" id={role.title === "Hackathon partners" ? "partners" : undefined} key={role.title}>
            <div><h2>{role.title}</h2><p>{role.body}</p></div>
            <PageLink href={roleHref(role.action)}>{role.action.label}</PageLink>
          </div>)}
        </section>
        <EventNote />
      </>}

      {isFaq && <>
        <section className="questions" aria-label="Frequently asked questions">
          {faq.items.map((item) => <details key={item.q} className="question">
            <summary>{item.q}<span className="question__icon" aria-hidden="true" /></summary>
            <div className="question__answer"><p>{item.a}</p>{item.q === "Where can I find upcoming events?" && <PageLink href="/get-involved/#next-event">See event updates</PageLink>}</div>
          </details>)}
        </section>
        <p className="page-footnote">{faq.note}</p>
      </>}

      {!isAbout && !isHackathons && !isInvolved && !isFaq && <PageLink href="/">Back to NJ Hackers</PageLink>}
    </article>
  );
}
