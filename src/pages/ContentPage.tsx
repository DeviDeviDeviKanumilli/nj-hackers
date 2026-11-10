import { faq, getInvolved, howItWorks, links } from "../content";
import { ItemIcon, MascotArt, PageArt, StateArt, type ArtScene } from "./PageArt";
import { GlitchBand, SpotGlitch } from "./PageGlitch";
import { useReveal } from "./useReveal";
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

function roleHref(action: (typeof getInvolved.roles)[number]["action"]) {
  if (action.href === "updates") return links.updates;
  return `mailto:${links.email}?subject=${encodeURIComponent(action.subject ?? "NJ Hackers")}`;
}

const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;

// The dark band that ends every page: one gothic line, one sentence, one button, and the state in white line.
function PageClose({ id, title, note, status, action }: { id: string; title: string; note: string; status?: string; action: { href: string; label: string } }) {
  const external = isExternal(action.href);
  return (
    <section className="page-close" id={id} aria-labelledby={`${id}-heading`}>
      <div className="wrap page-close__grid">
        <div>
          <h2 id={`${id}-heading`}>{title}</h2>
          <p>{note}</p>
          {status && <p className="page-close__status">{status}</p>}
          <a className="button" href={action.href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>{action.label}<Arrow /></a>
        </div>
        <StateArt />
      </div>
    </section>
  );
}

const HERO_ART: Record<string, ArtScene> = { "/hackathons/": "build", "/get-involved/": "island", "/faq/": "ask" };

export function ContentPage({ page }: { page: Page }) {
  const isHackathons = page.path === "/hackathons/";
  const isInvolved = page.path === "/get-involved/";
  const isFaq = page.path === "/faq/";
  const heading = isHackathons ? "What is a hackathon?" : isInvolved ? "Make it happen." : isFaq ? "Good questions." : "Lost your way?";
  const intro = isHackathons ? howItWorks.note : isInvolved ? getInvolved.note : isFaq ? "A few things to know before your first hackathon." : "This page doesn’t exist. There’s plenty to build back home.";
  const isMissing = !isHackathons && !isInvolved && !isFaq;
  // The 404 gets the shore planet, lighthouse and all, for anyone who has lost their way.
  const heroArt = HERO_ART[page.path] ?? (isMissing ? "lost" : undefined);
  const revealRef = useReveal<HTMLElement>();
  const comeBuild = <PageClose id="come-build" title="Come build with us." note={getInvolved.note} action={{ href: "/get-involved/", label: "Get involved" }} />;

  return (
    <article ref={revealRef} className="inner-page">
      <SpotGlitch />
      <GlitchBand className={isMissing ? "page-hero page-hero--solo" : "page-hero"}>
        <div className={heroArt ? "wrap page-hero__grid" : "wrap"}>
          <div>
            <h1>{heading}</h1>
            <p className="page-hero__note">{intro}</p>
            {isMissing && <PageLink href="/">Back to NJ Hackers</PageLink>}
          </div>
          {heroArt && <PageArt scene={heroArt} />}
        </div>
      </GlitchBand>

      {isHackathons && <>
        <div className="wrap page-body">
          <section aria-labelledby="how-heading">
            <h2 id="how-heading" className="page-h2">{howItWorks.title}</h2>
            <ol className="steps">
              {howItWorks.steps.map((step, index) => <li key={step.title}>
                <span className="steps__number" aria-hidden="true">{index + 1}</span><h3>{step.title}</h3><p>{step.body}</p>
              </li>)}
            </ol>
          </section>
          <section className="split" aria-labelledby="builds-heading">
            <div>
              <h2 id="builds-heading" className="page-h2">{howItWorks.buildsTitle}</h2>
              <p className="split__lede">Start with an idea and make a prototype you can share at the demo. It doesn’t need to be finished: trying something and showing what you figured out is the point.</p>
            </div>
            <ul className="ruled-grid">
              {howItWorks.builds.map((item) => <li key={item.title}><ItemIcon name={item.title} /><h3>{item.title}</h3><p>{item.body}</p></li>)}
            </ul>
          </section>
          <section className="split" aria-labelledby="beginners-heading">
            <h2 id="beginners-heading" className="page-h2">Who is it for?</h2>
            <div className="page-prose">
              <p>People who are curious and want to make something together. Teams need coding, design, research, writing, and testing. Many hackathons welcome beginners and offer mentors or workshops to help you get started.</p>
              <p>You can often come without a team or an idea and find both at the event. Check each event’s eligibility and requirements before signing up.</p>
              <PageLink href="/faq/">More questions, answered</PageLink>
            </div>
          </section>
        </div>
        {comeBuild}
      </>}

      {isInvolved && <>
        <div className="wrap page-body">
          <section className="roles" aria-label="Ways to get involved">
            {getInvolved.roles.map((role) => <div className="role" id={role.title === "Hackathon partners" ? "partners" : undefined} key={role.title}>
              <h2>{role.title}</h2>
              <p>{role.body}</p>
              <PageLink href={roleHref(role.action)}>{role.action.label}</PageLink>
            </div>)}
          </section>
          <section aria-labelledby="needs-heading">
            <h2 id="needs-heading" className="page-h2">{getInvolved.needsTitle}</h2>
            <ul className="ruled-grid ruled-grid--four">
              {getInvolved.needs.map((item) => <li key={item.title}><ItemIcon name={item.title} /><h3>{item.title}</h3><p>{item.body}</p></li>)}
            </ul>
          </section>
        </div>
        <PageClose id="next-event" title="Get the date first." note="We host our own events and partner with other hackathons. New dates and registration details will be shared as they’re announced."
          status="Next event: to be announced." action={{ href: links.updates, label: "Get event updates" }} />
      </>}

      {isFaq && <>
        <div className="wrap page-body faq-layout">
          <aside className="faq-aside">
            <h2 className="page-h2">Still wondering?</h2>
            <p>{faq.note}</p>
            <PageLink href={`mailto:${links.email}?subject=${encodeURIComponent("A question for NJ Hackers")}`}>Ask us directly</PageLink>
            <MascotArt scene="plug" inSection className="faq-mascot" />
          </aside>
          <section className="questions" aria-label="Frequently asked questions">
            {faq.items.map((item, index) => <details key={item.q} className="question" style={{ ["--h" as string]: Math.round((index * 330) / faq.items.length) }}>
              <summary>{item.q}<span className="question__icon" aria-hidden="true" /></summary>
              <div className="question__answer"><p>{item.a}</p>{item.q === "Where can I find upcoming events?" && <PageLink href="/get-involved/#next-event">See event updates</PageLink>}</div>
            </details>)}
          </section>
        </div>
        {comeBuild}
      </>}
    </article>
  );
}
