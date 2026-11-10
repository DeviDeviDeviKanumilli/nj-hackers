// Shared kit for the NJ Hackers toon art (tools/planet): renderer, camera, light, the inked
// toon materials, and every prop. planet.js builds the tiny planet and the hexagon isles;
// island.js the floating New Jersey; tools/mascot/sticker.js re-shades the props as icons.
import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

export const params = new URLSearchParams(location.search);
export const VIEW = Number(params.get("view") ?? 0); // degrees the planet is turned
export const SIZE = Number(params.get("size") ?? 1100);
export const VIGNETTE = params.get("prop"); // render one prop on a floating island instead of the planet

// ---------- seeded random
let seed = 7;
export const setSeed = (s) => { seed = s; };
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const range = (a, b) => a + (b - a) * rnd();

// ---------- palette
export const C = {
  ink: 0x2b3235, grass: [0x86b86a, 0x7aae61, 0x91c274, 0x74a75d], dirt: 0xc39a6b, sand: 0xecdcae, sea: 0x7cc6d2, seaDeep: 0x67b5c4,
  tree: [0x5c9e57, 0x4f9150, 0x69a95c, 0x47864a], pine: [0x3f7553, 0x4a8059], trunk: 0x8a6045, rock: [0xb4aea4, 0xa39d93],
  wall: [0xf6f3ec, 0xeeebe2, 0xe4e1d7], roof: [0xd8714c, 0xc9613f, 0xe08a5e], blue: 0x3a5bff, pink: 0xf2388f, yellow: 0xffd45a,
  window: 0x4b5f85, glass: 0x9fd3ff, metal: 0xc9ccd1, people: [0x3a5bff, 0xf2388f, 0xffd45a, 0xf6f3ec, 0x7aae61, 0xe08a5e],
  skin: [0xf1c7a5, 0xc68e66, 0x8d5a3b, 0xe0a982],
};

// ---------- renderer, camera, light
export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE);
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
// ?fov widens the view (with a bigger ?size to keep detail) so nothing at the edges is cut off.
export const camera = new THREE.PerspectiveCamera(Number(params.get("fov") ?? 27), 1, 1, 400);
camera.position.set(0, 17, 64);
camera.lookAt(0, 2.4, 0);

export const gradient = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
gradient.needsUpdate = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa7b0, 1.25));
export const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(-34, 46, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 10, far: 140 });
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.04;
scene.add(sun);

export const mats = new Map();
export const toon = (color) => {
  if (!mats.has(color)) mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: gradient }));
  return mats.get(color);
};
export const lineMat = new LineMaterial({ color: C.ink, linewidth: 2.1, resolution: new THREE.Vector2(SIZE, SIZE) });
export const hullMat = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide });

// A mesh with the drawn outline. Boxy shapes get their creases inked; round ones get a hull.
export function mesh(geo, color, { outline = "edges", hull = 1.07, threshold = 32 } = {}) {
  const m = new THREE.Mesh(geo, toon(color));
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline === "edges") {
    const lines = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, threshold)), lineMat);
    m.add(lines);
  } else if (outline === "hull") {
    const h = new THREE.Mesh(geo, hullMat);
    h.scale.setScalar(hull);
    m.add(h);
  }
  return m;
}
export const at = (obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; };
export const box = (w, h, d, color, o) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return mesh(g, color, o); };

export function prism(w, h, d, color) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return mesh(g, color);
}
export function windows(group, w, h, d, rows, cols, y0, faces = ["front", "side"]) {
  const gw = 0.17, gh = 0.22;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const y = y0 + r * 0.42;
    if (y + gh > h - 0.1) continue;
    if (faces.includes("front")) { const x = (c - (cols - 1) / 2) * (w / (cols + 0.4)); group.add(at(box(gw, gh, 0.05, C.window, { outline: "none" }), x, y, d / 2 + 0.01)); }
    if (faces.includes("side")) { const z = (c - (cols - 1) / 2) * (d / (cols + 0.4)); group.add(at(box(0.05, gh, gw, C.window, { outline: "none" }), w / 2 + 0.01, y, z)); }
  }
}

