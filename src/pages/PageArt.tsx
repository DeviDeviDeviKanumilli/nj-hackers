import type { ReactNode } from "react";
import { NJ_PATH, NJ_VIEWBOX } from "../sections/Hero/nj-path";
import { NJ_COUNTIES } from "../sections/Hero/nj-counties";

// Flat vector art for the inner pages. One drawing style throughout: ink outlines, paper fills,
// the bolt in blue and small sparks in pink. All of it is decoration, so it is hidden from screen readers.
const BOLT = "#3a5bff";
const PINK = "#f2388f";

const scenes: Record<string, ReactNode> = {
  // Hackathons: a laptop mid-build, the weekend clock, and the bolt.
  build: <>
    <ellipse cx="240" cy="322" rx="205" ry="10" fill="#c9c9c9" stroke="none" />
    <circle cx="74" cy="112" r="36" fill="#fff" />
    <path d="M74 112V88M74 112l17 9" fill="none" />
    <path d="M74 62v-10M60 52h28" fill="none" />
    <rect x="110" y="92" width="260" height="170" rx="12" fill="#fff" />
    <rect x="125" y="107" width="230" height="140" rx="4" fill="#111" />
    <g stroke="none">
      <rect x="141" y="124" width="56" height="9" rx="4.5" fill={PINK} /><rect x="205" y="124" width="92" height="9" rx="4.5" fill="#fff" />
      <rect x="157" y="146" width="112" height="9" rx="4.5" fill="#fff" /><rect x="277" y="146" width="40" height="9" rx="4.5" fill="#7d93ff" />
      <rect x="157" y="168" width="64" height="9" rx="4.5" fill="#7d93ff" /><rect x="229" y="168" width="52" height="9" rx="4.5" fill="#fff" />
      <rect x="157" y="190" width="96" height="9" rx="4.5" fill="#fff" />
      <rect x="141" y="212" width="40" height="9" rx="4.5" fill={PINK} /><rect x="189" y="212" width="12" height="9" rx="2" fill="#fff" />
    </g>
    <path d="M72 262h336l22 32q4 10-8 10H58q-12 0-8-10z" fill="#fff" />
    <path d="M206 262h68l-6 12h-56z" fill="#111" />
    <path d="M380 18l-56 104h42l-32 84 96-118h-46l32-70z" fill={BOLT} />
    <path d="M436 168v24M424 180h24" stroke={PINK} fill="none" />
    <circle cx="36" cy="206" r="6" fill={PINK} stroke="none" />
    <circle cx="448" cy="236" r="5" fill="#111" stroke="none" />
    <path d="M24 262h18M452 262h14" fill="none" />
  </>,
  // Get involved: plug in. The spark jumps just before the two halves meet.
  plug: <>
    <path d="M-10 262C92 262 52 190 132 190" fill="none" strokeWidth="12" />
    <rect x="130" y="156" width="92" height="68" rx="14" fill="#fff" />
    <path d="M150 176v28M168 176v28" fill="none" />
    <rect x="222" y="170" width="34" height="11" rx="2" fill="#111" /><rect x="222" y="199" width="34" height="11" rx="2" fill="#111" />
    <path d="M490 118C398 118 430 190 384 190" fill="none" strokeWidth="12" />
    <rect x="300" y="146" width="86" height="88" rx="16" fill="#fff" />
    <rect x="316" y="170" width="26" height="11" rx="5.5" fill="#111" /><rect x="316" y="199" width="26" height="11" rx="5.5" fill="#111" />
    <path d="M294 42l-34 62h24l-16 44 50-70h-26l18-36z" fill={BOLT} />
    <path d="M278 250v30M252 244l-16 22M304 244l16 22" stroke={PINK} fill="none" />
    <circle cx="96" cy="112" r="6" fill={PINK} stroke="none" />
    <circle cx="420" cy="278" r="5" fill="#111" stroke="none" />
    <path d="M60 318h360" fill="none" strokeDasharray="2 14" />
  </>,
  // FAQ: a question, and an answer.
  ask: <>
    <path d="M70 40h190a30 30 0 0 1 30 30v112a30 30 0 0 1-30 30H146l-48 46v-46H70a30 30 0 0 1-30-30V70a30 30 0 0 1 30-30z" fill="#fff" />
    <text x="165" y="182" textAnchor="middle" fontSize="150" fill="#111" stroke="none" style={{ fontFamily: "var(--gothic)" }}>?</text>
    <path d="M262 166h150a30 30 0 0 1 30 30v84a30 30 0 0 1-30 30h-10v42l-46-42h-94a30 30 0 0 1-30-30v-84a30 30 0 0 1 30-30z" fill="#111" />
    <path d="M356 186l-40 58h24l-16 46 46-62h-24l16-42z" fill={PINK} stroke="none" />
    <path d="M330 60v26M317 73h26" stroke={BOLT} fill="none" />
    <circle cx="398" cy="110" r="6" fill={PINK} stroke="none" />
    <circle cx="150" cy="320" r="5" fill="#111" stroke="none" />
    <path d="M40 320h70M176 320h30" fill="none" />
  </>,
};

