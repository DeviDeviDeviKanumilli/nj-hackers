import { lazy, Suspense, useEffect, useState } from "react";
import { Cabinet } from "./components/Cabinet";
import { Countdown } from "./components/Countdown";
import { GULL_PALETTE, GULL_PORTRAIT } from "./components/gullRun";
import ClickSpark from "./components/reactbits/ClickSpark/ClickSpark";
import FuzzyText from "./components/reactbits/FuzzyText/FuzzyText";
import PixelCard from "./components/reactbits/PixelCard/PixelCard";
import RotatingText from "./components/reactbits/RotatingText/RotatingText";
import Shuffle from "./components/reactbits/Shuffle/Shuffle";
import TextType from "./components/reactbits/TextType/TextType";
import { Icon, Sprite } from "./components/Sprite";
import { event, faq, genres, prizes, rules, schedule } from "./content";

// The title screen's pixel field is WebGL; load it after the page so the words come first.
const PixelBlast = lazy(() => import("./components/reactbits/PixelBlast/PixelBlast"));

const mail = (subject: string) => `mailto:${event.email}?subject=${encodeURIComponent(subject)}`;
const GULL_LINE = "Kickoff is still a while away. Until then, try to beat my best score. Fries are worth five points.";
const PRIZE_COLORS =[["#ffec27", "#ffa300"], ["#ffec27", "#fff1e8"], ["#00e436", "#008751"], ["#ff77a8", "#ff004d"]];

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

// The title screen's menu. A blinking cursor sits on Sign up until you point at, or tab to,
// another item, the way a game's start menu works.
function TitleMenu() {
  const items = [
    { label: "Sign up", href: event.signup },
    { label: "Join the Discord", href: event.discord },
    { label: "Sponsor the jam", href: "#sponsor" },
  ];
  return (
    <nav className="menu" aria-label="Get started">
      {items.map((item) => (
        <a key={item.label} className="menu__item" href={item.href}>
          <Icon name="cursor" scale={4} className="menu__cursor" />
          {item.label}
        </a>
      ))}
    </nav>
  );
}

