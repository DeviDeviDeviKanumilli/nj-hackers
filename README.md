# NJ Hackers

A small, responsive nonprofit website built with semantic HTML and CSS. No packages, build step, JavaScript, external fonts, analytics, or image downloads are needed.

## Run locally

From this directory:

```sh
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173. To deploy elsewhere, serve the contents of `dist/` with any static host.

## Edit

- `dist/index.html`: copy, navigation, and sections.
- `dist/styles.css`: design tokens, layout, and responsive styles.
- `dist/favicon.svg`: small browser icon.

Events, registration, volunteering, and partnership details intentionally say “coming soon” until real information is available. No signup form or unverified contact address is included.

## Future artwork and animation

Add assets under `dist/assets/` and give images explicit width and height to prevent layout shifts. Use the `.asterisk` element as an initial artwork anchor. Keep decorative work hidden from assistive technology with `aria-hidden="true"`. The stylesheet already honors `prefers-reduced-motion`; extend that rule when adding animation. Prefer animating `transform` and `opacity` so page layout stays stable.
