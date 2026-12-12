// Shared copy and navigation. Event announcements belong on the Get involved page.

export const site = {
  name: "NJ Hackers",
  description:
    "NJ Hackers is a New Jersey nonprofit and community for builders. We host events and partner with hackathons to help people learn, connect, and make things together.",
};

// TODO(owner): placeholders. Replace with the real sign-up link and email before deploying.
export const links = {
  updates: "https://example.com/nj-hackers-updates",
  email: "hello@example.com",
};

export const nav = [
  // The home page is the About page: this link goes to its mission section.
  { href: "/#mission", label: "About" },
  { href: "/competitions/", label: "Competitions" },
  { href: "/get-involved/", label: "Get involved" },
  { href: "/faq/", label: "FAQ" },
  { href: "/photos/", label: "Gallery" },
] as const;

export const hero = {
  lead: "Hack the",
  title: "Garden State.",
  lede: "A community for builders in New Jersey. We bring people together to make things, host our own events, and partner with other hackathons.",
  cta: { href: "/get-involved/", label: "Get involved" },
  art: "New Jersey outline with the NJ Hackers monogram.",
};

// Home page, after the landing: the mission, then our partners.
export const mission = {
  title: "Our mission",
  statement:
    "NJ Hackers brings together people who like making things: developers, designers, makers, artists, and anyone curious enough to try.",
  points: [
    { title: "Bring builders together", body: "Come alone and leave with a team. Share what you know and build with the people around you." },
    { title: "Host our own events", body: "Events in New Jersey for builders of all kinds, including people who are just starting out." },
    { title: "Partner with other hackathons", body: "We work with other organizers so our community has more chances to build." },
  ],
};

// `tile` is the logo's own background colour, so each logo sits on a tile that matches it.
export type Partner = { name: string; href?: string; tile?: string; logo?: { src: string; width: number; height: number } };

// Only organizations that have agreed to be listed. Logos go in public/partners/.
export const partners: Partner[] = [
  { name: "CodePatch STEM", href: "https://codepatchstem.org/", tile: "#07051a", logo: { src: "/partners/codepatch-stem.webp", width: 649, height: 120 } },
  { name: "Minorities in STEM", href: "https://minoritiesinstem.org/", tile: "#f8f7f0", logo: { src: "/partners/minorities-in-stem.webp", width: 319, height: 320 } },
];

export const partnersBand = {
  title: "Our partners",
  note: "We partner with other hackathons and organizations to bring our community together around more chances to build.",
};

// PLACEHOLDER: no sponsors have been named yet. Replace with the real ones (same shape as
// partners, logos in public/partners/) before deploying; `placeholder` entries render as empty slots.
export const sponsorsBand = {
  title: "Our sponsors",
  note: "The organizations that make our events possible, with space, food, equipment, prizes, and funding.",
};
export const sponsors: (Partner & { placeholder?: boolean })[] = [
  { name: "Velvt", href: "https://getvelvt.com/", tile: "#ffffff", logo: { src: "/partners/velvt.webp", width: 256, height: 120 } },
  { name: "Hack Club", href: "https://hackclub.com/", tile: "#ffffff", logo: { src: "/partners/hack-club.svg", width: 526, height: 184 } },
  { name: "Sponsor", placeholder: true },
  { name: "Sponsor", placeholder: true },
];

