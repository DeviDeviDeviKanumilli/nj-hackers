import { site } from "../../content";
import "./SiteFooter.css";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p><img className="site-footer__logo" src="/brand/nj-hackers-logo-white.svg" alt={site.name} width={145} height={24} loading="lazy" decoding="async" /> <span aria-hidden="true">/</span> A New Jersey community for builders.</p>
        <a href="/get-involved/">Build with us <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8h11M9 4l4 4-4 4" /></svg></a>
      </div>
    </footer>
  );
}
