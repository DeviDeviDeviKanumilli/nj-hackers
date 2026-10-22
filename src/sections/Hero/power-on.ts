// One clock for the hero's power-on, so the outline, the headline and the button light up
// together however the lazy chunks happen to arrive: each effect waits until its cue,
// measured from the moment the hero went live, and starts at once if it's already late.
let start = -1;

/** Called once by <Hero> when it mounts in the browser. */
export function markPowerOn() {
  if (start < 0) start = performance.now();
}

/** Milliseconds since the hero went live (0 if it hasn't yet). */
export function sincePowerOn(): number {
  return start < 0 ? 0 : performance.now() - start;
}

/** Cues, in ms after the hero goes live. The ElectricLogo ramps up on its own (about 1.4 s
 *  from its first frame); the rest are timed so everything lands together at about 1.4 s. */
export const cue = {
  lead: 60,
  garden: 160,
  state: 260,
  cta: 420,
  /** After this, a headline shuffle would scramble text someone may already be reading: skip it. */
  lateShuffle: 2200,
} as const;
