// Renders the floating New Jersey: the whole state as a toy island, its layers of earth showing
// underneath, with the Shore, the Pine Barrens, the Turnpike and High Point on it.
//   island.html?view=plug   Get involved: people from all over the state heading to one event
//   island.html?view=ask    an alternative view with a big question mark and an information booth
// Run tools/planet/render.cjs <raw> plug "" island (add &mask=1 for the lighting-only pass).
import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { NJ_PATH } from "../../src/sections/Hero/nj-path.ts";
import {
  C, params, renderer, scene, camera, sun, gradient, toon, lineMat, hullMat, mesh, at, box, setSeed, rnd, pick, range,
  apartment, house, pineTree, roundTree, bush, rock, person, venue, tent, waterTower, lighthouse, ferris, diner, cloud,
  finish,
} from "./kit.js";

const VIEW = params.get("view") ?? "plug";
setSeed(11);
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.shadow.mapSize.set(4096, 4096);

// ---------- the outline, in the path's own units (536 x 1012, y pointing south)
const POINTS = NJ_PATH.replace(/[MZ]/g, " ").trim().split(/\s+/).map(Number)
  .reduce((out, n, i, all) => (i % 2 ? out : [...out, [n, all[i + 1]]]), []);
const W = 536, H = 1012, K = 20 / H; // the state is 20 units from High Point to Cape May
const toWorld = (px, py) => [(px - 268) * K, (py - 506) * K];
const inside = (px, py, poly = POINTS) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
// Distance (in path units) from a point to the outline, so props keep off the edge.
const edgeDist = (px, py) => {
  let best = Infinity;
  for (let i = 0; i < POINTS.length; i++) {
    const [ax, ay] = POINTS[i], [bx, by] = POINTS[(i + 1) % POINTS.length];
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
};
const inked = (geo, threshold) => new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, threshold)), lineMat);

// A slab of earth: the outline extruded down from `top` by `depth`. The geometry is built in
// path units and then laid flat, so its top face maps onto the painted ground one to one.
function slab(poly, top, depth, color, { cap = null, threshold = 40 } = {}) {
  const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: depth / K, bevelEnabled: false, curveSegments: 1 });
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W, 1 - pos.getY(i) / H);
  geo.translate(-268, -506, 0);
  geo.scale(K, K, K);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, top, 0);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, cap ? [cap, toon(color)] : toon(color));
  m.castShadow = m.receiveShadow = true;
  m.add(inked(geo, threshold));
  return m;
}
// Like slab(), but for outlines already in world units (x, z).
function worldSlab(poly, top, depth, color, cap = null) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, top, 0);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, cap ? [cap, toon(color)] : toon(color));
  m.castShadow = m.receiveShadow = true;
  m.add(inked(geo, 40));
  return m;
}
const thin = (poly, step) => poly.filter((_, i) => i % step === 0);
const shrink = (poly, s, [cx, cy], [ox, oy] = [0, 0]) => poly.map(([x, y]) => [cx + (x - cx) * s + ox, cy + (y - cy) * s + oy]);

// Earth tones for the strata under the island, lightest at the top.
const STRATA = [0xa8754f, 0xd2b68c, 0xb99268, 0xe0cba6, 0xa98260, 0xcdb48e];

