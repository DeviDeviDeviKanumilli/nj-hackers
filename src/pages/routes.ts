import { site } from "../content";

export const pages = [
  { path: "/", title: "NJ Hackers | A community for builders", description: site.description },
  { path: "/competitions/", title: "Competitions: hackathons and CTFs | NJ Hackers", description: "Hackathons and CTFs for New Jersey high schoolers: what a hackathon is, how it works and what people build, how CTFs work, and where to find one." },
  { path: "/photos/", title: "Gallery | NJ Hackers", description: "People, projects, and moments from the NJ Hackers builder community, our events, and the hackathons we take part in." },
  { path: "/get-involved/", title: "Get involved | NJ Hackers", description: "Join NJ Hackers as a builder, mentor, volunteer, hackathon partner, or supporter." },
  { path: "/faq/", title: "FAQ | NJ Hackers", description: "Questions about our builder community, events, hackathon partnerships, and getting involved." },
] as const;

const notFound = { path: "/404/", title: "Page not found | NJ Hackers", description: "Find your way back to NJ Hackers." } as const;
export type Page = (typeof pages)[number] | typeof notFound;

export function getPage(path: string): Page {
  const normalized = "/" + path.split("?")[0].split("/").filter(Boolean).join("/");
  return pages.find((page) => page.path.replace(/\/$/, "") === normalized.replace(/\/$/, "")) ?? notFound;
}
