import { useEffect, useRef, type ReactNode } from "react";
import "./glitch.css";
import { blockBurst, stopBlocks } from "./blockGlitch";

// The home page's glitch, brought to the other pages with a misprinted-comic twist: for a few
// frames, horizontal slices of the title and the art jump sideways while a pink copy and a cyan
// copy slip out from behind them, like printing plates out of register. Each burst also flips the
// title between black and pink, as "Garden State." does on the home page. Between bursts no filter
// is applied at all, so everything stays sharp.
function Filter({ id, gain, front = "#f2388f" }: { id: string; gain: number; front?: string }) {
  return (
    <filter id={id} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
      <feTurbulence data-glitch-noise type="fractalNoise" baseFrequency="0 0.035" numOctaves="2" seed="3" result="noise" />
      <feComponentTransfer in="noise" result="rows">
        <feFuncR type="discrete" tableValues="0.1 0.5 0.5 0.22 0.5 0.5 0.5 0.5 0.8 0.5 0.5 0.95" />
        <feFuncG type="discrete" tableValues="0.5" />
      </feComponentTransfer>
      <feDisplacementMap data-glitch-shift data-gain={gain} in="SourceGraphic" in2="rows" scale="40" xChannelSelector="R" yChannelSelector="G" result="cut" />
      {/* The two plates: the cut shape filled pink (blue once the title itself is pink) and cyan,
          slid in opposite directions. */}
      <feFlood floodColor={front} result="pinkInk" />
      <feComposite in="pinkInk" in2="cut" operator="in" result="pinkShape" />
      <feOffset data-glitch-ghost data-gain={gain} in="pinkShape" dx="6" dy="1" result="pink" />
      <feFlood floodColor="#00b7eb" result="cyanInk" />
      <feComposite in="cyanInk" in2="cut" operator="in" result="cyanShape" />
      <feOffset data-glitch-ghost-back data-gain={gain} in="cyanShape" dx="-6" dy="-1" result="cyan" />
      <feMerge>
        <feMergeNode in="cyan" />
        <feMergeNode in="pink" />
        <feMergeNode in="cut" />
      </feMerge>
    </filter>
  );
}

/** Wraps a page's title band and runs the glitch bursts on it. */
export function GlitchBand({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const band = ref.current;
    if (!band || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const noise = band.querySelector("[data-glitch-noise]");
    const shifts = Array.from(band.querySelectorAll<SVGElement>("[data-glitch-shift]"));
    const ghosts = Array.from(band.querySelectorAll<SVGElement>("[data-glitch-ghost]"));
    const backs = Array.from(band.querySelectorAll<SVGElement>("[data-glitch-ghost-back]"));
    if (!noise) return;
    // Phones and tablets get a smaller tear, so the title never leaves the screen.
    const full = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1000px)");
    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const gain = (el: SVGElement) => Number(el.dataset.gain) || 1;
    let frameTimer = 0;
    // The mascot art breaks into blocks instead of tearing like the title.
    const blockArt = band.querySelector<HTMLElement>('.page-art__float[data-glitch-style="blocks"]');

    const burst = (target: "title" | "art" | "all", frames: number) => {
      window.clearTimeout(frameTimer);
      if (blockArt && target !== "title") blockBurst(blockArt, full.matches ? 1 : 0.7, frames + 1);
      if (target !== "art") {
        if (band.dataset.pink) delete band.dataset.pink;
        else band.dataset.pink = "1";
      }
      const small = !full.matches;
      let left = frames;
      const tick = () => {
        if (left-- <= 0) { delete band.dataset.glitch; return; }
        // A clean frame now and then makes it read as a signal dropping in and out.
        if (left > 0 && left < frames - 1 && Math.random() < 0.25) delete band.dataset.glitch;
        else {
          const scale = rand(22, 70) * (small ? 0.35 : 1);
          const dx = rand(4, 10) * (small ? 0.5 : 1);
          const dy = rand(-2, 2);
          noise.setAttribute("seed", String(Math.floor(rand(1, 999))));
          shifts.forEach((el) => el.setAttribute("scale", String(Math.round(scale * gain(el)))));
          ghosts.forEach((el) => { el.setAttribute("dx", String(Math.round(dx * gain(el)))); el.setAttribute("dy", String(Math.round(dy))); });
          backs.forEach((el) => { el.setAttribute("dx", String(-Math.round(dx * gain(el)))); el.setAttribute("dy", String(-Math.round(dy))); });
          band.dataset.glitch = target;
        }
        frameTimer = window.setTimeout(tick, rand(45, 95));
      };
      tick();
    };

    const title = band.querySelector("h1");
    const art = band.querySelector(".page-art__float");
    const onTitle = () => burst("title", 5);
    const onArt = () => burst("art", 5);
    title?.addEventListener("pointerenter", onTitle);
    art?.addEventListener("pointerenter", onArt);
    const every = window.setInterval(() => {
      if (!document.hidden && band.getBoundingClientRect().bottom > 80) burst("all", 5);
    }, 3200);
    return () => {
      window.clearTimeout(frameTimer);
      window.clearInterval(every);
      title?.removeEventListener("pointerenter", onTitle);
      art?.removeEventListener("pointerenter", onArt);
      delete band.dataset.glitch;
      delete band.dataset.pink;
      if (blockArt) stopBlocks(blockArt);
    };
  }, []);
  return (
    <header ref={ref} className={`${className} glitch-band`}>
      <svg className="glitch-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <Filter id="page-glitch" gain={1} />
        <Filter id="page-glitch-pink" gain={1} front="#02097f" />
        <Filter id="page-glitch-art" gain={1.4} />
      </svg>
      {children}
    </header>
  );
}

