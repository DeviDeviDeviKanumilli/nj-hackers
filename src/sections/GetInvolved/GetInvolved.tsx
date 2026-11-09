import { lazy, type CSSProperties, type ReactNode } from "react";
import { Enhance } from "../../lib/Enhance";
import { brand } from "../../lib/brand";
import { useFinePointer, useWebGL2 } from "../../lib/media";
import { getInvolved } from "../../content";
import "./GetInvolved.css";

const SplitFlapText = lazy(() => import("../../components/reactbits/SplitFlapText/SplitFlapText"));
const SpotlightCard = lazy(() => import("../../components/reactbits/SpotlightCard/SpotlightCard"));
const DecryptedText = lazy(() => import("../../components/reactbits/DecryptedText/DecryptedText"));
const GlassIcons = lazy(() => import("../../components/reactbits/GlassIcons/GlassIcons"));

// A departure board: the one piece of news there is, the next event, still to be announced.
// Both rows share a 15-tile grid ("TO BE ANNOUNCED").
const board = {
  padTo: 15,
  fontSize: "clamp(15px, 4.6vw, 36px)",
  gap: "0.1em",
  tileRadius: "0.12em",
  tileColor: brand.night,
  charset: "alphanumeric",
  flipDuration: 0.11,
  stagger: 0.045,
  flipsPerChar: 6,
  glare: 0.35,
  depth: 0.6,
  order: "left",
  align: "left",
  tileStyle: "board",
  loop: false,
} as const;

function Board() {
  const { label, status } = getInvolved.board;
  const still = (
    <div className="involve__board-still">
      <span>{label}</span>
      <span className="involve__board-status">{status}</span>
    </div>
  );
  return (
    <div className="involve__board">
      <p className="sr-only">
        {label}: {status}.
      </p>
      <Enhance aria-hidden keep fallback={still}>
        {() => (
          <>
            <SplitFlapText {...board} words={[label.toUpperCase()]} textColor={brand.paper} intro />
            <SplitFlapText {...board} words={[status.toUpperCase()]} textColor={brand.filament} intro />
          </>
        )}
      </Enhance>
    </div>
  );
}

// The spotlight's surface comes from inline custom properties, so only style can override them.
const surface = {
  "--spotlight-card-surface": brand.night,
  "--spotlight-card-border": "rgb(238 241 243 / .08)",
  "--spotlight-card-shadow": "none",
} as CSSProperties;

function Role({ title, body, action }: (typeof getInvolved.roles)[number]) {
  const status = action.label;
  const fine = useFinePointer();
  const open = status === "Opens with events";
  const content = (
    <>
      <h3>{title}</h3>
      <p>{body}</p>
      <p className="role__status" data-open={open || undefined}>
        <Enhance as="span" fallback={status}>
          {() => (
            <DecryptedText text={status} animateOn="view" sequential revealDirection="start" speed={40} characters="01<>/#*_" scrambleColor={brand.arc} />
          )}
        </Enhance>
      </p>
    </>
  );
  return (
    <Enhance as="li" className="role" enabled={fine} fallback={<div className="role__row">{content}</div>}>
      {() => (
        <SpotlightCard className="role__row" style={surface} spotlightColor={brand.filament} intensity={0.5} spotlightSize={420} theme="dark">
          {content}
        </SpotlightCard>
      )}
    </Enhance>
  );
}

const glyph = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);
// Space, food (pizza: hackathon standard issue), mentors, prizes.
const icons: ReactNode[] = [
  glyph(<><path d="M4 21V6l8-3 8 3v15" /><path d="M9 21v-5h6v5M8 9h1m6 0h1M8 13h1m6 0h1" /></>),
  glyph(<><path d="M12 3 3.5 20.5h17z" /><path d="M6 15c4 1.5 8 1.5 12 0" /><circle cx="11" cy="11" r="1" /><circle cx="14" cy="17" r="1" /></>),
  glyph(<><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M14.5 14.5c3 0 6.5 1.8 6.5 5.5" /></>),
  glyph(<><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3M12 14v4m-4 3h8" /></>),
];
const plates = [
  `linear-gradient(135deg, ${brand.arc}, ${brand.ink})`,
  `linear-gradient(135deg, ${brand.filament}, ${brand.copper})`,
  `linear-gradient(135deg, ${brand.steel}, #4b5560)`,
  `linear-gradient(135deg, ${brand.copper}, #6b3f1c)`,
];

export function GetInvolved() {
  const webgl2 = useWebGL2();
  return (
    <section id="get-involved" data-nav-section="#get-involved" className="band theme-dark involve" aria-labelledby="involve-heading">
      <div className="wrap">
        <div className="involve__lead">
          <h2 id="involve-heading" className="title">{getInvolved.title}</h2>
          <p className="note">{getInvolved.note}</p>
          <Board />
        </div>

        <ul className="involve__roles">
          {getInvolved.roles.map((role) => (
            <Role key={role.title} {...role} />
          ))}
        </ul>

        <div className="involve__needs">
          <h3 className="involve__needs-title">{getInvolved.needsTitle}</h3>
          <Enhance className="involve__icons" aria-hidden motion={false} enabled={webgl2} fallback={null}>
            {() => (
              <GlassIcons
                items={icons.map((icon, i) => ({ icon, color: plates[i] }))}
                columns={4}
                labels="none"
                plate="tilt"
                // A shallow turn keeps the coloured plate behind the whole glass; at the default 30
                // degrees half the glass sat over the dark background and read as a dark smear.
                tilt={8}
                hover="lift"
                theme="dark"
                iconColor={brand.snow}
              />
            )}
          </Enhance>
          <ul className="involve__need-list">
            {getInvolved.needs.map((need) => (
              <li key={need.title}>
                <h4>{need.title}</h4>
                <p>{need.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
