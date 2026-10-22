import { lazy, useId } from "react";
import { Enhance } from "../../lib/Enhance";
import { useFinePointer } from "../../lib/media";
import { footer, nav } from "../../content";
import "./SiteFooter.css";

const CurvedLoop = lazy(() => import("../../components/reactbits/CurvedLoop/CurvedLoop"));

// The loop's geometry, shared by the live CurvedLoop and its still, so the swap is invisible.
// Units are CurvedLoop's 1440 x 120 viewBox: the text scales with the width of the footer.
const FONT_SIZE = 84;
const CURVE = 120; // a gentle sag, like a wire strung between two posts
const LETTER_SPACING = 1;
const ARC = `M-100,40 Q500,${40 + CURVE} 1540,40`; // CurvedLoop's own "arc" path for this curve
// CurvedLoop trims trailing space and adds one no-break space per repeat; the still does the same.
const LOOP_TEXT = `${footer.loop.replace(/\s+$/, "")} `;
const SVG_STYLE = { fontSize: FONT_SIZE, fontWeight: 400, letterSpacing: LETTER_SPACING };

// The prerendered, reduced-motion and far-from-view version: the same words on the same arc, at
// rest where the live loop starts. CurvedLoop's own server markup is invisible until it measures.
function LoopStill() {
  const id = `footer-arc-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div className="site-footer__jacket">
      <svg className="site-footer__arc" viewBox="0 0 1440 120" style={SVG_STYLE} focusable="false">
        <defs>
          <path id={id} d={ARC} fill="none" />
        </defs>
        <text xmlSpace="preserve">
          <textPath href={`#${id}`} xmlSpace="preserve">
            {LOOP_TEXT.repeat(3)}
          </textPath>
        </text>
      </svg>
    </div>
  );
}

export function SiteFooter() {
  const fine = useFinePointer();
  return (
    <footer className="site-footer theme-dark">
      {/* Decorative: it repeats the hero's lines, so assistive tech skips it. */}
      <Enhance className="site-footer__loop" aria-hidden margin="30% 0px" fallback={<LoopStill />}>
        {() => (
          <CurvedLoop
            marqueeText={footer.loop}
            shape="arc"
            curveAmount={CURVE}
            speed={1}
            direction="left"
            interactive={fine}
            pauseOnHover
            fontSize={FONT_SIZE}
            fontWeight={400}
            letterSpacing={LETTER_SPACING}
            scrollBoost={0.25}
          />
        )}
      </Enhance>

      <div className="site-footer__base">
        <div className="site-footer__row">
          <nav className="site-footer__nav" aria-label="Footer">
            <ul>
              {nav.map(({ href, label }) => (
                <li key={href}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <p className="site-footer__meta">{footer.meta}</p>
        </div>
        <p className="site-footer__credit">{footer.credit}</p>
      </div>
    </footer>
  );
}