export function PageArt({ scene }: { scene: keyof typeof scenes }) {
  return (
    <svg className="page-art" viewBox="0 0 480 360" aria-hidden="true" focusable="false" fill="none" stroke="#111" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      {scenes[scene]}
    </svg>
  );
}

// The state itself, drawn in white line on the dark closing band, with the bolt through it.
export function StateArt() {
  return (
    <svg className="state-art" viewBox={NJ_VIEWBOX} aria-hidden="true" focusable="false" fill="none" strokeLinejoin="round">
      <g stroke="rgb(255 255 255 / .22)" strokeWidth="2">{NJ_COUNTIES.map((county) => <path key={county.name} d={county.d} />)}</g>
      <path d={NJ_PATH} stroke="#fff" strokeWidth="5" />
    </svg>
  );
}

const icons: Record<string, ReactNode> = {
  "Apps and websites": <><rect x="4" y="7" width="32" height="26" rx="3" /><path d="M4 15h32" /><path d="M9 11h.01M14 11h.01" stroke={BOLT} strokeWidth="3.4" /></>,
  Hardware: <><rect x="11" y="11" width="18" height="18" rx="2" /><rect x="16.5" y="16.5" width="7" height="7" fill={BOLT} stroke="none" /><path d="M16 5v6M24 5v6M16 29v6M24 29v6M5 16h6M5 24h6M29 16h6M29 24h6" /></>,
  Games: <><rect x="3" y="11" width="34" height="19" rx="9.5" /><path d="M13 16.500v8M9 20.500h8" /><path d="M26 18h.01M31 23h.01" stroke={BOLT} strokeWidth="4" /></>,
  "Local fixes": <><path d="M20 36S8 24.500 8 16a12 12 0 0 1 24 0c0 8.500-12 20-12 20z" /><circle cx="20" cy="16" r="4" fill={BOLT} stroke="none" /></>,
  Space: <><path d="M5 34V16L20 6l15 10v18z" /><path d="M16 34V23h8v11" stroke={BOLT} /></>,
  Food: <><path d="M5 11q15-7 30 0L20 36z" /><path d="M15 16h.01M24 15h.01M20 24h.01" stroke={BOLT} strokeWidth="4.400" /></>,
  Mentors: <><circle cx="14" cy="13" r="5.500" /><path d="M4 34a10 10 0 0 1 20 0" /><circle cx="28.500" cy="16" r="4" stroke={BOLT} /><path d="M27 25.200A8 8 0 0 1 36 33" stroke={BOLT} /></>,
  Prizes: <><path d="M12 6h16v8a8 8 0 0 1-16 0z" /><path d="M12 9H6v1.500a6 6 0 0 0 6 6M28 9h6v1.500a6 6 0 0 1-6 6" /><path d="M20 22v7" /><path d="M14 34h12" stroke={BOLT} /></>,
};

export function ItemIcon({ name }: { name: string }) {
  if (!icons[name]) return null;
  return <svg className="item-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false" fill="none" stroke="#111" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">{icons[name]}</svg>;
}