// Glitches further down the page: every couple of seconds, and every so often while you scroll,
// one thing on screen (a heading, a step number, an island) takes a short burst. Scrolling
// faster makes the tear bigger. It uses its own copy of the filters so it never fights the title band.
const SPOT_TEXT = ".page-body .page-h2, .role h2, .steps__number, .page-close h2, .faq-aside .page-h2";
const SPOT_ART = ".item-art, .state-art, .faq-mascot .page-art__float";

export function SpotGlitch() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const defs = ref.current;
    const root = defs?.closest("article");
    if (!defs || !root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const noise = defs.querySelector("[data-glitch-noise]");
    const shifts = Array.from(defs.querySelectorAll<SVGElement>("[data-glitch-shift]"));
    const ghosts = Array.from(defs.querySelectorAll<SVGElement>("[data-glitch-ghost]"));
    const backs = Array.from(defs.querySelectorAll<SVGElement>("[data-glitch-ghost-back]"));
    if (!noise) return;
    const full = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1000px)");
    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const gain = (el: SVGElement) => Number(el.dataset.gain) || 1;
    let current: HTMLElement | null = null;
    let frameTimer = 0;
    let lastScrollBurst = 0;
    let lastY = window.scrollY;

    const onScreen = () => {
      const h = window.innerHeight;
      const pick = (selector: string, kind: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
        .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < h - 40 && r.width > 0; })
        .map((el) => [el, kind] as const);
      return [...pick(SPOT_TEXT, "text"), ...pick(SPOT_ART, "art")];
    };
    const stop = () => { window.clearTimeout(frameTimer); if (current) delete current.dataset.glitching; current = null; };

    const burst = (strength: number) => {
      const choices = onScreen();
      if (!choices.length) return;
      stop();
      const [el, kind] = choices[Math.floor(Math.random() * choices.length)];
      if (el.dataset.glitchStyle === "blocks") { blockBurst(el, Math.min(strength, 1.6), 5); return; }
      current = el;
      const small = !full.matches;
      let left = 4;
      const tick = () => {
        if (left-- <= 0) { stop(); return; }
        if (left > 0 && left < 3 && Math.random() < 0.3) delete el.dataset.glitching;
        else {
          const scale = rand(18, 54) * strength * (small ? 0.4 : 1);
          const dx = rand(3, 8) * Math.min(strength, 1.6) * (small ? 0.5 : 1);
          noise.setAttribute("seed", String(Math.floor(rand(1, 999))));
          shifts.forEach((s) => s.setAttribute("scale", String(Math.round(scale * gain(s)))));
          ghosts.forEach((g) => g.setAttribute("dx", String(Math.round(dx * gain(g)))));
          backs.forEach((g) => g.setAttribute("dx", String(-Math.round(dx * gain(g)))));
          el.dataset.glitching = kind;
        }
        frameTimer = window.setTimeout(tick, rand(45, 90));
      };
      tick();
    };

    const every = window.setInterval(() => { if (!document.hidden) burst(1); }, 2400);
    const onScroll = () => {
      const now = performance.now();
      const speed = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      if (now - lastScrollBurst < 420 || speed < 2) return;
      lastScrollBurst = now;
      burst(Math.min(0.8 + speed / 60, 1.8));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { stop(); window.clearInterval(every); window.removeEventListener("scroll", onScroll); };
  }, []);
  return (
    <svg ref={ref} className="glitch-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <Filter id="spot-glitch" gain={1} />
      <Filter id="spot-glitch-art" gain={1.3} />
    </svg>
  );
}