// The team, with photos in public/team/ (square crops, 400px). Names are still to come: until a
// name is filled in, the card shows the role alone.
export type Member = { name?: string; role: string; photo?: string; href?: string; placeholder?: boolean };
export const teamBand = { title: "Our team", note: "The people who run NJ Hackers and its events." };
export const team: Member[] = [
  { name: "Devi Kanumilli", role: "Founder", photo: "/team/founder-1-400.webp" },
  { name: "Ethan Wellner", role: "Founder", photo: "/team/founder-2-400.webp" },
  { name: "Sparsh Roy", role: "Commodore", photo: "/team/commodore-400.webp" },
  { name: "Arisha Islam", role: "Outreach Lead", photo: "/team/outreach-lead-400.webp" },
  { name: "Rahul Allala", role: "Treasurer", photo: "/team/treasurer-400.webp" },
  { name: "Wasim Vorvoi", role: "Technical Lead", photo: "/team/technical-lead-400.webp" },
  { name: "Ishaan Arya", role: "Event Coordinator", photo: "/team/event-coordinator-400.webp" },
  { name: "Aditya Ravishankar", role: "Event Coordinator", photo: "/team/event-coordinator-2-400.webp" },
  { name: "Adithiya Venkatakrishnan", role: "Social Media Manager", photo: "/team/social-media-manager-400.webp" },
];
// The second row under the core team: regional leads, then sponsorships and partnerships liaisons.
export const leads: Member[] = [
  { name: "Daksh Sharma", role: "Regional Lead", photo: "/team/regional-lead-1-400.webp" },
  { name: "Matthew Kwo", role: "Regional Lead", photo: "/team/regional-lead-4-400.webp" },
  { name: "Kieran Zhu", role: "Regional Lead", photo: "/team/regional-lead-5-400.webp" },
  { name: "Deva Lingam", role: "Regional Lead", photo: "/team/regional-lead-6-400.webp" },
  { name: "Advaith Banigandlapati", role: "Sponsorships and Partnerships Liaison", photo: "/team/sponsorships-partnerships-400.webp" },
  { name: "Aarush Pandey", role: "Sponsorships and Partnerships Liaison", photo: "/team/sponsorships-partnerships-2-400.webp" },
  { name: "Avignha Sharma", role: "Sponsorships and Partnerships Liaison", photo: "/team/sponsorships-partnerships-3-400.webp" },
];
// Volunteers, with photos in public/team/.
export const volunteers: Member[] = [
  { name: "Caden Huh", role: "Volunteer", photo: "/team/volunteer-caden-huh-400.webp" },
  { name: "Ashwin Madhan", role: "Volunteer", photo: "/team/volunteer-ashwin-madhan-400.webp" },
  { name: "Junyi Liu", role: "Volunteer", photo: "/team/volunteer-junyi-liu-400.webp" },
  { name: "Rithvik Hariprakash", role: "Programmer", photo: "/team/volunteer-rithvik-hariprakash-400.webp" },
  { name: "Vyom Singh", role: "Social Media", photo: "/team/volunteer-vyom-singh-400.webp" },
  { name: "Aditya Ashwin", role: "Volunteer", photo: "/team/volunteer-aditya-ashwin-400.webp" },
  { name: "Rina Lee", role: "Volunteer", photo: "/team/volunteer-rina-lee-400.webp" },
  { name: "Arnav Saxena", role: "Volunteer", photo: "/team/volunteer-arnav-saxena-400.webp" },
  { name: "Alicia Chen", role: "Designer", photo: "/team/volunteer-alicia-chen-400.webp" },
  { name: "Ramit Jadli", role: "Volunteer", photo: "/team/volunteer-ramit-jadli-400.webp" },
];

export const marquee = ["Hack the Garden State", "Build something real", "Come alone, leave with a team"];