// ---------- the painted ground: fields, the Pine Barrens, the beach, lakes and roads
function groundTexture({ roadsTo = null } = {}) {
  const S = 2;
  const cv = document.createElement("canvas");
  cv.width = W * S; cv.height = H * S;
  const g = cv.getContext("2d");
  g.scale(S, S);
  const hex = (n) => `#${n.toString(16).padStart(6, "0")}`;
  const outline = new Path2D(NJ_PATH);
  g.fillStyle = hex(C.grass[0]);
  g.fill(outline);
  g.save();
  g.clip(outline);
  // Patchwork fields, with hedgerows between them; crop rows on the farms of the south-west.
  const fields = [0x86b86a, 0x7aae61, 0x91c274, 0x9dcb7d, 0xa9cf83, 0x80b366, 0xc9cf8a];
  for (let y = -20; y < H + 40; y += 46) for (let x = -20; x < W + 40; x += 52) {
    const j = () => range(-12, 12);
    const quad = [[x + j(), y + j()], [x + 52 + j(), y + j()], [x + 52 + j(), y + 46 + j()], [x + j(), y + 46 + j()]];
    const farm = y > 600 && x < 260 && y < 900;
    g.fillStyle = hex(farm && rnd() < 0.45 ? pick([0xd9cf8e, 0xc9cf8a, 0xb7cf7d]) : pick(fields));
    g.beginPath(); quad.forEach(([qx, qy], i) => (i ? g.lineTo(qx, qy) : g.moveTo(qx, qy))); g.closePath(); g.fill();
    if (farm && rnd() < 0.7) {
      g.save(); g.clip(); g.strokeStyle = "rgba(70,110,50,.35)"; g.lineWidth = 2.2;
      const a = rnd() < 0.5 ? 0 : 1;
      for (let k = -60; k < 120; k += 7) { g.beginPath(); a ? (g.moveTo(x + k, y - 10), g.lineTo(x + k + 30, y + 60)) : (g.moveTo(x - 10, y + k), g.lineTo(x + 70, y + k + 18)); g.stroke(); }
      g.restore();
    }
    g.strokeStyle = "rgba(60,105,55,.55)"; g.lineWidth = 2.4; g.stroke();
  }
  // The Pine Barrens: deep green across the south.
  g.fillStyle = hex(0x5f9255);
  g.beginPath();
  [[190, 640], [300, 600], [395, 640], [400, 740], [350, 830], [260, 860], [190, 800], [170, 710]].forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath(); g.fill();
  // The cities of the north-east, in a grid of streets.
  g.fillStyle = hex(0xd8d2c4);
  g.beginPath();
  [[375, 215], [470, 190], [500, 260], [480, 330], [440, 390], [380, 380], [350, 300]].forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath(); g.fill();
  g.save(); g.clip(); g.strokeStyle = "#bdb6a6"; g.lineWidth = 2;
  for (let k = 150; k < 520; k += 16) { g.beginPath(); g.moveTo(k, 150); g.lineTo(k - 40, 420); g.stroke(); g.beginPath(); g.moveTo(330, k + 40); g.lineTo(520, k); g.stroke(); }
  g.restore();
  // Lakes in the north.
  g.fillStyle = hex(C.sea); g.strokeStyle = hex(0x5aa9b8); g.lineWidth = 2;
  [[[200, 160], [228, 168], [232, 196], [210, 205], [196, 186]], [[222, 318], [240, 322], [238, 340], [220, 338]], [[300, 95], [316, 100], [312, 118], [298, 112]]]
    .forEach((lake) => { g.beginPath(); lake.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); g.stroke(); });
  // The beach, all the way down the Atlantic side.
  const coast = POINTS.slice(163, 241);
  g.lineJoin = g.lineCap = "round";
  g.strokeStyle = hex(0xe6d29c); g.lineWidth = 38;
  g.beginPath(); coast.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
  g.strokeStyle = hex(C.sand); g.lineWidth = 30; g.stroke();
  // Roads: the Turnpike and the Parkway, and (for the event) lanes from every corner to it.
  const road = (pts, w = 9) => {
    g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.strokeStyle = "#8c8a80"; g.lineWidth = w + 3; g.stroke();
    g.strokeStyle = hex(0xe2cf9f); g.lineWidth = w; g.stroke();
    g.setLineDash([7, 7]); g.strokeStyle = "#fff8e6"; g.lineWidth = 1.4; g.stroke(); g.setLineDash([]);
  };
  road([[455, 205], [430, 300], [395, 375], [330, 470], [235, 575], [150, 650], [80, 740]]);
  road([[450, 420], [450, 540], [430, 650], [395, 750], [330, 850], [250, 940], [222, 985]]);
  if (roadsTo) for (const from of [[250, 120], [140, 330], [90, 760], [300, 920], [470, 560], [460, 300]]) {
    const [tx, ty] = roadsTo, mx = (from[0] + tx) / 2 + range(-30, 30), my = (from[1] + ty) / 2 + range(-30, 30);
    road([from, [mx, my], [tx, ty]], 6);
  }
  g.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- new props
