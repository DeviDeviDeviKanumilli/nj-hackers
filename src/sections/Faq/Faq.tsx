import { lazy, useRef } from "react";
import { faq } from "../../content";
import { Enhance } from "../../lib/Enhance";
import { useFinePointer } from "../../lib/media";
import "./Faq.css";

const VariableProximity = lazy(() => import("../../components/reactbits/VariableProximity/VariableProximity"));

type Item = (typeof faq.items)[number];

// Native <details>: works without JavaScript, from the keyboard, and with find-in-page.
// With a mouse or trackpad, each question's letters thicken as the pointer passes (variable
// Archivo, weight 500 to 720), like current running through the line. The resting weight equals
// the plain-text fallback, so the swap is invisible; VariableProximity keeps the real text in an
// .sr-only copy, so the summary's accessible name never changes.
function FaqItem({ item, swell }: { item: Item; swell: boolean }) {
  const summaryRef = useRef<HTMLElement>(null);
  return (
    <details className="faq-item">
      <summary ref={summaryRef} className="faq-q">
        <Enhance as="span" className="faq-q-text" enabled={swell} fallback={item.q}>
          {() => (
            <VariableProximity
              label={item.q}
              containerRef={summaryRef}
              fromFontVariationSettings="'wght' 500"
              toFontVariationSettings="'wght' 720"
              radius={124}
              falloff="gaussian"
              smoothing={0.25}
            />
          )}
        </Enhance>
        <span className="faq-icon" aria-hidden="true" />
      </summary>
      <div className="faq-a">
        <p>{item.a}</p>
      </div>
    </details>
  );
}

export function Faq() {
  const fine = useFinePointer();
  return (
    <section id="faq" data-nav-section="#faq" className="band theme-light faq" aria-labelledby="faq-heading">
      <div className="wrap faq-grid">
        <div className="faq-lead">
          <h2 id="faq-heading" className="title">
            {faq.title}
          </h2>
          <p className="note">{faq.note}</p>
        </div>
        <div className="faq-list">
          {faq.items.map((item) => (
            <FaqItem key={item.q} item={item} swell={fine} />
          ))}
        </div>
      </div>
    </section>
  );
}