export const why = {
  title: "Your turn.",
  statement:
    "NJ Hackers brings together people who like making things: developers, designers, makers, artists, and anyone curious enough to try. Bring your interests, share what you know, and build with people around you.",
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
  note: "A hackathon is an event where people team up to design and build a project in a short time, usually a weekend. You learn as you go and share what you made at the end.",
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

// Things people built, from the gallery: photo number in photos.json (1-based) and what's in it.
export const builtThings = [
  { photo: 14, label: "Drone" },
  { photo: 13, label: "Rover and its 3D model" },
  { photo: 3, label: "Robot dog" },
  { photo: 15, label: "3D printer" },
];

// The Competitions page: hackathons (with howItWorks and builtThings above) and CTFs. Outside links were checked on 2026-12-03; each is run by its own
// organizer, not by NJ Hackers.
export const competitions = {
  title: "Compete.",
  note: "Hackathons and CTFs for New Jersey high schoolers who want to build, break, and learn: NJ Hackers events when they’re announced, and good ones to enter right now.",
  board: { label: "Next NJ Hackers event", status: "To be announced" },
  hackathons: {
    title: "Hackathons",
    body: "An event where people form small teams and build a project, often software, over a short stretch of time, usually a weekend. It ends with teams showing what they made.",
    links: [
      { href: "https://hackathons.hackclub.com/", name: "High school hackathons", body: "Hack Club’s list of online and in-person high school hackathons." },
      { href: "https://www.mlh.com/events", name: "MLH events", body: "Major League Hacking’s calendar of hackathons around the world." },
    ],
  },
  ctfs: {
    title: "CTFs",
    body: "CTF stands for capture the flag. It’s a cybersecurity competition: every challenge hides a secret string, the flag. Find it, submit it, and score points. Most CTFs are online, and you can play alone or on a team.",
    categories: [
      { title: "Cryptography", body: "Break a code, or undo one someone made on purpose." },
      { title: "Web", body: "Find the hole in a website: a login that trusts too much, a page that shows too much." },
      { title: "Forensics", body: "Dig through files, images, and network recordings for what’s hidden in them." },
      { title: "Reverse engineering", body: "Work out what a program does without its source code." },
      { title: "Binary exploitation", body: "Make a program do something it was never meant to." },
      { title: "The one rule", body: "Only hack what a competition gives you permission to. Everything happens inside the challenge." },
    ],
    links: [
      { href: "https://picoctf.org/", name: "CyLab Security Academy", body: "Carnegie Mellon’s free cybersecurity learning platform, formerly picoCTF." },
      { href: "https://overthewire.org/wargames/", name: "OverTheWire", body: "Free wargames that teach security concepts one level at a time." },
      { href: "https://ctftime.org/", name: "CTFtime", body: "The calendar of upcoming CTFs around the world, with team rankings and writeups." },
    ],
  },
  fine: "Outside hackathons and CTFs set their own registration and eligibility. Check with each organizer before signing up.",
};

export const getInvolved = {
  title: "Get involved",
  note: "Bring an idea, help someone else build theirs, or team up with us on an event. There’s a place for you here.",
  board: { label: "Next event", status: "To be announced" },
  roles: [
    { title: "Builders", body: "Developers, designers, makers, artists, and people with an idea. Come to learn, share a project, or find people to build with.", action: { label: "Get event updates", href: "updates" } },
    { title: "Mentors & volunteers", body: "Share what you know, help a project along, or lend a hand at a community event.", action: { label: "Offer to help", href: "mailto", subject: "Mentoring or volunteering" } },
    { title: "Hackathon partners", body: "Organizing a hackathon? We partner with other organizers to bring our community together around more opportunities to build.", action: { label: "Propose a partnership", href: "mailto", subject: "Hackathon partnership" } },
    { title: "Sponsors & supporters", body: "Help make community events possible with space, food, equipment, prizes, or funding.", action: { label: "Talk to us about support", href: "mailto", subject: "Supporting NJ Hackers" } },
  ],
  needsTitle: "What it takes to run a hackathon",
  needs: [
    { title: "Space", body: "A venue that fits everyone, with power and Wi-Fi." },
    { title: "Food", body: "Meals and snacks to keep teams going." },
    { title: "Mentors", body: "People who’ve built things and can help." },
    { title: "Prizes", body: "Something for teams to aim for." },
  ],
  badge: { org: "NJ Hackers", role: "Builder", line: "Hack the Garden State" },
};

export const faq = {
  title: "Questions",
  note: "Dates, locations, and eligibility depend on the event. Check the details from each organizer before signing up.",
  items: [
    { q: "Who is NJ Hackers for?", a: "Builders of all kinds. Our community includes developers, designers, makers, artists, and people who are just starting to explore an idea. You don’t need to call yourself a hacker to belong here." },
    { q: "Do you only run hackathons?", a: "We’re a community for people who like making things. We host our own events and also partner with other hackathons, bringing builders together to meet, learn, and collaborate." },
    { q: "What is a hackathon?", a: "An event where people form small teams and build a project, often software, over a short stretch of time, usually a weekend. It ends with teams showing what they made." },
    { q: "Do I need to know how to code?", a: "No. Teams need designers, writers, researchers, and people who ask good questions. A hackathon is also one of the fastest ways to learn." },
    { q: "Do I need a team or an idea?", a: "No. Many people arrive without either. There’s time at the start to share ideas and form teams." },
    { q: "Who can come?", a: "Eligibility will be posted with each event." },
    { q: "What should I bring?", a: "A laptop and a charger. Anything else will be listed with the event details." },
    { q: "Where can I find upcoming events?", a: "Check the Get involved page for event updates. For partner hackathons, registration and eligibility are set by the event’s organizers." },
    { q: "Can another hackathon partner with NJ Hackers?", a: "Yes. We partner with other hackathons as well as hosting our own events. If you’re an organizer, connect with the community about working together." },
    { q: "How can my organization support NJ Hackers?", a: "You can support our community with venues, food, equipment, mentorship, prizes, or funding. Hackathon organizers can also collaborate with us as event partners." },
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