// ---------- props
export function house() {
  const g = new THREE.Group();
  const w = range(0.9, 1.25), d = range(1.0, 1.4), h = range(0.7, 1.0);
  g.add(box(w, h, d, pick(C.wall)));
  g.add(at(prism(w + 0.22, range(0.5, 0.7), d + 0.2, rnd() < 0.15 ? pick([C.blue, C.pink]) : pick(C.roof)), 0, h, 0));
  windows(g, w, h, d, 1, 2, 0.3);
  g.add(at(box(0.22, 0.38, 0.05, 0x8a6045, { outline: "none" }), w * 0.25, 0, d / 2 + 0.01));
  if (rnd() < 0.5) g.add(at(box(0.16, 0.4, 0.16, pick(C.roof)), -w * 0.25, h + 0.25, -d * 0.2));
  return g;
}
export function apartment() {
  const g = new THREE.Group();
  const w = range(1.2, 1.5), d = range(1.1, 1.4), h = range(2.4, 3.4);
  g.add(box(w, h, d, pick(C.wall)));
  windows(g, w, h, d, 7, 3, 0.35);
  g.add(at(box(w + 0.1, 0.12, d + 0.1, 0xd4d1c8), 0, h, 0));
  g.add(at(box(0.4, 0.3, 0.35, C.metal), w * 0.2, h + 0.12, 0));
  return g;
}
export function pineTree() {
  const g = new THREE.Group();
  const s = range(0.75, 1.25), col = pick(C.pine);
  g.add(box(0.14 * s, 0.35 * s, 0.14 * s, C.trunk, { outline: "none" }));
  [0, 1, 2].forEach((i) => {
    const cone = new THREE.ConeGeometry((0.62 - i * 0.15) * s, 0.75 * s, 7);
    cone.translate(0, 0.375 * s, 0);
    g.add(at(mesh(cone, col, { threshold: 50 }), 0, (0.3 + i * 0.38) * s, 0));
  });
  return g;
}
export function roundTree() {
  const g = new THREE.Group();
  const s = range(0.75, 1.3), col = pick(C.tree);
  const trunk = new THREE.CylinderGeometry(0.07 * s, 0.11 * s, 0.7 * s, 6);
  trunk.translate(0, 0.35 * s, 0);
  g.add(mesh(trunk, C.trunk, { outline: "none" }));
  const n = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const r = range(0.38, 0.55) * s;
    const ball = new THREE.IcosahedronGeometry(r, 1);
    g.add(at(mesh(ball, i ? pick(C.tree) : col, { outline: "hull", hull: 1.09 }), range(-0.25, 0.25) * s, (0.8 + i * 0.22) * s, range(-0.25, 0.25) * s));
  }
  return g;
}
export function bush() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) g.add(at(mesh(new THREE.IcosahedronGeometry(range(0.16, 0.26), 0), pick(C.tree), { outline: "hull", hull: 1.12 }), range(-0.25, 0.25), 0.12, range(-0.25, 0.25)));
  const petal = pick([C.pink, C.yellow, 0xffffff]);
  for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.SphereGeometry(0.06, 6, 4), petal, { outline: "none" }), range(-0.3, 0.3), range(0.22, 0.36), range(-0.3, 0.3)));
  return g;
}
export function rock() {
  const g = new THREE.Group();
  const r = mesh(new THREE.DodecahedronGeometry(range(0.22, 0.45), 0), pick(C.rock), { threshold: 20 });
  r.position.y = 0.1; r.rotation.set(rnd() * 3, rnd() * 3, 0);
  g.add(r);
  return g;
}
export function person() {
  const g = new THREE.Group();
  const body = new THREE.CapsuleGeometry(0.11, 0.2, 3, 8); body.translate(0, 0.22, 0);
  g.add(mesh(body, pick(C.people), { outline: "hull", hull: 1.18 }));
  g.add(at(mesh(new THREE.SphereGeometry(0.1, 10, 8), pick(C.skin), { outline: "hull", hull: 1.2 }), 0, 0.5, 0));
  return g;
}
export function bolt(color, s = 1) {
  const pts = [[0.35, 1], [-0.25, 0.05], [0.08, 0.05], [-0.25, -1], [0.4, 0.15], [0.05, 0.15]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.14 * s, bevelEnabled: false });
  g.translate(0, s, -0.07 * s);
  return mesh(g, color);
}
// The hackathon venue: a hall with a big blue screen, a banner, and a bolt on the roof.
export function venue() {
  const g = new THREE.Group();
  g.add(box(3.6, 1.6, 2.2, C.wall[0]));
  g.add(at(box(3.8, 0.14, 2.4, 0xd4d1c8), 0, 1.6, 0));
  windows(g, 3.6, 1.6, 2.2, 3, 6, 0.3, ["side"]);
  g.add(at(box(2.3, 1.0, 0.08, C.ink), 0, 0.35, 1.12));
  g.add(at(box(2.1, 0.82, 0.06, C.blue, { outline: "none" }), 0, 0.44, 1.17));
  [[-0.6, 0.95, C.pink, 0.7], [0.2, 0.7, C.yellow, 0.9], [0.1, 0.95, 0xffffff, 0.5], [-0.4, 0.55, 0xffffff, 1.1]].forEach(([x, y, col, w]) => g.add(at(box(w, 0.08, 0.02, col, { outline: "none" }), x, y, 1.21)));
  g.add(at(box(0.9, 0.45, 0.06, C.pink), 1.25, 1.0, 1.12));
  g.add(at(box(0.08, 1.1, 0.08, C.metal), -1.3, 1.74, -0.4));
  g.add(at(bolt(C.yellow, 0.55), -1.3, 2.7, -0.4));
  g.add(at(box(0.7, 0.35, 0.55, C.metal), 0.9, 1.74, -0.3));
  return g;
}
export function tent(color) {
  const g = new THREE.Group();
  const cone = new THREE.ConeGeometry(0.75, 1.0, 4); cone.translate(0, 0.5, 0); cone.rotateY(Math.PI / 4);
  g.add(mesh(cone, color));
  const top = new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5); top.translate(0, 1.15, 0);
  g.add(mesh(top, C.ink, { outline: "none" }));
  return g;
}
export function waterTower() {
  const g = new THREE.Group();
  [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([x, z]) => g.add(at(box(0.09, 1.6, 0.09, C.metal, { outline: "none" }), x, 0, z)));
  const tank = new THREE.CylinderGeometry(0.62, 0.62, 0.85, 14); tank.translate(0, 2.0, 0);
  g.add(mesh(tank, 0xbfe2ee, { threshold: 60 }));
  const cap = new THREE.ConeGeometry(0.7, 0.45, 14); cap.translate(0, 2.65, 0);
  g.add(mesh(cap, C.blue, { threshold: 60 }));
  g.add(at(box(0.6, 0.18, 0.04, C.pink, { outline: "none" }), 0, 1.92, 0.6));
  return g;
}
// Barnegat-style lighthouse: red over white, black lantern.
export function lighthouse() {
  const g = new THREE.Group();
  const seg = 6, h = 0.55;
  for (let i = 0; i < seg; i++) {
    const r0 = 0.5 - i * 0.045, r1 = 0.5 - (i + 1) * 0.045;
    const c = new THREE.CylinderGeometry(r1, r0, h, 12); c.translate(0, i * h + h / 2, 0);
    g.add(mesh(c, i >= 3 ? 0xd8483f : 0xf6f3ec, { threshold: 60 }));
  }
  const deck = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 12); deck.translate(0, seg * h + 0.05, 0);
  g.add(mesh(deck, C.ink, { outline: "none" }));
  const lamp = new THREE.CylinderGeometry(0.2, 0.2, 0.32, 10); lamp.translate(0, seg * h + 0.26, 0);
  g.add(mesh(lamp, C.yellow, { threshold: 60 }));
  const roof = new THREE.ConeGeometry(0.28, 0.32, 10); roof.translate(0, seg * h + 0.58, 0);
  g.add(mesh(roof, C.ink, { outline: "none" }));
  return g;
}
// A boardwalk Ferris wheel.
export function ferris() {
  const g = new THREE.Group();
  const R = 1.5, cy = 1.85;
  const ring = new THREE.TorusGeometry(R, 0.07, 6, 28); ring.translate(0, cy, 0);
  g.add(mesh(ring, C.pink, { outline: "none" }));
  const ring2 = ring.clone(); ring2.translate(0, 0, -0.3); g.add(mesh(ring2, C.pink, { outline: "none" }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.BoxGeometry(0.04, R, 0.04); spoke.translate(0, R / 2, 0); spoke.rotateZ(a); spoke.translate(0, cy, -0.15);
    g.add(mesh(spoke, 0xf6f3ec, { outline: "none" }));
    const cab = box(0.3, 0.26, 0.34, pick([C.blue, C.yellow, C.pink, 0xf6f3ec]));
    cab.position.set(Math.cos(a) * R, cy + Math.sin(a) * R - 0.3, -0.15);
    g.add(cab);
  }
  [[-0.8, 1], [0.8, -1]].forEach(([x, k]) => {
    const leg = new THREE.BoxGeometry(0.1, 2.0, 0.1); leg.translate(0, 1.0, 0); leg.rotateZ(k * 0.4); leg.translate(x * 0.55, 0, -0.15);
    g.add(mesh(leg, 0xf6f3ec));
  });
  return g;
}
export function boat() {
  const g = new THREE.Group();
  const hull = new THREE.BoxGeometry(0.9, 0.22, 0.38); hull.translate(0, 0.11, 0);
  g.add(mesh(hull, pick([0xf6f3ec, C.blue, 0xd8483f])));
  const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.55, 0), new THREE.Vector2(0, 0.85)]);
  const sail = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); sail.translate(-0.15, 0.24, 0);
  g.add(mesh(sail, 0xffffff));
  return g;
}
export function diner() {
  const g = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.55, 0.55, 2.2, 16, 1, false, 0, Math.PI); body.rotateZ(Math.PI / 2); body.rotateX(-Math.PI / 2); body.translate(0, 0.25, 0);
  g.add(box(2.2, 0.3, 1.1, C.metal));
  g.add(at(box(2.2, 0.55, 1.1, C.metal), 0, 0.3, 0));
  g.add(at(box(2.22, 0.12, 1.12, 0xd8483f, { outline: "none" }), 0, 0.55, 0));
  for (let i = 0; i < 5; i++) g.add(at(box(0.28, 0.24, 0.04, C.glass, { outline: "none" }), -0.8 + i * 0.4, 0.62, 0.56));
  g.add(at(box(2.3, 0.1, 1.2, 0xd4d1c8), 0, 0.85, 0));
  g.add(at(box(0.9, 0.35, 0.06, C.yellow), 0, 0.95, 0.3));
  return g;
}
// Big block letters "NJ" for the top of the world.
export function letters() {
  const g = new THREE.Group();
  const t = 0.62, H = 3.0, D = 0.9, col = 0xf8f6f0;
  const part = (w, h, x, y) => g.add(at(box(w, h, D, col), x, y, 0));
  // N
  part(t, H, -2.35, 0); part(t, H, -0.85, 0);
  const diag = new THREE.BoxGeometry(t, H * 1.06, D); diag.rotateZ(0.42); diag.translate(-1.6, H / 2, 0);
  g.add(mesh(diag, col));
  // J
  part(t, H, 1.65, 0); part(1.5, t, 1.15, 0); part(t, 1.0, 0.65, 0); part(1.5, t, 1.4, H - t);
  return g;
}
export function cloud() {
  const g = new THREE.Group();
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const r = range(0.45, 0.8);
    const m = mesh(new THREE.IcosahedronGeometry(r, 1), 0xffffff, { outline: "hull", hull: 1.06 });
    m.castShadow = false;
    m.position.set((i - n / 2) * 0.6, range(-0.1, 0.25), range(-0.2, 0.2));
    g.add(m);
  }
  return g;
}
export function islet() {
  const g = new THREE.Group();
  const base = new THREE.ConeGeometry(0.7, 1.0, 6); base.rotateX(Math.PI); base.translate(0, -0.5, 0);
  g.add(mesh(base, pick(C.rock), { threshold: 20 }));
  const top = new THREE.CylinderGeometry(0.72, 0.72, 0.18, 6); top.translate(0, 0.09, 0);
  g.add(mesh(top, pick(C.grass), { threshold: 20 }));
  const tr = roundTree(); tr.scale.setScalar(0.6); tr.position.y = 0.15; g.add(tr);
  return g;
}