export function App() {
  const reduced = useReducedMotion();
  return (
    <ClickSpark sparkColor={["#ffec27", "#ff77a8", "#29adff"]} shape="pixel" sparkCount={10} sparkRadius={26} disabled={reduced}>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="wrap top__inner">
          <a className="top__logo" href="#top" aria-label="JerseyJams, back to top">
            <Icon name="controller" scale={2} />
            JerseyJams
          </a>
          <nav className="top__nav" aria-label="Sections">
            <a href="#about">How it works</a>
            <a href="#schedule">Schedule</a>
            <a href="#prizes">Prizes</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a className="btn btn--small" href={event.signup}>Sign up</a>
        </div>
      </header>

      <main id="main">
        <section className="title" id="top" aria-labelledby="title-name">
          <div className="title__field" aria-hidden="true">
            {!reduced && (
              <Suspense fallback={null}>
                <PixelBlast
                  variant="square"
                  pixelSize={6}
                  color="#ff77a8"
                  patternScale={2.2}
                  patternDensity={0.95}
                  enableRipples
                  rippleSpeed={0.35}
                  rippleThickness={0.12}
                  speed={0.35}
                  edgeFade={0.25}
                  transparent
                  dpr={0.5}
                />
              </Suspense>
            )}
          </div>
          <div className="wrap title__inner">
            <p className="title__host">{event.host} presents</p>
            <h1 className="title__name" id="title-name">{event.name}</h1>
            <p className="title__lede">
              Make a{" "}
              <RotatingText
                texts={genres}
                mainClassName="title__genre"
                staggerFrom="last"
                staggerDuration={0.02}
                rotationInterval={2800}
                auto={!reduced}
              />{" "}
              in a week.
            </p>
            <p className="title__what">A week-long game jam for students in New Jersey, {event.dates}.</p>
            <TitleMenu />
          </div>
          <Countdown className="title__count" />
        </section>

        <section className="band" id="about" aria-labelledby="about-title">
          <div className="wrap split">
            <h2 id="about-title" className="h2">How it works</h2>
            <ul className="rules">
              {rules.map((rule) => (
                <li key={rule.title} className="rule">
                  <span className="tile"><Icon name={rule.sprite} scale={4} /></span>
                  <div>
                    <h3 className="h3">{rule.title}</h3>
                    <p>{rule.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band" aria-labelledby="play-title">
          <div className="wrap split">
            <h2 id="play-title" className="h2">Warm up</h2>
            <div className="warm">
              <div className="dialog">
                <span className="dialog__face"><Sprite rows={GULL_PORTRAIT} palette={GULL_PALETTE} scale={4} /></span>
                <div className="dialog__body">
                  <p className="dialog__name">Gull</p>
                  <div className="dialog__lines">
                    <p className="dialog__ghost" aria-hidden="true">{GULL_LINE}▌</p>
                    <TextType as="p" text={GULL_LINE} typingSpeed={28} loop={false} startOnVisible cursorCharacter="▌" />
                  </div>
                </div>
              </div>
              <Cabinet />
            </div>
          </div>
        </section>

        <section className="band" id="schedule" aria-labelledby="schedule-title">
          <div className="wrap split">
            <h2 id="schedule-title" className="h2">The week</h2>
            <ol className="map">
              {schedule.map((stop, i) => (
                <li key={stop.what} className="stop">
                  <span className="stop__node" aria-hidden="true">
                    {i === schedule.length - 1 ? <Icon name="flag" scale={3} /> : i + 1}
                  </span>
                  <div className="stop__text">
                    <Shuffle
                      text={stop.when}
                      tag="p"
                      className="stop__when"
                      textAlign="left"
                      shuffleDirection="right"
                      duration={0.35}
                      shuffleTimes={2}
                      stagger={0.025}
                      triggerOnce
                      triggerOnHover
                      respectReducedMotion
                    />
                    <h3 className="h3">{stop.what}</h3>
                    <p>{stop.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="band" id="prizes" aria-labelledby="prizes-title">
          <div className="wrap split">
            <div>
              <h2 id="prizes-title" className="h2">Prizes</h2>
              <p className="split__note">The prizes are still being lined up. These are the awards we plan to give.</p>
            </div>
            <ul className="awards">
              {prizes.map((prize, i) => (
                <li key={prize.title}>
                  <PixelCard className="award" colors={PRIZE_COLORS[i]} theme="dark" radius={0} gap={5} pixelSize={3} opacity={0.25} noFocus>
                    <div className="award__body">
                      <span className="tile"><Icon name={prize.sprite} scale={4} /></span>
                      <h3 className="h3">{prize.title}</h3>
                      <p>{prize.body}</p>
                      <p className="award__status"><Icon name="lock" scale={2} /> Prize to be announced</p>
                    </div>
                  </PixelCard>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band" id="faq" aria-labelledby="faq-title">
          <div className="wrap split">
            <div>
              <h2 id="faq-title" className="h2">Questions</h2>
              <p className="split__note">
                Something else? <a href={mail("JerseyJams question")}>Email us</a> or ask in the{" "}
                <a href={event.discord}>Discord</a>.
              </p>
            </div>
            <div className="faq">
              {faq.map((item) => (
                <details key={item.q} className="faq__item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="band" id="sponsor" aria-labelledby="sponsor-title">
          <div className="wrap split">
            <h2 id="sponsor-title" className="h2">Sponsor the jam</h2>
            <div className="sponsor">
              <p>
                Fund a prize, a workshop or the kickoff, and put your name in front of New Jersey's next game
                developers.
              </p>
              <a className="btn" href={mail("Sponsoring JerseyJams")}>Email us about sponsoring</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="foot__name" aria-hidden="true">
          <FuzzyText fontSize="clamp(72px, 13vw, 190px)" fontWeight={400} fontFamily="'Jersey 10'" color="#fff1e8" baseIntensity={0.06} hoverIntensity={0.4} enableHover={!reduced} fps={30}>
            JerseyJams
          </FuzzyText>
        </div>
        <p>Run by <a href={event.hostUrl}>{event.host}</a>, a community for builders in New Jersey.</p>
        <p className="foot__dates">{event.dates}</p>
      </footer>
    </ClickSpark>
  );
}
