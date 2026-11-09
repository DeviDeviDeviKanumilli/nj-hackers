import { hero } from "../../content";

export function HeroCta() {
  return <a className="button hero-cta hero-cta__link" href={hero.cta.href}>{hero.cta.label}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 8h10M9 4l4 4-4 4" /></svg></a>;
}
