import { lazy } from "react";
import ScrollStack, { ScrollStackItem } from "../../components/reactbits/ScrollStack/ScrollStack";
import { Enhance } from "../../lib/Enhance";
import { useMediaQuery } from "../../lib/media";
import { howItWorks } from "../../content";
import "./HowItWorks.css";

const PixelCard = lazy(() => import("../../components/reactbits/PixelCard/PixelCard"));

// Literal colours: the pixel canvas can't read CSS variables. The pixels read as the LEDs and
// solder pads of the logo's circuit board.
const palettes = [
  { colors: ["#5b67ff", "#8f98ff", "#d3d9dc"], glow: "#5b67ff" }, // Apps and websites: screen light
  { colors: ["#ffb877", "#c07a3e", "#95a2a9"], glow: "#ffb877" }, // Hardware: filament, copper, steel
  { colors: ["#ffb877", "#5b67ff", "#eef1f3"], glow: "#ffb877" }, // Games
  { colors: ["#95a2a9", "#d3d9dc", "#c07a3e"], glow: "#c07a3e" }, // Local fixes
];

export function HowItWorks() {
  // ScrollStack renders directly (its server HTML is already a working sticky stack); this only
  // changes JS-side props, so hydration still matches.
  const still = useMediaQuery("(prefers-reduced-motion: reduce), (max-height: 560px)", false);

  return (
    <section id="how-it-works" data-nav-section="#how-it-works" className="band theme-light how" aria-labelledby="how-heading">
      <div className="wrap">
        <div className="how__grid">
          <div className="how__lead">
            <h2 id="how-heading" className="title">{howItWorks.title}</h2>
            <p className="note">{howItWorks.note}</p>
          </div>

          <div className="how__steps" role="list">
            <ScrollStack
              useWindowScroll
              smoothScroll={false}
              snap={false}
              stackPosition={112}
              itemDistance={72}
              itemStackDistance={22}
              itemScale={still ? 0 : 0.035}
              baseScale={0.92}
              dimAmount={still ? 0 : 0.18}
              blurAmount={0}
              tiltAmount={0}
              rotationAmount={0}
              holdDistance={120}
            >
              {howItWorks.steps.map((step, i) => (
                <ScrollStackItem key={step.title} itemClassName="how-step">
                  <div role="listitem" className="how-step__body">
                    <span className="how-step__n" aria-hidden="true">{i + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </ScrollStackItem>
              ))}
            </ScrollStack>
          </div>
        </div>

        <div className="how__builds">
          <h3 className="how__builds-title">{howItWorks.buildsTitle}</h3>
          <ul className="how__cards">
            {howItWorks.builds.map((build, i) => {
              const copy = (
                <div className="how-card__copy">
                  <h4>{build.title}</h4>
                  <p>{build.body}</p>
                </div>
              );
              const p = palettes[i];
              return (
                <Enhance key={build.title} as="li" className="how-card" fallback={<div className="how-card__still">{copy}</div>}>
                  {() => (
                    <PixelCard className="how-card__live" colors={p.colors} glowColor={p.glow} gap={6} pixelSize={3} fade={0.5} noFocus intro introDelay={i * 140} theme="dark" radius={6}>
                      {copy}
                    </PixelCard>
                  )}
                </Enhance>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
