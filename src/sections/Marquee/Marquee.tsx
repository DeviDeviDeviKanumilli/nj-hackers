import { Fragment, lazy } from "react";
import { Enhance } from "../../lib/Enhance";
import { marquee } from "../../content";
import "./Marquee.css";

const ScrollVelocity = lazy(() => import("../../components/reactbits/ScrollVelocity/ScrollVelocity"));

// A four-point spark between phrases ("✦" isn't in our fonts).
function Spark() {
  return (
    <svg className="marquee__spark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 0c.7 6.3 5.7 11.3 12 12-6.3.7-11.3 5.7-12 12-.7-6.3-5.7-11.3-12-12C6.3 11.3 11.3 6.3 12 0z" />
    </svg>
  );
}

const line = (
  <>
    {marquee.map((phrase) => (
      <Fragment key={phrase}>
        {phrase}
        <Spark />
      </Fragment>
    ))}
  </>
);

// The band between the hero and "Your turn.": the hero's words on the logo's ink blue, moving
// with the scroll. Decorative (it repeats the page's own copy), so it's hidden from assistive tech.
export function Marquee() {
  return (
    <div className="marquee" aria-hidden="true">
      <Enhance
        fallback={
          <div className="marquee__row marquee__row--still">
            <span className="marquee__line">{line}</span>
          </div>
        }
      >
        {() => (
          <ScrollVelocity
            texts={[line]}
            velocity={40}
            numCopies={4}
            parallaxClassName="marquee__row"
            scrollerClassName="marquee__line"
          />
        )}
      </Enhance>
    </div>
  );
}
