import { Fragment, lazy, useEffect, useState, type ReactNode } from "react";
import { Enhance } from "../../lib/Enhance";
import { brand } from "../../lib/brand";
import { hero } from "../../content";
import { cue, sincePowerOn } from "./power-on";

const loadShuffle = () => import("../../components/reactbits/Shuffle/Shuffle");
const Shuffle = lazy(loadShuffle);

// Scramble glyphs flash in arc blue as the headline powers on. Capitals and digits, minus J and
// Q: their tails drop below the letter cells and would be cut off.
const CHARSET = "ABCDEFGHIKLMNOPRSTUVWXYZ0123456789";

type Part = { text: string; at: number };
const lead: Part = { text: hero.lead, at: cue.lead };
// "Garden State." -> Garden | State. (stacked beside the art on desktop, one line on phones)
const words: Part[] = hero.title.split(" ").map((text, i) => ({ text, at: i === 0 ? cue.garden : cue.state }));

// The h1 holds the real text once, for everyone (screen readers read the .sr-only copy). The
// visual copy is aria-hidden: it's what the shuffle splits into letter cells.
export function HeroTitle() {
  return (
    <h1 id="hero-heading" className="hero-title">
      <span className="sr-only">
        {hero.lead} {hero.title}
      </span>
      <Enhance as="span" className="hero-title__visual" aria-hidden when="mount" fallback={<Lines word={Still} />}>
        {() => <LiveLines />}
      </Enhance>
    </h1>
  );
}

function Lines({ word: Word }: { word: (part: Part) => ReactNode }) {
  return (
    <>
      <span className="hero-title__lead">
        <Word {...lead} />
      </span>
      <span className="hero-title__main">
        {words.map((part, i) => (
          <Fragment key={part.text}>
            {i > 0 && " "}
            <Word {...part} />
          </Fragment>
        ))}
      </span>
    </>
  );
}

function LiveLines() {
  // Fetch GSAP and the shuffle now, so the first cue doesn't wait on the network.
  useEffect(() => {
    void loadShuffle();
  }, []);
  return <Lines word={Shuffled} />;
}

function Still({ text }: Part) {
  return <span className="hero-title__part">{text}</span>;
}

// Each part shuffles once on its cue, then swaps back to plain text: the shuffle fixes every
// letter cell at a pixel width, which would crop the fluid headline after any resize.
function Shuffled({ text, at }: Part) {
  const [phase, setPhase] = useState<"wait" | "run" | "done">(() =>
    sincePowerOn() > cue.lateShuffle ? "done" : "wait",
  );
  useEffect(() => {
    if (phase !== "wait") return;
    const id = window.setTimeout(() => setPhase("run"), Math.max(0, at - sincePowerOn()));
    return () => window.clearTimeout(id);
  }, [phase, at]);

  if (phase !== "run") return <Still text={text} at={at} />;
  return (
    <Shuffle
      text={text}
      tag="span"
      className="hero-title__part"
      textAlign="left"
      effect="slide"
      shuffleDirection="right"
      animationMode="evenodd"
      shuffleTimes={3}
      duration={0.46}
      stagger={0.035}
      ease="power3.out"
      scrambleCharset={CHARSET}
      accentColor={brand.arc}
      threshold={0}
      rootMargin="0px"
      triggerOnce
      triggerOnHover={false}
      respectReducedMotion
      onShuffleComplete={() => setPhase("done")}
    />
  );
}
