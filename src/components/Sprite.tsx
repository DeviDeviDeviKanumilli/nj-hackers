import type { ReactElement } from "react";

// Pixel art for the page, drawn the same way as the sprites in Gull Run: one character per pixel,
// "." is see-through. Each sprite renders as a crisp SVG, so it stays sharp at any size.

export const PALETTE: Record<string, string> = {
  k: "#0b1026", // ink
  w: "#fff1e8", // cream
  s: "#c2c3c7", // silver
  v: "#83769c", // lavender
  y: "#ffec27", // yellow
  o: "#ffa300", // orange
  r: "#ff004d", // red
  p: "#ff77a8", // pink
  b: "#29adff", // blue
  n: "#ab5236", // brown
  g: "#00e436", // green
  d: "#008751", // dark green
};

export const SPRITES = {
  hourglass: ["nnnnnnnn", ".s....s.", ".syyyys.", "..syys..", "...ss...", "..s.ys..", ".s..y.s.", ".syyyys.", "nnnnnnnn"],
  team: [".w...p...y...b.", "www.ppp.yyy.bbb", ".w...p...y...b.", "w.w.p.p.y.y.b.b"],
  controller: [".ssssssssssss.", "sssksssssssbss", "sskkksssssrsss", "ssskssssssssss", "ssss......ssss", ".ss........ss."],
  envelope: ["wwwwwwwwwwww", "wswwwwwwwwsw", "wwswwwwwwsww", "wwwswwwwswww", "wwwwsrrswwww", "wwwwwrrwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww"],
  trophy: [".oyyyyyyo.", "yyyyyyyyyy", "y.yyyyyy.y", "y.yyyyyy.y", ".yyyyyyyy.", "..yyyyyy..", "...oyyo...", "....yy....", "...yyyy...", "..oooooo.."],
  bulb: ["..yyy..", ".yywyy.", "yywyyyy", "yyyyyyy", "yyyyyyy", ".yyyyy.", "..yyy..", "..sss..", "..sss..", "...s..."],
  sprout: ["gg.....gg", "ggg...ggg", ".ggg.ggg.", "..ggdgg..", "....d....", "....d....", "..nnnnn..", "..nnnnn..", "...nnn..."],
  heart: [".rr...rr.", "rrrr.rrrr", "rwrrrrrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."],
  lock: ["..ssss..", ".s....s.", ".s....s.", "vvvvvvvv", "vvvvvvvv", "vvvkkvvv", "vvvkkvvv", "vvvvvvvv"],
  flag: ["swkwkwk.", "skwkwkw.", "swkwkwk.", "skwkwkw.", "s.......", "s.......", "s.......", "s......."],
  cursor: ["y...", "yy..", "yyy.", "yyyy", "yyy.", "yy..", "y..."],
} satisfies Record<string, string[]>;

export type SpriteName = keyof typeof SPRITES;

type SpriteProps = {
  rows: string[];
  palette?: Record<string, string>;
  /** Screen pixels per sprite pixel. */
  scale?: number;
  className?: string;
};

export function Sprite({ rows, palette = PALETTE, scale = 4, className }: SpriteProps) {
  const width = rows[0].length;
  const rects: ReactElement[] = [];
  rows.forEach((row, y) => {
    // One rect per run of same-colored pixels keeps the SVG small.
    for (let x = 0; x < row.length; ) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== ".") rects.push(<rect key={`${x},${y}`} x={x} y={y} width={end - x} height={1} fill={palette[ch]} />);
      x = end;
    }
  });
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${rows.length}`}
      width={width * scale}
      height={rows.length * scale}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rects}
    </svg>
  );
}

export function Icon({ name, scale, className }: { name: SpriteName; scale?: number; className?: string }) {
  return <Sprite rows={SPRITES[name]} scale={scale} className={className} />;
}
