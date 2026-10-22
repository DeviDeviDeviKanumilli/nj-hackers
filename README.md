# NJ Hackers

The website for NJ Hackers, a nonprofit that runs hackathons in New Jersey. React 19, Vite and TypeScript, with animated components from [React Bits](https://reactbits.dev). The page is prerendered at build time, so the full content, headings and links are in the HTML before any JavaScript runs; the effects load afterwards. No analytics and no third-party requests; the four fonts are self-hosted.

## Run locally

Needs Node 20.19+ or 22.12+.

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, build, prerender into dist/
npm run preview    # serve dist/ the way it will be deployed
```

`npm run build` writes a static site to `dist/`. Vercel runs it on every deploy (`vercel.json`); any static host can serve `dist/`.

## Edit

- `src/content.ts`: every word on the page. Nothing is announced yet, so the hero has no event details; when an event is set, add its date, place and sign-up link there (the Get involved and FAQ copy say where they appear).
- `src/sections/<Section>/`: one folder per band of the page (markup and its CSS). `src/App.tsx` puts them in order.
- `src/styles/base.css`: fonts, colour tokens (sampled from the logo), type scale and the light/dark band themes. Canvas and WebGL effects can't read CSS variables, so the same colours are in `src/lib/brand.ts` as hex.
- `src/lib/Enhance.tsx`: every effect goes through `<Enhance>`. Its `fallback` is the real content or a still of the effect: that's what the prerendered HTML, screen readers, visitors who prefer reduced motion and browsers without WebGL get. The effect itself loads only in the browser, when it's near the viewport, and unmounts when it's far away.
- `public/art/`, `public/fonts/`: images and fonts, served as-is.

To work on one section by itself: `npm run dev`, then open `/dev/?s=Hero` (or `?s=Hero,Marquee`, any folder name in `src/sections`). It renders only those sections.

## React Bits components

The components are copied into `src/components/reactbits/<Name>/` from the official registry (TypeScript + plain CSS variant), so they're ours to tune:

```sh
npm run reactbits -- SplitText Noise   # add or refresh components
npm run reactbits -- --list            # list what's vendored
```

Refreshing a component overwrites local edits. Every file we changed starts with a `// NJ Hackers:` comment saying what changed and why; re-apply those after a refresh. Most are small WebGL fixes so effects release their GPU context when they unmount.

## Artwork

- `public/art/nj-board-*.webp`: New Jersey cut from a public-domain board photo (Evan-Amos, Wikimedia Commons), graded to the logo palette. Regenerate with `python3 -I tools/photo_nj.py <photo.jpg> tools/nj.geojson public/art/nj-board-1800.webp 1800` (and `1100` for phones). Swap in any top-down board photo the same way.
- `public/art/nj-shape.svg`: the state outline as a vector. It trims the board photo so the edge stays sharp, and the hero's electric outline traces it.
- `public/art/seal-512.webp`: the round logo (steel disc, the board-cut state and the blue blackletter NJ) as one image, for the sticker and the badge.
- `public/art/menlo-park-lab-*.webp`: the interior of Edison's Menlo Park lab (Frank Leslie's Illustrated Newspaper, January 10, 1880; Library of Congress, LCCN 89714482, public domain).
- `tools/board.py`: the older all-vector board generator, kept for reference.
- `public/fonts/`: Pirata One (headlines: gothic but easy to read), UnifrakturMaguntia (only the NJ monogram), Archivo (everything else) and IBM Plex Mono (the terminal and the departure board). Latin subsets, SIL Open Font License.
