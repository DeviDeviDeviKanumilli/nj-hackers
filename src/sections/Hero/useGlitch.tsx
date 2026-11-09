import { useEffect, useState, type RefObject } from "react";

// The glitch is an SVG filter, switched on for a few frames every 3 seconds, and the moment the
// pointer moves onto the "NJ", the words "Garden State." or the intro text: horizontal slices of
// the picture jump sideways and a blue ghost trails them. Between bursts no filter is applied at
// all, so everything stays perfectly sharp.
function Filter({ id, gain }: { id: string; gain: number }) {
  return (
    <filter id={id} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      {/* Noise that only varies top to bottom, cut into hard steps: most rows stay put, a few jump. */}
      <feTurbulence data-glitch-noise type="fractalNoise" baseFrequency="0 0.035" numOctaves="2" seed="3" result="noise" />
      <feComponentTransfer in="noise" result="rows">
        <feFuncR type="discrete" tableValues="0.1 0.5 0.5 0.22 0.5 0.5 0.5 0.5 0.8 0.5 0.5 0.95" />
        <feFuncG type="discrete" tableValues="0.5" />
      </feComponentTransfer>
      <feDisplacementMap data-glitch-shift data-gain={gain} in="SourceGraphic" in2="rows" scale="50" xChannelSelector="R" yChannelSelector="G" result="cut" />
      {/* Everything dark becomes blue, slid sideways, and printed under the black. */}
      <feColorMatrix in="cut" type="matrix" values="0 0 0 0 0.114  0 0 0 0 0.235  0 0 0 0 1  -0.333 -0.333 -0.333 1 0" result="blue" />
      <feOffset data-glitch-ghost data-gain={gain} in="blue" dx="6" dy="0" result="ghost" />
      <feBlend in="ghost" in2="cut" mode="multiply" />
    </filter>
  );
}

export function GlitchFilter() {
  return (
    <svg className="hero__glitch-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <Filter id="hero-glitch" gain={1} />
      {/* Small text takes a smaller jump, so it stays readable mid-glitch. */}
      <Filter id="hero-glitch-soft" gain={0.45} />
    </svg>
  );
}

type Target = "art" | "title" | "lede" | "all" | "both";

/** Runs the glitch bursts on the hero and reports whether the hero is currently in its pink state. */
export function useGlitch(heroRef: RefObject<HTMLElement | null>): boolean {
  const [pink, setPink] = useState(false);
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const noises = Array.from(hero.querySelectorAll("[data-glitch-noise]"));
    const shifts = Array.from(hero.querySelectorAll<SVGElement>("[data-glitch-shift]"));
    const ghosts = Array.from(hero.querySelectorAll<SVGElement>("[data-glitch-ghost]"));
    if (!noises.length || !shifts.length || !ghosts.length) return;

    // The full effect is for wide screens with a mouse. On phones and tablets the stacked layout
    // puts text at the screen edge, where a big sideways tear cuts it off. Those screens get a
    // small tear on the map and "Garden State." only ("both"); the paragraph just changes colour.
    const full = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1000px)");
    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const gain = (el: SVGElement) => Number(el.dataset.gain) || 1;
    let frameTimer = 0;

    // Every entry starts a fresh burst at once: no cooldown, and a burst already running is replaced.
    const burst = (wanted: Target, frames: number) => {
      window.clearTimeout(frameTimer);
      const small = !full.matches;
      const target: Target = small && wanted === "all" ? "both" : wanted;
      // Each glitch that hits the headline flips "Garden State." between black and pink.
      if (wanted === "title" || wanted === "all") {
        const next = !hero.dataset.titlePink;
        if (next) hero.dataset.titlePink = "1";
        else delete hero.dataset.titlePink;
        setPink(next);
      }
      if (small && target === "lede") { delete hero.dataset.glitch; return; }
      let left = frames;
      const tick = () => {
        if (left-- <= 0) { delete hero.dataset.glitch; return; }
        // One clean frame now and then makes it read as a signal dropping in and out.
        if (left > 0 && left < frames - 1 && Math.random() < 0.25) delete hero.dataset.glitch;
        else {
          const seed = String(Math.floor(rand(1, 999)));
          // Small screens get a third of the jump (at most about 14px either way), so nothing
          // leaves the screen and the letters stay readable mid-glitch.
          const scale = rand(26, 84) * (small ? 0.33 : 1);
          const dx = rand(3, 9) * (small ? 0.5 : 1) * (Math.random() < 0.5 ? -1 : 1);
          noises.forEach((el) => el.setAttribute("seed", seed));
          shifts.forEach((el) => el.setAttribute("scale", String(Math.round(scale * gain(el)))));
          ghosts.forEach((el) => el.setAttribute("dx", String(Math.round(dx * Math.max(gain(el), 0.6)))));
          hero.dataset.glitch = target;
        }
        frameTimer = window.setTimeout(tick, rand(45, 95));
      };
      tick();
    };

    // The triggers are the text itself: the "NJ" on the map, the words "Garden State.", the intro.
    const onArt = () => burst("art", 5);
    const onTitle = () => burst("title", 5);
    const onLede = () => burst("lede", 5);
    const letters = hero.querySelector(".hero-art__mono text");
    const words = Array.from(hero.querySelectorAll(".hero-title__part"));
    const lede = hero.querySelector(".hero__lede");
    letters?.addEventListener("pointerenter", onArt);
    words.forEach((word) => word.addEventListener("pointerenter", onTitle));
    lede?.addEventListener("pointerenter", onLede);
    // And on its own every 3 seconds, everything together, while the hero is on screen.
    const every = window.setInterval(() => {
      if (!document.hidden && hero.getBoundingClientRect().bottom > 120) burst("all", 5);
    }, 3000);
    return () => {
      window.clearTimeout(frameTimer);
      window.clearInterval(every);
      letters?.removeEventListener("pointerenter", onArt);
      words.forEach((word) => word.removeEventListener("pointerenter", onTitle));
      lede?.removeEventListener("pointerenter", onLede);
      delete hero.dataset.glitch;
      delete hero.dataset.titlePink;
    };
  }, [heroRef]);
  return pink;
}
