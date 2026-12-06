// Everything the page says about the event lives here.
//
// Confirmed in the NJ Hackers Discord: the name (JerseyJams), the dates (Jan 23-30) and that
// NJ Hackers runs it. Everything marked TODO(owner) is a placeholder: change it before launch.

export const event = {
  name: "JerseyJams",
  host: "NJ Hackers",
  // TODO(owner): the NJ Hackers site's real address.
  hostUrl: "https://example.com/nj-hackers",
  dates: "Jan 23 – 30, 2027",
  kickoff: "Saturday, Jan 23",
  // TODO(owner): the real kickoff and deadline times. The hero counts down to kickoffAt.
  kickoffAt: "2027-01-23T12:00:00-05:00",
  endsAt: "2027-01-30T23:59:00-05:00",
  deadline: "Saturday, Jan 30",
  // TODO(owner): the sign-up form, the Discord invite and a contact address.
  signup: "https://example.com/jerseyjams-signup",
  discord: "https://example.com/nj-hackers-discord",
  email: "hello@example.com",
};

/** How the jam works. Each rule has a little pixel sprite (see components/Sprite.tsx). */
export const rules = [
  {
    sprite: "hourglass",
    title: "One week",
    body: "Kickoff is Saturday, Jan 23. Games are due a week later, on Saturday, Jan 30.",
  },
  {
    sprite: "team",
    // TODO(owner): confirm the team size.
    title: "Solo or a team of up to four",
    body: "Bring your friends, or find teammates in our Discord.",
  },
  {
    sprite: "controller",
    title: "Any engine",
    body: "Godot, Unity, GameMaker, Scratch, PICO-8 or plain JavaScript. If someone can play it, it counts.",
  },
  {
    sprite: "envelope",
    // TODO(owner): the team floated a Jersey theme; keep or cut this hint once it's decided.
    title: "A secret theme",
    body: "Everyone hears the theme at kickoff, so nobody gets a head start. One hint: it's very Jersey.",
  },
] as const;

/** The week, in order. TODO(owner): times, workshop topics and the showcase date. */
export const schedule = [
  { when: "Sat, Jan 23", what: "Kickoff", body: "We reveal the theme, help you find a team, and the clock starts." },
  { when: "Jan 24 – 29", what: "Build week", body: "Workshops, office hours and playtests in the Discord while you build." },
  { when: "Sat, Jan 30", what: "Submissions close", body: "Upload a playable build with a short description and a screenshot or two." },
  { when: "After the jam", what: "Showcase", body: "We play every game, the judges pick the winners, and everyone gets to show off." },
];

/** TODO(owner): placeholder categories; the prizes themselves are still to come. */
export const prizes = [
  { sprite: "trophy", title: "Best game", body: "The one we can't stop playing." },
  { sprite: "bulb", title: "Best use of the theme", body: "The game that takes the theme somewhere nobody expected." },
  { sprite: "sprout", title: "Best first game", body: "For someone who had never finished a game before this week." },
  { sprite: "heart", title: "Crowd favorite", body: "Voted by everyone who took part." },
] as const;

/** TODO(owner): check every answer here. */
export const faq = [
  {
    q: "Who can take part?",
    a: "Students, especially middle and high schoolers in New Jersey. You don't need to be an NJ Hackers member.",
  },
  { q: "How much does it cost?", a: "Nothing. JerseyJams is free." },
  {
    q: "Is it in person?",
    a: "The jam runs online, in the NJ Hackers Discord, so you can build from home.",
  },
  {
    q: "I've never made a game. Can I still join?",
    a: "Yes. Pick an engine that looks friendly, come to the kickoff workshops, and aim small: one fun idea, finished, beats a huge one that isn't.",
  },
  {
    q: "What do I hand in?",
    a: "A playable build, a short description of the game and a screenshot or two. A web build is easiest for the judges to play.",
  },
  {
    q: "Can I use art, music or code I didn't make?",
    a: "Free assets are fine if you credit them. The game itself has to be made during the jam.",
  },
];

/** The hero cycles through these: "Make a ___ in a week." */
export const genres = ["platformer", "puzzle game", "horror game", "rhythm game", "roguelike", "cozy game", "racing game"];
