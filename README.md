# NJ Hackers

The website for NJ Hackers, a New Jersey nonprofit and community for builders that hosts events and partners with other hackathons. React 19 source, Vite, TypeScript, and a small Preact runtime. The public pages use native HTML/CSS and interactive lightning and the dot ripple; the vendored React Bits components remain available for development. Each page is prerendered at build time, so its content, headings and links are in the HTML before JavaScript runs. The homepage keeps the original NJ artwork with lightning and the dot ripple; the other pages use simple text layouts. No analytics and no third-party requests; the four fonts are self-hosted.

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

- `src/pages/routes.ts`: page paths, titles, and search/social descriptions.
- `src/pages/ContentPage.tsx` and `pages.css`: the minimal About, Hackathons, Get involved, and FAQ pages.
- `src/pages/Photos.tsx` and `Photos.css`: the photo gallery and keyboard-accessible image viewer. The Photos page is linked from the shared navigation and About page.
- `src/content.ts`: shared copy, navigation, and event status. The Hackathons page explains what a hackathon is. No event is announced yet; add event details to the Get involved page when ready.
- `src/sections/Hero/`: the homepage artwork, headline, static dot pattern, and lightweight pointer-driven lightning. The header and a small footer are shared across pages.
- `src/App.tsx`: selects the page by URL. Native links navigate between complete documents, including with JavaScript disabled.
- `src/styles/base.css`: fonts, colour tokens (sampled from the logo), type scale and the shared black-on-white theme. Canvas and WebGL effects can't read CSS variables, so the same colours are in `src/lib/brand.ts` as hex.
- `src/components/ascii/`: the ASCII animations, plain text in IBM Plex Mono: New Jersey in the closing band of the inner pages (a tide washes up from Cape May; the pointer lights it pink), the waving CTF flag on Competitions, the spinning coin on the home page's closing card, and the big logo along the bottom of the footer (glint, spotlight, blinking cursor). The last two are sampled from the art in `public/` when they load (`image.ts`). They run only while on screen, at 24–30 fps, and keep a still for reduced motion and data saving.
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

## Community photos

Downloaded source images are kept outside the site in `../photos/discord/`. The website uses a selected set of community and event photos; personal snapshots and duplicates stay in the source folder.

To add a photo, put its source file in that folder and add its filename, descriptive alt text, and caption to `SELECTED` in `tools/prepare_photos.py`. Then run:

```sh
python3 tools/prepare_photos.py   # needs Pillow
npm run build
```

The script writes optimized WebP sizes to `public/photos/` and the gallery data to `src/photos.json`. Small screens download smaller images; photos below the fold load lazily. Selecting a photo opens a native dialog with Previous/Next controls and arrow-key navigation. Escape closes it and returns focus to the selected photo. With JavaScript disabled, photo links still open the larger images.

## Artwork

- `public/art/nj-board-*.webp`: legacy circuit-board artwork retained for reuse. The optimized homepage uses the inline New Jersey SVG instead and does not request these photos.
- `public/art/nj-shape.svg`: the state outline as a vector. It trims the board photo so the edge stays sharp, and the hero's electric outline traces it.
- `public/art/seal-512.webp`: the round logo (steel disc, the board-cut state and the blue blackletter NJ) as one image, for the sticker and the badge. The header uses `seal-80.webp` and `seal-120.webp` (it's drawn at 40px).
- `public/art/menlo-park-lab-*.webp`: the interior of Edison's Menlo Park lab (Frank Leslie's Illustrated Newspaper, January 10, 1880; Library of Congress, LCCN 89714482, public domain).
- `tools/board.py`: the older all-vector board generator, kept for reference.
- `public/fonts/`: Pirata One (headlines: gothic but easy to read), UnifrakturMaguntia (only the NJ monogram), Archivo (everything else) and IBM Plex Mono (the terminal and the departure board). Trimmed to basic Latin plus the punctuation the copy uses (the blackletter to just "N" and "J") by `tools/subset_fonts.py`, from the full fonts in `tools/fonts/`. If you add text with an accented letter or a new symbol, add it to `EXTRA` in that script and re-run it, or it will show in a fallback font. SIL Open Font License.

## Performance

Pages arrive as complete HTML with inline styles, self-hosted fonts, and working native links. The navigation, headline, and button use HTML/CSS; they no longer download GSAP, Shuffle, Magnet, ElectricBorder, or Noise. The photo gallery keeps responsive WebP images and lazy loading.

The homepage retains the ElectricLogo lightning, expanding tap pulses, and ripple through the DotGrid background in black and gray. Pointer input spans the full hero, including on smaller screens. The lightning is capped at 30 rendered frames per second and 1.5 million canvas pixels; it sleeps 2.2 seconds after activity and pauses offscreen or when the tab is hidden. The separate ClickSpark cursor burst is disabled. The background dots already stop rendering when their motion settles; their pixel ratio is capped at 1.25. Reduced-motion and data-saving visitors keep the static SVG.

The built JavaScript is about 136 KB (47 KB gzipped), compared with 322 KB (119 KB gzipped) before this optimization pass: about 61% less compressed JavaScript while preserving the original tap interaction. This is a bundle-size comparison; network and device load times vary.

Unused React Bits components remain available for development but are excluded from the production build. `scripts/prerender.mjs` generates each route and `404.html`; Vercel caches hashed assets and fonts for repeat visits.
