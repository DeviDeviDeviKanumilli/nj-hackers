# NJ Hackers

A small, responsive nonprofit website built with semantic HTML and CSS. No packages, build step, analytics, or third-party requests; one small optional script. The four fonts are self-hosted.

## Run locally

From this directory:

```sh
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173. To deploy elsewhere, serve the contents of `dist/` with any static host.

## Edit

- `dist/index.html`: copy and sections. The hero is the headline, the New Jersey logo art and the intro; the sections below alternate light and dark bands.
- `dist/styles.css`: theme tokens (top of file, colours sampled from the logo), the hero, the sections (heading left, content right on desktop), and the phone layout.
- `dist/line.js`: underlines the current section in the bar. The page works without it. On desktop with a mouse or trackpad it also pages the sections: one gesture moves one section with a 0.42s glide (`DURATION` in the paging block); touch screens use CSS scroll snapping instead.
- `dist/art/nj-board-*.webp`: New Jersey cut from a public-domain board photo (Evan-Amos, Wikimedia Commons), graded to the logo palette. Regenerate with `python3 -I tools/photo_nj.py <photo.jpg> tools/nj.geojson dist/art/nj-board-1800.webp 1800` (and `1100` for phones). Swap in any top-down board photo the same way.
- `dist/art/menlo-park-lab-*.webp`: the interior of Edison's Menlo Park lab (Frank Leslie's Illustrated Newspaper, January 10, 1880; Library of Congress, LCCN 89714482, public domain), behind the "Your turn." section.
- `dist/art/nj-shape.svg`: the state outline as a vector. It trims the (blurred) board photo so the edge stays sharp; same path as the `.silhouette` in `index.html`.
- `tools/board.py`: the older all-vector board generator, kept for reference.
- `dist/fonts/`: Pirata One (the headline: gothic but easy to read), UnifrakturMaguntia (only the logo: the header disc and the hero NJ), Archivo (everything else). Latin subsets, SIL Open Font License.

Nothing is announced yet, so the hero has no event details. When an event is announced, add its dates, place and sign-up link to the hero.

## Future artwork and animation

The board lives in `<figure class="spine" data-stage>`. Replace the board image inside it with video frames, a `<video>`, or a 3D canvas and keep the 954:1800 aspect ratio so the layout doesn't shift. Give images explicit width and height. Keep decorative work hidden from assistive technology with `aria-hidden="true"`, or give meaningful art a text alternative. All motion sits inside `@media (prefers-reduced-motion: no-preference)`; keep new animation there and prefer `transform` and `opacity`.
