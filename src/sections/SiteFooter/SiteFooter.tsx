import { nav, site } from "../../content";
import "./SiteFooter.css";

const Arrow = () => <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;

// Every way in, from every page: the logo and a line about us, the pages, and the ways to help.
const ways = [
  { href: "/get-involved/", label: "Come to an event" },
  { href: "/get-involved/", label: "Mentor or volunteer" },
  { href: "/get-involved/#partners", label: "Partner or sponsor" },
  { href: "/#team", label: "Meet the team" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <img className="site-footer__logo" src="/brand/nj-hackers-logo-white.svg" alt={site.name} width={145} height={24} loading="lazy" decoding="async" />
          <p>A New Jersey community for builders. We host our own events and partner with other hackathons.</p>
          <a className="site-footer__cta" href="/get-involved/">Build with us <Arrow /></a>
        </div>
        <nav className="site-footer__col" aria-label="Pages">
          <h2>Explore</h2>
          <ul>{nav.map((item) => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}</ul>
        </nav>
        <nav className="site-footer__col" aria-label="Get involved">
          <h2>Get involved</h2>
          <ul>{ways.map((item) => <li key={item.label}><a href={item.href}>{item.label}</a></li>)}</ul>
        </nav>
      </div>
      <div className="site-footer__base">
        <p>© {new Date().getFullYear()} {site.name}</p>
        <p>Hack the Garden State.</p>
      </div>
    </footer>
  );
}
