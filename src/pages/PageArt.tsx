import { NJ_PATH, NJ_VIEWBOX } from "../sections/Hero/nj-path";
import { NJ_COUNTIES } from "../sections/Hero/nj-counties";

// Art for the inner pages: a toon-shaded tiny New Jersey and small floating islands, rendered
// from tools/planet (see tools/planet/planet.js). Decoration, so the images have empty alt text.
const PLANETS = { build: "planet-hack", plug: "planet-town", ask: "planet-shore" } as const;

export function PageArt({ scene }: { scene: keyof typeof PLANETS }) {
  const name = PLANETS[scene];
  return (
    <figure className="page-art" aria-hidden="true">
      <img src={`/art/world/${name}-560.webp`} srcSet={`/art/world/${name}-560.webp 560w, /art/world/${name}-1000.webp 1000w`}
        sizes="(max-width: 899px) 90vw, 660px" alt="" width={1000} height={939} decoding="async" fetchPriority="high" />
    </figure>
  );
}

// The state itself, drawn in white line on the dark closing band, with the bolt through it.
export function StateArt() {
  return (
    <svg className="state-art" viewBox={NJ_VIEWBOX} aria-hidden="true" focusable="false" fill="none" strokeLinejoin="round">
      <g stroke="rgb(255 255 255 / .22)" strokeWidth="2">{NJ_COUNTIES.map((county) => <path key={county.name} d={county.d} />)}</g>
      <path d={NJ_PATH} stroke="#fff" strokeWidth="5" pathLength={1} />
    </svg>
  );
}

const ISLES: Record<string, string> = {
  "Apps and websites": "laptop", Hardware: "rover", Games: "arcade", "Local fixes": "watertower",
  Space: "venue", Food: "picnic", Mentors: "mentors", Prizes: "trophy",
};

export function ItemIcon({ name }: { name: string }) {
  const isle = ISLES[name];
  if (!isle) return null;
  return <img className="item-art" src={`/art/world/isle-${isle}-200.webp`} srcSet={`/art/world/isle-${isle}-200.webp 200w, /art/world/isle-${isle}-400.webp 400w`}
    sizes="200px" alt="" width={400} height={426} loading="lazy" decoding="async" />;
}
