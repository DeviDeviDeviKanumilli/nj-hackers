import { site } from "../content";

export const pages = [
  { path: "/", title: "NJ Hackers | A community for builders", description: site.description },
  { path: "/about/", title: "About NJ Hackers", description: "A New Jersey community for builders of all kinds. We host events and partner with other hackathons to bring people together." },
  { path: "/hackathons/", title: "What is a hackathon? | NJ Hackers", description: "Learn what a hackathon is, how it works, what you can build, and how beginners can get involved." },
  { path: "/photos/", title: "Photos | NJ Hackers", description: "People, projects, and moments from the NJ Hackers builder community, our events, and the hackathons we take part in." },
  { path: "/get-involved/", title: "Get involved | NJ Hackers", description: "Join NJ Hackers as a builder, mentor, volunteer, hackathon partner, or supporter." },
  { path: "/faq/", title: "FAQ | NJ Hackers", description: "Questions about our builder community, events, hackathon partnerships, and getting involved." },
] as const;

const notFound = { path: "/404/", title: "Page not found | NJ Hackers", description: "Find your way back to NJ Hackers." } as const;
export type Page = (typeof pages)[number] | typeof notFound;

export function getPage(path: string): Page {
  const normalized = "/" + path.split("?")[0].split("/").filter(Boolean).join("/");
  return pages.find((page) => page.path.replace(/\/$/, "") === normalized.replace(/\/$/, "")) ?? notFound;
}
