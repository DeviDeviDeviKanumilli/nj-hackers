# NJ Hackers

The website for NJ Hackers, a New Jersey nonprofit and community for builders that hosts events and partners with other hackathons. React 19, Vite and TypeScript, with animated components from [React Bits](https://reactbits.dev). Each page is prerendered at build time, so its content, headings and links are in the HTML before JavaScript runs. The homepage keeps the original animated hero; the other pages use simple text layouts. No analytics and no third-party requests; the four fonts are self-hosted.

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
- `src/sections/Hero/`: the original homepage artwork, headline, and effects. The header and a small footer are shared across pages.
- `src/App.tsx`: selects the page by URL. Native links navigate between complete documents, including with JavaScript disabled.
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

## Community photos

Downloaded source images are kept outside the site in `../photos/discord/`. The website uses a selected set of community and event photos; personal snapshots and duplicates stay in the source folder.

To add a photo, put its source file in that folder and add its filename, descriptive alt text, and caption to `SELECTED` in `tools/prepare_photos.py`. Then run:

```sh
python3 tools/prepare_photos.py   # needs Pillow
npm run build
```

The script writes optimized WebP sizes to `public/photos/` and the gallery data to `src/photos.json`. Small screens download smaller images; photos below the fold load lazily. Selecting a photo opens a native dialog with Previous/Next controls and arrow-key navigation. Escape closes it and returns focus to the selected photo. With JavaScript disabled, photo links still open the larger images.

## Artwork

- `public/art/nj-board-*.webp`: New Jersey cut from a public-domain board photo (Evan-Amos, Wikimedia Commons), graded to the logo palette. Regenerate with `python3 -I tools/photo_nj.py <photo.jpg> tools/nj.geojson public/art/nj-board-1800.webp 1800` (and `1100` for phones). Swap in any top-down board photo the same way. The hero serves `nj-board-480.webp`, a small flattened copy: the photo is drawn blurred under a vector mask, so it looks the same and costs 7 KB instead of 27 to 57 KB. Re-make it from the 1800 version if the photo changes.
- `public/art/nj-shape.svg`: the state outline as a vector. It trims the board photo so the edge stays sharp, and the hero's electric outline traces it.
- `public/art/seal-512.webp`: the round logo (steel disc, the board-cut state and the blue blackletter NJ) as one image, for the sticker and the badge. The header uses `seal-80.webp` and `seal-120.webp` (it's drawn at 40px).
- `public/art/menlo-park-lab-*.webp`: the interior of Edison's Menlo Park lab (Frank Leslie's Illustrated Newspaper, January 10, 1880; Library of Congress, LCCN 89714482, public domain).
- `tools/board.py`: the older all-vector board generator, kept for reference.
- `public/fonts/`: Pirata One (headlines: gothic but easy to read), UnifrakturMaguntia (only the NJ monogram), Archivo (everything else) and IBM Plex Mono (the terminal and the departure board). Trimmed to basic Latin plus the punctuation the copy uses (the blackletter to just "N" and "J") by `tools/subset_fonts.py`, from the full fonts in `tools/fonts/`. If you add text with an accented letter or a new symbol, add it to `EXTRA` in that script and re-run it, or it will show in a fallback font. SIL Open Font License.

## Performance

The first screen needs only the HTML: it carries the page's CSS inline, the header and hero arrive in the first ~11 KB (compressed), and the app script starts after the page's `load` event, so it never competes with the HTML, fonts and hero image. Every effect still loads through `<Enhance>` after that, near the viewport. On a throttled phone (slow 4G, 4x CPU) that put first paint at about 0.3 s and the hero at about 0.5 s, down from 0.75 s and 1.1 s.

What makes that work, so it isn't undone by accident:

- **Preact instead of React at runtime.** `vite.config.ts` aliases `react` and `react-dom` to `preact/compat` (about 4 KB instead of about 60 KB, gzipped). The code and its types are still React's. Two things differ from React: `useSyncExternalStore` has no server snapshot (so `useMediaQuery` in `src/lib/media.ts` uses state and an effect), and `translate="no"` isn't prerendered (the header brand also has the `notranslate` class).
- **No `motion` library at runtime.** The three components that import `motion/react` (ScrollVelocity, CircularText, DecryptedText) get `src/lib/motion-lite.tsx` instead, through the same alias. It covers only what they use. If you add a component that needs more of motion, remove that alias and the library comes back.
- **`scripts/prerender.mjs`** writes an index document for every route plus `404.html`, inlines the stylesheet, and defers the app script.
- **Small images and fonts:** see Artwork above.
- **Data saver:** visitors with the browser's or phone's data saver on, or on a 2G connection, get every effect's static version (`saveData()` in `src/lib/media.ts`).

