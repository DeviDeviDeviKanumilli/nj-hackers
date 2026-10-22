// Every word on the page lives here, so copy edits never touch layout code.
// Nothing is announced yet: when the first event is set, add its date, place and sign-up
// link to `event` below and to the hero; the Get involved and FAQ copy say where.

export const site = {
  name: "NJ Hackers",
  description:
    "NJ Hackers is a nonprofit that runs hackathons in New Jersey: weekends where people team up, learn fast, and build something real.",
};

export const nav = [
  { href: "#why", label: "About" },
  { href: "#how-it-works", label: "Hackathons" },
  { href: "#get-involved", label: "Get involved" },
  { href: "#faq", label: "FAQ" },
] as const;

export const hero = {
  lead: "Hack the",
  title: "Garden State.",
  lede: "NJ Hackers is a nonprofit that runs hackathons: weekends where people team up, learn fast, and build something real.",
  cta: { href: "#get-involved", label: "Get involved" },
  art: "New Jersey cut from a photo of a circuit board.",
};

export const marquee = ["Hack the Garden State", "Build something real", "Come alone, leave with a team"];

export const why = {
  title: "Your turn.",
  statement:
    "A lot of modern technology was invented in New Jersey. NJ Hackers runs hackathons so more people here get to build things of their own.",
  art: "Edison’s laboratory at Menlo Park: long work tables covered in apparatus, shelves of bottles, men at work.",
  caption: "Edison’s lab at Menlo Park, drawn for Frank Leslie’s Illustrated Newspaper, January 10, 1880.",
};

export const madeTitle = "Made in New Jersey";

export type Invention = {
  year: number;
  title: string;
  place: string;
  detail: string;
  art: "lightning" | "grid" | "radar" | "terminal";
};

export const madeInNJ: Invention[] = [
  {
    year: 1876,
    title: "Edison’s lab",
    place: "Menlo Park",
    detail: "His “invention factory.” The phonograph came out of it in 1877, a light bulb that lasted in 1879.",
    art: "lightning",
  },
  {
    year: 1947,
    title: "The transistor",
    place: "Bell Labs, Murray Hill",
    detail: "Bardeen and Brattain got a sliver of germanium to amplify a signal. Every chip since is built from them.",
    art: "grid",
  },
  {
    year: 1964,
    title: "The Big Bang’s afterglow",
    place: "Bell Labs, Holmdel",
    detail: "Penzias and Wilson couldn’t get rid of a faint hiss in their horn antenna. It was left over from the start of the universe.",
    art: "radar",
  },
  {
    year: 1969,
    title: "Unix",
    place: "Bell Labs, Murray Hill",
    detail: "Ken Thompson and Dennis Ritchie wrote an operating system for a spare computer. The phone in your pocket still runs on its ideas.",
    art: "terminal",
  },
];

export const howItWorks = {
  title: "How a hackathon works",
  note: "A hackathon is a short, focused stretch of building, usually a weekend. You show up, find a team, and make something real by the end.",
  steps: [
    { title: "Pick a problem", body: "Pitch an idea or join someone else’s. Teams form at the start, so you can come alone." },
    { title: "Build it together", body: "That’s most of the weekend. Code, design, test, break it, fix it. Mentors are around when you’re stuck." },
    { title: "Show your work", body: "Every team demos what they made, finished or not, and you get to see what everyone else built." },
  ],
  buildsTitle: "What people build",
  builds: [
    { title: "Apps and websites", body: "Something people can try at the demo." },
    { title: "Hardware", body: "Boards, sensors, and things that move or light up." },
    { title: "Games", body: "Small, playable, and built from scratch." },
    { title: "Local fixes", body: "Tools for a school, a club, or a town." },
  ],
};

export const getInvolved = {
  title: "Get involved",
  note: "Nothing is scheduled yet. Sign-ups open when the first event is announced, and they’ll be posted on this page.",
  board: { label: "Next event", status: "To be announced" },
  roles: [
    { title: "Hackers", body: "Students and anyone else who wants to build something. You don’t need experience.", status: "Opens with events" },
    { title: "Mentors & volunteers", body: "Help teams get unstuck during the event, or help us run it.", status: "Coming soon" },
    { title: "Sponsors & partners", body: "Back an event with space, food, prizes, or funding.", status: "Coming soon" },
  ],
  needsTitle: "What it takes to run a hackathon",
  needs: [
    { title: "Space", body: "A venue that fits everyone, with power and Wi-Fi." },
    { title: "Food", body: "Meals and snacks to keep teams going." },
    { title: "Mentors", body: "People who’ve built things and can help." },
    { title: "Prizes", body: "Something for teams to aim for." },
  ],
  badge: { org: "NJ Hackers", role: "Hacker", line: "Hack the Garden State" },
};

export const faq = {
  title: "Questions",
  note: "Details like dates, location, and eligibility will be added here once the first event is set.",
  items: [
    { q: "What is a hackathon?", a: "An event where people form small teams and build a project, often software, over a short stretch of time, usually a weekend. It ends with teams showing what they made." },
    { q: "Do I need to know how to code?", a: "No. Teams need designers, writers, researchers, and people who ask good questions. A hackathon is also one of the fastest ways to learn." },
    { q: "Do I need a team or an idea?", a: "No. Many people arrive without either. There’s time at the start to share ideas and form teams." },
    { q: "Who can come?", a: "Eligibility will be posted with each event." },
    { q: "What should I bring?", a: "A laptop and a charger. Anything else will be listed with the event details." },
    { q: "When is the next NJ Hackers event?", a: "Nothing is announced yet. Dates, location, eligibility, and registration will be posted on this page first." },
    { q: "How can my organization support NJ Hackers?", a: "We’re putting together sponsorship and partnership options. Details will be shared here soon." },
  ],
};

export const closing = {
  title: "Build something in New Jersey.",
  note: "The first NJ Hackers event hasn’t been announced yet. When it is, the date and sign-up link will be here first.",
  // Our fonts have no "✦"; "•" is in all of them.
  ring: "NJ Hackers • Hack the Garden State • ",
};

export const footer = {
  meta: "A nonprofit organization in New Jersey, USA",
  credit:
    "Board photo: Evan-Amos, public domain, via Wikimedia Commons. Lab drawing: Frank Leslie’s Illustrated Newspaper, January 10, 1880, via the Library of Congress.",
  loop: "Hack the Garden State • Build something real • ",
};
