import type { ReactNode } from "react";
import ClickSpark from "../../components/reactbits/ClickSpark/ClickSpark";
import { useReducedMotion } from "../../lib/media";
import "./GlobalEffects.css";

// The original tap burst creates a small canvas only while sparks are alive.
export function GlobalEffects({ children }: { children?: ReactNode }) {
  const reduced = useReducedMotion();
  return <ClickSpark className="fx-sparks" sparkColor={["#111111", "#444444", "#111111", "#666666"]} shape="streak" sparkSize={12} sparkRadius={32} sparkCount={9} sparkWidth={2.2} duration={520} easing="ease-out" randomness={0.45} gravity={0.4} glow={0.2} disabled={reduced}>{children}</ClickSpark>;
}
