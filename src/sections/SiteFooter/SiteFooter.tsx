import { site } from "../../content";
import "./SiteFooter.css";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>{site.name} <span aria-hidden="true">/</span> A New Jersey community for builders.</p>
        <a href="/get-involved/">Build with us <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 13 13 3M3 3h10v10" /></svg></a>
      </div>
    </footer>
  );
}
