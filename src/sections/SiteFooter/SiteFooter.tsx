import { lazy } from "react";
import { nav, site } from "../../content";
import { Enhance } from "../../lib/Enhance";
import "../../components/ascii/ascii.css";
import "./SiteFooter.css";

// The big ASCII logo along the bottom (src/components/ascii) loads only as the footer comes near.
// Until then, and when saving data or without JavaScript, the logo itself stands in the same
// box, dimmed. With reduced motion it's drawn once and holds still.
const AsciiWordmark = lazy(() => import("../../components/ascii/AsciiWordmark"));
const markStill = <div className="ascii ascii-mark" aria-hidden="true"><img className="ascii-mark__logo" src="/brand/nj-hackers-logo-white.svg" alt="" width={5775} height={955} loading="lazy" decoding="async" /></div>;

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
      <Enhance className="site-footer__mark" motion={false} aria-hidden keep margin="600px 0px" fallback={markStill}>{() => <AsciiWordmark />}</Enhance>
    </footer>
  );
}