// High Point Monument: a stone obelisk on the state's northern tip.
function monument() {
  const g = new THREE.Group();
  g.add(box(1.0, 0.25, 1.0, 0xd8d2c4));
  const shaft = new THREE.CylinderGeometry(0.22, 0.36, 3.0, 4, 1); shaft.rotateY(Math.PI / 4); shaft.translate(0, 1.75, 0);
  g.add(mesh(shaft, 0xe8e3d8, { threshold: 20 }));
  const tip = new THREE.ConeGeometry(0.32, 0.45, 4); tip.rotateY(Math.PI / 4); tip.translate(0, 3.47, 0);
  g.add(mesh(tip, 0xe8e3d8, { threshold: 20 }));
  return g;
}
function tower() {
  const g = new THREE.Group();
  const h = range(4.2, 5.2);
  g.add(box(1.0, h, 1.0, pick([0xdfe8f2, 0xeef0f4])));
  for (let y = 0.4; y < h - 0.3; y += 0.36) { g.add(at(box(0.84, 0.12, 0.04, C.glass, { outline: "none" }), 0, y, 0.51)); g.add(at(box(0.04, 0.12, 0.84, C.glass, { outline: "none" }), 0.51, y, 0)); }
  g.add(at(box(0.5, 0.5, 0.5, 0xdfe8f2), 0, h, 0));
  g.add(at(box(0.05, 0.8, 0.05, C.ink, { outline: "none" }), 0, h + 0.5, 0));
  return g;
}
function barn() {
  const g = new THREE.Group();
  g.add(box(1.4, 0.9, 1.0, 0xc8473c));
  const s = new THREE.Shape([[-0.78, 0], [0.78, 0], [0.5, 0.4], [0, 0.62], [-0.5, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const roof = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }); roof.translate(0, 0.9, -0.55); roof.rotateY(Math.PI / 2);
  g.add(mesh(roof, 0x5b4a44));
  g.add(at(box(0.5, 0.6, 0.04, 0xf6f3ec), 0, 0, 0.71));
  const silo = new THREE.CylinderGeometry(0.32, 0.32, 1.7, 12); silo.translate(0.95, 0.85, -0.2);
  g.add(mesh(silo, 0xd8d2c4, { threshold: 60 }));
  const dome = new THREE.SphereGeometry(0.32, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(0.95, 1.7, -0.2);
  g.add(mesh(dome, C.metal, { outline: "none" }));
  return g;
}
function umbrella() {
  const g = new THREE.Group();
  g.add(box(0.04, 0.6, 0.04, 0xf6f3ec, { outline: "none" }));
  const top = new THREE.ConeGeometry(0.42, 0.22, 8); top.translate(0, 0.66, 0);
  g.add(mesh(top, pick([C.pink, C.blue, C.yellow, 0xf6f3ec]), { threshold: 60 }));
  return g;
}
// A tall white question mark, inked like the planet's NJ letters, on a pink plinth.
function question() {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    [0, 1.25, 0], [0, 1.75, 0], [0.55, 2.2, 0], [0.75, 2.85, 0], [0.45, 3.4, 0], [-0.15, 3.55, 0], [-0.65, 3.25, 0], [-0.78, 2.85, 0],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const r = 0.3;
  g.add(mesh(new THREE.TubeGeometry(curve, 64, r, 12, false), 0xf8f6f0, { outline: "none" }));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r + 0.06, 12, false), hullMat));
  [curve.getPoint(0), curve.getPoint(1)].forEach((p) => {
    g.add(at(mesh(new THREE.SphereGeometry(r, 14, 10), 0xf8f6f0, { outline: "none" }), p.x, p.y, p.z));
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(r + 0.06, 14, 10), hullMat), p.x, p.y, p.z));
  });
  g.add(at(mesh(new THREE.SphereGeometry(0.36, 16, 12), 0xf8f6f0, { outline: "hull", hull: 1.16 }), 0, 0.72, 0));
  g.add(box(1.5, 0.3, 1.0, C.pink));
  return g;
}
// An information booth: a little kiosk with a blue roof and an "i" sign.
function kiosk() {
  const g = new THREE.Group();
  g.add(box(1.3, 0.75, 0.9, 0xf6f3ec));
  g.add(at(box(1.1, 0.06, 0.06, C.ink, { outline: "none" }), 0, 0.75, 0.42));
  [[-0.6, 0.4], [0.6, 0.4], [-0.6, -0.4], [0.6, -0.4]].forEach(([x, z]) => g.add(at(box(0.07, 0.75, 0.07, C.metal, { outline: "none" }), x, 0.75, z)));
  g.add(at(box(1.5, 0.14, 1.1, C.blue), 0, 1.5, 0));
  g.add(at(box(0.5, 0.5, 0.06, C.yellow), 0, 1.66, 0.45));
  g.add(at(box(0.08, 0.26, 0.02, C.ink, { outline: "none" }), 0, 1.7, 0.49));
  g.add(at(box(0.08, 0.06, 0.02, C.ink, { outline: "none" }), 0, 2.0, 0.49));
  return g;
}
// A signpost with arrows pointing every way.
function signpost() {
  const g = new THREE.Group();
  g.add(box(0.08, 1.8, 0.08, 0x8a6045));
  [[1.55, 0.5, C.pink], [1.25, -0.6, C.blue], [0.95, 2.4, C.yellow]].forEach(([y, ry, col]) => {
    const s = new THREE.Shape([[-0.05, -0.12], [0.6, -0.12], [0.75, 0], [0.6, 0.12], [-0.05, 0.12]].map(([x, yy]) => new THREE.Vector2(x, yy)));
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); geo.translate(0, 0, -0.025);
    const a = mesh(geo, col); a.position.y = y; a.rotation.y = ry; g.add(a);
  });
  return g;
}

