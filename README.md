# JerseyJams

The website for JerseyJams, a week-long game jam run by NJ Hackers, Jan 23 – 30, 2027.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + static build in dist/
```

It's one static page (Vite + React + TypeScript, plain CSS) dressed as a game: a title screen
with a start menu, pixel sprites (`src/components/Sprite.tsx`), and **Gull Run**, a tiny canvas
game in an arcade cabinet (`src/components/gullRun.ts`).

## React Bits

The animated pieces (pixel field, rotating genre, rolling countdown, typing dialog, shuffling
dates, pixel cards, fuzzy footer, click sparks) come from [React Bits](https://reactbits.dev),
copied into `src/components/reactbits/`. To add or refresh one:

```sh
npm run reactbits -- ComponentName
```

Local changes to those files are marked with a `// JerseyJams:` comment at the top; re-fetching
a component overwrites them.

## Before launch

Everything the page says lives in `src/content.ts`. Only the name, the dates and the host are
confirmed; every `TODO(owner)` there is a placeholder:

- the sign-up form, the Discord invite, a contact email and the NJ Hackers site address
- the kickoff and deadline times (the title screen counts down to `kickoffAt`)
- online or in person, team size, who can take part, cost
- the theme hint, the schedule details and times, the showcase date
- the prize categories and the prizes
- the FAQ answers
