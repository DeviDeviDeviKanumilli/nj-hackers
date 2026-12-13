import { hero } from "../../content";
import { TypingText } from "../../experiments/heading-typing/TypingText";

export function HeroTitle() {
  const title = `${hero.lead} ${hero.title}`;
  let startAt = hero.lead.length + 1;
  return (
    <h1 id="hero-heading" className="hero-title" aria-label={title}>
      <span className="hero-title__lead"><TypingText text={hero.lead} totalLength={title.length} /></span>
      <span className="hero-title__main">{hero.title.split(" ").map((word, index) => {
        const part = <TypingText text={word} startAt={startAt} totalLength={title.length} />;
        startAt += word.length + 1;
        return <span key={word}>{index > 0 && " "}<span className="hero-title__part">{part}</span></span>;
      })}</span>
    </h1>
  );
}