// ---------- loose chips floating in the air: small irregular slabs with the same strata
function chipOutline(radius, sides, jitter) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + range(-0.18, 0.18);
    const r = radius * range(1 - jitter, 1 + jitter * 0.4);
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}
function chip(scale = 1) {
  const g = new THREE.Group();
  const poly = chipOutline(2.0 * scale, 9, 0.22);
  g.add(worldSlab(poly, 0.16, 0.26, 0x74a75d, toon(C.grass[0])));
  g.add(worldSlab(poly, -0.1, 0.32, STRATA[0]));
  let y = -0.42;
  for (let i = 0; i < 3; i++) {
    const s = 1 - ((i + 1) / 4) * 0.85, nudge = [range(-0.08, 0.08), range(-0.08, 0.08)];
    const d = 0.42 * scale * range(0.85, 1.15);
    g.add(worldSlab(poly.map(([x, z]) => [x * s + nudge[0], z * s + nudge[1]]), y, d, STRATA[(i + 1) % STRATA.length]));
    y -= d;
  }
  return g;
}

// ---------- build
const island = new THREE.Group();
scene.add(island);
const placed = [];
const free = (x, z, r) => placed.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + r);
function placePx(obj, px, py, { scale = 1, yaw = rnd() * Math.PI * 2, keep = 0.5, face = null, force = false } = {}) {
  const [x, z] = toWorld(px, py);
  if (!force && (!inside(px, py) || !free(x, z, keep * scale))) return null;
  obj.scale.multiplyScalar(scale);
  obj.position.set(x, 0, z);
  obj.rotation.y = face ?? yaw;
  island.add(obj);
  placed.push({ x, z, r: keep * scale });
  return obj;
}

const event = [370, 470];
const cap = new THREE.MeshToonMaterial({ map: groundTexture({ roadsTo: VIEW === "plug" ? event : null }), gradientMap: gradient });
const top = thin(POINTS, 2);
island.add(slab(top, 0, 0.45, 0x74a75d, { cap }));
island.add(slab(top, -0.45, 0.8, STRATA[0]));
// Strata underneath, each a little smaller, stepping in toward the middle of the state.
{
  const rough = thin(POINTS, 5);
  let y = -1.25;
  [[0.97, 1.0], [0.88, 1.2], [0.76, 1.3], [0.62, 1.4], [0.47, 1.4], [0.32, 1.3], [0.18, 1.2]].forEach(([s, d], i) => {
    island.add(slab(shrink(rough, s, [300, 560], [range(-8, 8), range(-8, 8)]), y, d, STRATA[(i + 1) % STRATA.length]));
    y -= d;
  });
}

// Landmarks.
placePx(monument(), 262, 52, { scale: 0.95, keep: 0.8, face: 0 });
[[420, 255, tower], [455, 230, tower], [395, 300, apartment], [440, 300, apartment], [470, 270, apartment], [410, 340, apartment], [385, 230, apartment]]
  .forEach(([px, py, make]) => placePx(make(), px, py, { scale: 0.75, keep: 0.75, face: 0.3 }));
placePx(lighthouse(), 462, 580, { scale: 0.85, keep: 0.6 });
placePx(ferris(), 352, 772, { scale: 0.75, keep: 1.1, face: -0.25 });
for (const i of [175, 185, 195, 205, 215, 225]) { const [px, py] = POINTS[i]; placePx(umbrella(), px - 14, py - 4, { scale: 0.8, keep: 0.3 }); }
placePx(barn(), 140, 720, { scale: 0.75, keep: 1.0, face: 0.4 });
placePx(barn(), 230, 830, { scale: 0.7, keep: 1.0, face: -0.3 });
placePx(diner(), 250, 560, { scale: 0.55, keep: 0.9, face: 0.6 });
placePx(waterTower(), 300, 300, { scale: 0.6, keep: 0.7 });
placePx(waterTower(), 330, 905, { scale: 0.55, keep: 0.7 });