// ---------- vignettes: one prop on a floating island
export function laptop() {
  const g = new THREE.Group();
  g.add(box(1.5, 0.08, 1.0, C.metal));
  g.add(at(box(1.2, 0.02, 0.5, 0x9a9ea6, { outline: "none" }), 0, 0.08, 0.1));
  const lid = new THREE.Group();
  lid.add(at(box(1.5, 1.0, 0.07, C.metal), 0, 0, 0));
  lid.add(at(box(1.32, 0.84, 0.02, C.ink, { outline: "none" }), 0, 0.08, 0.045));
  [[-0.32, 0.72, C.pink, 0.4], [0.18, 0.72, 0xffffff, 0.5], [-0.2, 0.55, C.yellow, 0.6], [-0.4, 0.38, 0xffffff, 0.3], [0.1, 0.38, C.glass, 0.5], [-0.3, 0.21, C.pink, 0.5]].forEach(([x, y, col, w]) => lid.add(at(box(w, 0.07, 0.02, col, { outline: "none" }), x, y, 0.06)));
  lid.position.set(0, 0.08, -0.48); lid.rotation.x = -0.28;
  g.add(lid);
  const b = bolt(C.yellow, 0.42); b.position.set(0.95, 0.9, -0.3); b.rotation.z = -0.25; g.add(b);
  return g;
}
export function rover() {
  const g = new THREE.Group();
  const wheel = () => { const w = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12); w.rotateZ(Math.PI / 2); return mesh(w, C.ink, { threshold: 60 }); };
  [[-0.62, 0.28, 0.42], [0.62, 0.28, 0.42], [-0.62, 0.28, -0.42], [0.62, 0.28, -0.42]].forEach(([x, y, z]) => { const w = wheel(); w.position.set(x, y, z); g.add(w); });
  g.add(at(box(1.1, 0.42, 1.1, C.yellow), 0, 0.3, 0));
  g.add(at(box(0.8, 0.32, 0.6, 0xf6f3ec), 0, 0.72, -0.1));
  g.add(at(mesh(new THREE.SphereGeometry(0.13, 10, 8), C.glass, { outline: "hull", hull: 1.15 }), -0.2, 0.9, 0.22));
  g.add(at(mesh(new THREE.SphereGeometry(0.13, 10, 8), C.glass, { outline: "hull", hull: 1.15 }), 0.2, 0.9, 0.22));
  g.add(at(box(0.05, 0.7, 0.05, C.ink, { outline: "none" }), 0.3, 1.04, -0.3));
  g.add(at(mesh(new THREE.SphereGeometry(0.09, 8, 6), C.pink, { outline: "hull", hull: 1.2 }), 0.3, 1.78, -0.3));
  g.add(at(box(0.6, 0.06, 0.4, C.blue, { outline: "none" }), 0, 0.52, 0.56));
  return g;
}
export function arcade() {
  const g = new THREE.Group();
  g.add(box(1.0, 2.0, 0.85, C.blue));
  g.add(at(box(1.04, 0.32, 0.9, C.pink), 0, 2.0, 0));
  g.add(at(box(0.78, 0.62, 0.04, C.ink, { outline: "none" }), 0, 1.25, 0.43));
  g.add(at(box(0.64, 0.48, 0.02, 0x9fd3ff, { outline: "none" }), 0, 1.32, 0.455));
  g.add(at(box(0.18, 0.18, 0.02, C.pink, { outline: "none" }), -0.12, 1.45, 0.47));
  g.add(at(box(0.14, 0.14, 0.02, C.yellow, { outline: "none" }), 0.16, 1.38, 0.47));
  const deck = box(1.0, 0.14, 0.5, 0xf6f3ec); deck.position.set(0, 0.92, 0.6); deck.rotation.x = 0.25; g.add(deck);
  g.add(at(box(0.04, 0.22, 0.04, C.ink, { outline: "none" }), -0.22, 1.0, 0.64));
  g.add(at(mesh(new THREE.SphereGeometry(0.08, 8, 6), C.pink, { outline: "hull", hull: 1.2 }), -0.22, 1.24, 0.64));
  [[0.12, C.yellow], [0.3, C.pink]].forEach(([x, col]) => g.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), col, { outline: "hull", hull: 1.25 }), x, 1.04, 0.62)));
  return g;
}
export function picnic() {
  const g = new THREE.Group();
  const wood = 0xc58b5a;
  g.add(at(box(1.8, 0.08, 0.8, wood), 0, 0.62, 0));
  [[-0.7, 0], [0.7, 0]].forEach(([x]) => g.add(at(box(0.08, 0.62, 0.7, wood), x, 0, 0)));
  [[0.62], [-0.62]].forEach(([z]) => g.add(at(box(1.8, 0.07, 0.26, wood), 0, 0.34, z)));
  const s = new THREE.Shape([new THREE.Vector2(-0.32, 0), new THREE.Vector2(0.32, 0), new THREE.Vector2(0, 0.7)]);
  const slice = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }); slice.rotateX(-Math.PI / 2);
  const pz = mesh(slice, C.yellow); pz.position.set(-0.3, 0.7, 0.2); pz.rotation.y = 0.6; g.add(pz);
  g.add(at(box(0.66, 0.06, 0.1, 0xd8a25a), -0.3, 0.69, 0.22, 0.6));
  [[-0.32, 0.5], [-0.22, 0.3], [-0.4, 0.33]].forEach(([x, z]) => g.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10), 0xd8483f, { outline: "none" }), x, 0.79, z - 0.25)));
  const box2 = box(0.8, 0.12, 0.7, 0xf6f3ec); box2.position.set(0.45, 0.7, -0.05); box2.rotation.y = -0.2; g.add(box2);
  const can = new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12); can.translate(0, 0.15, 0);
  g.add(at(mesh(can, C.pink, { threshold: 60 }), 0.55, 0.82, 0.25));
  g.add(at(mesh(can.clone(), C.blue, { threshold: 60 }), 0.82, 0.66, 0.2));
  return g;
}
export function mentors() {
  const g = new THREE.Group();
  g.add(at(box(1.5, 1.0, 0.07, 0xffffff), 0, 0.75, -0.5));
  [[-0.6], [0.6]].forEach(([x]) => g.add(at(box(0.06, 0.8, 0.06, C.metal, { outline: "none" }), x, 0, -0.5)));
  [[-0.4, 1.45, C.pink, 0.5], [0.15, 1.45, C.blue, 0.4], [-0.3, 1.25, C.ink, 0.7], [0.2, 1.05, C.pink, 0.4]].forEach(([x, y, col, w]) => g.add(at(box(w, 0.05, 0.02, col, { outline: "none" }), x, y - 0.4, -0.45)));
  const big = (shirt, x, z, ry) => { const p = new THREE.Group();
    const body = new THREE.CapsuleGeometry(0.2, 0.42, 4, 10); body.translate(0, 0.42, 0); p.add(mesh(body, shirt, { outline: "hull", hull: 1.1 }));
    p.add(at(mesh(new THREE.SphereGeometry(0.19, 12, 10), pick(C.skin), { outline: "hull", hull: 1.1 }), 0, 0.98, 0));
    p.add(at(mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, 1.3), pick([C.ink, 0x5b3a26]), { outline: "none" }), 0, 1.02, -0.02));
    p.position.set(x, 0, z); p.rotation.y = ry; return p; };
  g.add(big(C.blue, -0.45, 0.25, 0.4));
  g.add(big(C.pink, 0.4, 0.35, -0.5));
  const mini = person(); mini.scale.setScalar(1.6); mini.position.set(0.05, 0, 0.75); g.add(mini);
  return g;
}
export function trophy() {
  const g = new THREE.Group();
  g.add(box(0.8, 0.3, 0.8, C.ink));
  g.add(at(box(0.6, 0.12, 0.6, C.metal), 0, 0.3, 0));
  const stem = new THREE.CylinderGeometry(0.08, 0.14, 0.4, 10); stem.translate(0, 0.62, 0); g.add(mesh(stem, C.yellow, { threshold: 60 }));
  const cup = new THREE.LatheGeometry([0.05, 0.25, 0.42, 0.52, 0.55].map((r, i) => new THREE.Vector2(r, i * 0.2)), 16); cup.translate(0, 0.82, 0);
  const cm = mesh(cup, C.yellow, { outline: "hull", hull: 1.05 }); cm.material = toon(C.yellow); g.add(cm);
  [[-1], [1]].forEach(([k]) => { const t = new THREE.TorusGeometry(0.2, 0.05, 6, 12, Math.PI); t.rotateZ(-k * Math.PI / 2); t.translate(k * 0.55, 1.35, 0); g.add(mesh(t, C.yellow, { outline: "none" })); });
  g.add(at(bolt(C.blue, 0.22), 0, 0.42, 0.42));
  for (let i = 0; i < 12; i++) { const c = box(0.08, 0.02, 0.05, pick([C.pink, C.blue, C.yellow]), { outline: "none" }); c.position.set(range(-1.2, 1.2), range(0.6, 2.2), range(-0.6, 0.6)); c.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); g.add(c); }
  return g;
}
export const VIGNETTES = { laptop, rover, arcade, waterTower, venue, picnic, mentors, trophy };

// ?mask=1 renders lighting only: every surface white, outlines white, so the picture is just the
// toon light bands and cast shadows. tools/planet/build_art.py uses it to place comic shading.
export function finish() {
  if (params.get("mask")) {
    const white = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradient });
    const flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
    scene.traverse((o) => {
      if (o.isLineSegments2 || o.material?.isLineMaterial) o.material = new LineMaterial({ color: 0xffffff, linewidth: o.material?.linewidth ?? lineMat.linewidth, resolution: new THREE.Vector2(SIZE, SIZE) });
      else if (o.isMesh) o.material = o.material?.side === THREE.BackSide || o.material?.isMeshBasicMaterial ? flat : white;
    });
  }
  renderer.render(scene, camera);
  window.__done = true;
}
