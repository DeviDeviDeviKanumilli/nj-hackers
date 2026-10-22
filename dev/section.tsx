// Development only (never built): renders sections by themselves, so one can be built and
// checked without the rest of the page. /dev/?s=Hero or /dev/?s=Hero,Marquee
import { StrictMode, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles/base.css";

const modules = import.meta.glob<Record<string, ComponentType>>("../src/sections/*/*.tsx");
const names = (new URLSearchParams(location.search).get("s") ?? "Hero").split(",");
const sections = await Promise.all(
  names.map(async (name) => {
    const load = modules[`../src/sections/${name}/${name}.tsx`];
    if (!load) throw new Error(`No section called ${name} in src/sections`);
    return (await load())[name];
  }),
);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {sections.map((Section, i) => (
      <Section key={i} />
    ))}
  </StrictMode>,
);