if (VIEW === "plug") {
  // The event in the middle, and people coming in from all over.
  placePx(venue(), event[0], event[1], { scale: 0.85, keep: 1.4, face: -0.35 });
  placePx(tent(C.pink), 320, 430, { scale: 0.7, keep: 0.6 });
  placePx(tent(C.blue), 425, 525, { scale: 0.7, keep: 0.6 });
  placePx(tent(C.yellow), 330, 525, { scale: 0.7, keep: 0.6 });
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2, d = 50 + Math.pow(rnd(), 1.4) * 330;
    const px = event[0] + Math.cos(a) * d * 0.7, py = event[1] + Math.sin(a) * d;
    if (edgeDist(px, py) > 12) placePx(person(), px, py, { scale: 1.15, keep: 0.13, face: Math.atan2(event[0] - px, event[1] - py) });
  }
} else {
  // A big question mark, the information booth beside it, and a signpost.
  placePx(question(), 360, 470, { scale: 0.9, keep: 1.2, face: 0.15 });
  placePx(kiosk(), 420, 540, { scale: 0.75, keep: 0.8, face: -0.4 });
  placePx(signpost(), 300, 520, { scale: 0.8, keep: 0.4, face: 0.3 });
  for (let i = 0; i < 26; i++) {
    const px = range(300, 460), py = range(500, 600);
    if (edgeDist(px, py) > 12) placePx(person(), px, py, { scale: 1.15, keep: 0.15, face: Math.atan2(420 - px, 540 - py) });
  }
}

// Houses through the suburbs, pines through the Pine Barrens, trees and bushes everywhere else.
for (let i = 0; i < 22; i++) placePx(house(), range(180, 420), range(120, 470), { scale: 0.62, keep: 0.6 });
for (let i = 0; i < 120; i++) {
  const px = range(170, 400), py = range(605, 860);
  if (edgeDist(px, py) > 10) placePx(pineTree(), px, py, { scale: range(0.6, 0.8), keep: 0.32 });
}
for (let i = 0; i < 330; i++) {
  const px = range(0, W), py = range(0, H);
  if (edgeDist(px, py) < 14) continue;
  const r = rnd(), north = py < 420;
  const kind = r < 0.5 ? roundTree : r < (north ? 0.75 : 0.62) ? pineTree : r < 0.88 ? bush : rock;
  placePx(kind(), px, py, { scale: range(0.55, 0.75), keep: 0.34 });
}

// Clouds and loose chips in the air, kept close so the island fills its picture. Mirrored for
// the "ask" view, which turns the other way.
const air = [];
const flip = VIEW === "plug" ? 1 : -1;
[[-7.6, 0.8, 1], [7.8, 1.6, -3], [-6.8, -7.2, 6], [5.8, -6.6, 4]].map(([x, y, z]) => [x * flip, y, z]).forEach(([x, y, z]) => {
  const c = cloud(); c.userData.cloud = true; c.position.set(x, y, z); scene.add(c); air.push(c);
});
[[-6.4, -2.5, -4, 0.3], [6.6, 3.6, -5, 0.24], [4.2, -8.2, 6, 0.28], [-3.8, -9.4, 2, 0.2]].map(([x, y, z, k]) => [x * flip, y, z, k]).forEach(([x, y, z, s]) => {
  const g = chip(s); g.position.set(x, y, z); g.rotation.y = rnd() * 6;
  const t = roundTree(); t.scale.setScalar(s * 1.6); t.position.y = 0.16; g.add(t);
  scene.add(g); air.push(g);
});

// A three-quarter view from the south.
const yaw = Number(params.get("yaw") ?? (VIEW === "plug" ? 16 : -16)) * Math.PI / 180, elev = Number(params.get("elev") ?? 50) * Math.PI / 180, dist = Number(params.get("dist") ?? 50);
camera.fov = Number(params.get("fov") ?? 30); camera.updateProjectionMatrix();
camera.position.set(Math.sin(yaw) * Math.cos(elev) * dist, Math.sin(elev) * dist - 2, Math.cos(yaw) * Math.cos(elev) * dist);
camera.lookAt(0, Number(params.get("ly") ?? -3.6), 0);
air.filter((a) => a.userData.cloud).forEach((c) => c.lookAt(camera.position));
// Light from the camera's side, so the face of the island we see is lit and its far side shaded.
sun.position.set(26 * flip, 44, 30);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 10, far: 140 }); sun.shadow.camera.updateProjectionMatrix();
finish();
