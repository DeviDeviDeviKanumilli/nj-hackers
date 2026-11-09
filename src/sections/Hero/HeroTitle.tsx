import { hero } from "../../content";

// Real text is visible immediately; no font splitting, GSAP download, or scramble layout work.
export function HeroTitle() {
  return (
    <h1 id="hero-heading" className="hero-title" aria-label={`${hero.lead} ${hero.title}`}>
      <span className="hero-title__lead">{hero.lead}</span>
      <span className="hero-title__main">{hero.title.split(" ").map((word, index) => <span key={word}>{index > 0 && " "}<span className="hero-title__part">{word}</span></span>)}</span>
    </h1>
  );
}
