// The NJ Hackers mascot for Get involved and FAQ: a low-poly figure in streetwear, cel-shaded and
// brush-inked (cel.js), in front of a blue poster wall covered in tags.
//   mascot.html?view=plug    Get involved: waves you in, laptop under one arm
//   mascot.html?view=ask     FAQ: sprays a big pink question mark on the wall
//   &turn=<degrees>          turns the figure (the page steps through a few turns as you scroll)
// tools/mascot/render.cjs renders the frames; tools/mascot/build.py makes the web images.
import * as THREE from "three";
import { cel, part, INK } from "./cel.js";

const params = new URLSearchParams(location.search);
const VIEW = params.get("view") ?? "plug";
const TURN = Number(params.get("turn") ?? 0);
const W = Number(params.get("w") ?? 1000), H = Number(params.get("h") ?? 1200);

// ---------- palette: lit, shade, rim
const P = {
  hoodie: [0xff9330, 0xe8467f, { rim: 0xffd23f, deep: 0x9a2d78 }],
  hoodieDark: [0xf0702a, 0xc73a72, { rim: 0xffd23f, deep: 0x8a2a6e }],
  lining: [0xf2388f, 0xa8246e, {}],
  pants: [0x5b3b33, 0x34203a, { rim: 0x8f5bd9, deep: 0x22162c }],
  pocket: [0x6e4a3e, 0x3e2640, { rim: 0x8f5bd9 }],
  white: [0xf7f4ee, 0xb9b3e8, { rim: 0x7fd6ff, deep: 0x8f88cf, hatch: 0.4 }],
  skin: [0xc98a5f, 0x8f4f5c, { rim: 0xff8fb8, hatch: 0.3 }],
  lens: [0xff5ea8, 0xc0186a, { hatch: 0 }],
  ink: [0x1d1b3a, 0x110f24, { hatch: 0 }],
  blue: [0x2a4bd8, 0x18257f, { rim: 0x7fd6ff }],
  yellow: [0xffd23f, 0xe0862c, { hatch: 0.3 }],
  silver: [0xdfe3ea, 0x9a9cc9, { rim: 0x7fd6ff, hatch: 0.35 }],
  sole: [0xf2388f, 0xa8246e, { hatch: 0 }],
  can: [0xf2388f, 0x9c1f66, { rim: 0xffd23f, hatch: 0.3 }],
  jacket: [0x2f6bff, 0x4a2aa8, { rim: 0x7fd6ff, deep: 0x2a1670 }],
  jacketRib: [0xf2388f, 0xa8246e, { rim: 0xffd23f }],
  cream: [0xf4ead2, 0xc9a6c9, { rim: 0x7fd6ff, deep: 0x9a7bb0 }],
  khaki: [0xe3cf9c, 0xa880a8, { rim: 0xff8fb8, deep: 0x7d5b86 }],
  khakiDark: [0xd2b980, 0x96709a, { rim: 0xff8fb8 }],
  skinLight: [0xf0c39d, 0xc77d86, { rim: 0xff8fb8, hatch: 0.3 }],
  yellowDark: [0xf2b52c, 0xd0702a, { hatch: 0.3 }],
  glass: [0xbff0ff, 0x7fc6e6, { hatch: 0 }],
};
const M = Object.fromEntries(Object.entries(P).map(([k, [lit, shade, o]]) => [k, cel(lit, shade, o)]));

// ---------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, W / H, 0.5, 60);
scene.add(new THREE.HemisphereLight(0xffffff, 0x5a628a, 1.9));
const sun = new THREE.DirectionalLight(0xffffff, 3.2);
sun.position.set(-3.2, 5.5, 4.6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 3.2, bottom: -1, near: 1, far: 20 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);

// ---------- shapes
const lathe = (profile, segs = 8) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segs);
// A limb hanging down from its joint: top radius, bottom radius, length.
const limb = (r0, r1, len, segs = 7) => { const g = new THREE.CylinderGeometry(r0, r1, len, segs, 1); g.translate(0, -len / 2, 0); return g; };
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const group = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; };
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
function extrude(points, depth, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function bolt(s = 1) {
  return extrude([[0.35, 1], [-0.25, 0.05], [0.08, 0.05], [-0.25, -1], [0.4, 0.15], [0.05, 0.15]].map(([x, y]) => [x * s, y * s]), 0.12 * s);
}

// ---------- the figure, built as a little rig so it can be posed
// Two characters, so each page has its own: the Builder (Get involved) in an orange hoodie with
// the hood up and pink goggles, and the Asker (FAQ) in a blue varsity bomber, beanie, headphones
// and round glasses, with a backpack.
const OUTFIT = VIEW === "plug"
  ? { top: M.hoodie, topDark: M.hoodieDark, sleeve: M.hoodie, pants: M.pants, pocket: M.pocket, skin: M.skin, shoe: M.white, sole: M.sole, stripe: M.blue, baggy: 0.17 }
  : { top: M.jacket, topDark: M.jacketRib, sleeve: M.cream, pants: M.khaki, pocket: M.khakiDark, skin: M.skinLight, shoe: M.ink, sole: M.white, stripe: M.yellow, baggy: 0.15 };
const O = OUTFIT;

function sneaker(high = false) {
  // Side profile (toe toward +z), extruded across.
  const top = high ? 0.34 : 0.24;
  const upper = extrude([[-0.13, 0.05], [0.2, 0.05], [0.27, 0.08], [0.25, 0.14], [0.12, 0.18], [0.03, top], [-0.12, top], [-0.15, 0.13]], 0.19, 0.012);
  upper.rotateY(-Math.PI / 2);
  const sole = extrude([[-0.15, 0], [0.26, 0], [0.3, 0.035], [0.28, 0.07], [-0.15, 0.07]], 0.205, 0.008);
  sole.rotateY(-Math.PI / 2);
  const shoe = group(part(upper, O.shoe, { line: 0.016 }), part(sole, O.sole, { line: 0.016 }));
  // Laces and a stripe.
  [0.02, 0.07, 0.12].forEach((z, i) => shoe.add(put(part(boxG(0.13, 0.018, 0.028), high ? M.white : M.ink, { line: 0 }), 0, 0.2 - i * 0.03 + 0.015 + (high ? 0.04 : 0), z)));
  shoe.add(put(part(extrude([[-0.08, 0.1], [0.12, 0.08], [0.16, 0.13], [-0.04, 0.16]], 0.2), O.stripe, { line: 0.01 }), 0, 0, 0, 0, -Math.PI / 2));
  return shoe;
}
function leg(side) {
  const hip = new THREE.Group();
  hip.add(part(limb(0.15, 0.14, 0.46), O.pants));
  // Cargo pocket on the outside of the thigh.
  hip.add(put(part(boxG(0.05, 0.16, 0.14), O.pocket, { line: 0.012 }), side * 0.14, -0.28, 0.01));
  const knee = put(new THREE.Group(), 0, -0.45, 0);
  hip.add(knee);
  knee.add(part(limb(0.14, O.baggy, 0.4), O.pants));
  // Cuff bunched over the shoe.
  knee.add(put(part(new THREE.CylinderGeometry(O.baggy + 0.01, O.baggy - 0.01, 0.09, 7), O.pants, { line: 0.016 }), 0, -0.37, 0));
  const ankle = put(new THREE.Group(), 0, -0.44, 0);
  knee.add(ankle);
  ankle.add(put(sneaker(VIEW === "ask"), 0, -0.02, 0.03));
  return { hip, knee, ankle };
}
function arm(side) {
  const shoulder = new THREE.Group();
  shoulder.add(part(ico(0.14, 1), O.sleeve));
  shoulder.add(part(limb(0.125, 0.11, 0.34), O.sleeve));
  const elbow = put(new THREE.Group(), 0, -0.33, 0);
  shoulder.add(elbow);
  elbow.add(part(limb(0.11, 0.13, 0.3), O.sleeve));
  elbow.add(put(part(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 7), O.topDark, { line: 0.014 }), 0, -0.31, 0));
  const wrist = put(new THREE.Group(), 0, -0.34, 0);
  wrist.userData.skin = O.skin;
  elbow.add(wrist);
  // An open, mitten-shaped hand with a thumb.
  const hand = part(ico(0.085, 0), O.skin, { line: 0.014 });
  hand.scale.set(1, 1.3, 0.62);
  wrist.add(put(hand, 0, -0.07, 0));
  wrist.add(put(part(ico(0.038, 0), O.skin, { line: 0.01 }), side * -0.075, -0.03, 0.03));
  return { shoulder, elbow, wrist, hand };
}
// Spread fingers for a waving hand.
function fingers(wrist, side) {
  [-0.05, -0.017, 0.017, 0.05].forEach((x, i) => {
    const f = part(limb(0.022, 0.018, 0.09 + (i === 1 || i === 2 ? 0.02 : 0), 4), wrist.userData.skin, { line: 0.008 });
    f.position.set(x * side, -0.13, 0);
    f.rotation.z = x * 3.2 * side;
    wrist.add(f);
  });
}
function figure() {
  const root = new THREE.Group();
  const hips = put(new THREE.Group(), 0, 0.98, 0);
  root.add(hips);
  const waist = part(lathe([[0.001, -0.12], [0.26, -0.12], [0.29, 0], [0.28, 0.08], [0.001, 0.08]], 8), O.pants);
  waist.scale.z = 0.8;
  hips.add(waist);
  const L = leg(1), R = leg(-1);
  hips.add(put(L.hip, 0.14, -0.06, 0)); hips.add(put(R.hip, -0.14, -0.06, 0));

  const torso = put(new THREE.Group(), 0, 0.04, 0);
  hips.add(torso);
  const AL = arm(1), AR = arm(-1);
  torso.add(put(AL.shoulder, 0.36, 0.5, 0)); torso.add(put(AR.shoulder, -0.36, 0.5, 0));
  const neck = put(new THREE.Group(), 0, 0.72, 0);
  torso.add(neck);

  if (VIEW === "plug") {
    // The Builder's hoodie: an oversized, faceted barrel.
    const body = part(lathe([[0.001, -0.02], [0.31, -0.02], [0.35, 0.08], [0.37, 0.28], [0.355, 0.46], [0.29, 0.58], [0.15, 0.66], [0.001, 0.67]], 9), O.top, { line: 0.026 });
    body.scale.z = 0.74;
    torso.add(body);
    const hem = part(new THREE.CylinderGeometry(0.315, 0.305, 0.08, 9), O.topDark, { line: 0.016 });
    hem.scale.z = 0.76;
    torso.add(hem);
    torso.add(put(part(extrude([[-0.2, 0], [0.2, 0], [0.15, 0.17], [-0.15, 0.17]], 0.03), O.topDark, { line: 0.012 }), 0, 0.08, 0.255, -0.12));
    torso.add(put(part(bolt(0.06), M.yellow, { line: 0.01 }), 0.13, 0.43, 0.255, -0.2, 0.2));
    torso.add(put(part(boxG(0.055, 0.62, 0.03), M.ink, { line: 0 }), 0.02, 0.33, 0.275, -0.1, 0, 0.78));
    torso.add(put(part(boxG(0.25, 0.15, 0.09), M.blue, { line: 0.016 }), -0.26, 0.1, 0.24, 0, 0.2, 0.1));
    [-0.07, 0.07].forEach((x) => { torso.add(put(part(limb(0.012, 0.012, 0.2, 4), M.white, { line: 0.006 }), x, 0.6, 0.15, -0.35)); torso.add(put(part(ico(0.02, 0), M.white, { line: 0.006 }), x, 0.42, 0.21)); });
    // Hood up, goggles on, gaiter over the mouth.
    const head = part(ico(0.2, 1), O.skin, { line: 0.018 });
    head.scale.set(1, 1.08, 1);
    neck.add(put(head, 0, 0.1, 0.02));
    const hood = part(ico(0.29, 1), O.top, { line: 0.026 });
    hood.scale.set(1, 1.04, 1.02);
    neck.add(put(hood, 0, 0.14, -0.1));
    neck.add(put(part(new THREE.TorusGeometry(0.19, 0.045, 5, 10), O.topDark, { line: 0.014 }), 0, 0.12, 0.14, -0.12));
    const gaiter = part(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 8), M.white, { line: 0.018 });
    neck.add(put(gaiter, 0, 0.0, 0.04));
    [-0.09, 0.09].forEach((x) => {
      neck.add(put(part(new THREE.CylinderGeometry(0.078, 0.082, 0.05, 8), M.lens, { line: 0.016 }), x, 0.15, 0.2, Math.PI / 2 - 0.12, 0, 0));
      neck.add(put(part(boxG(0.03, 0.012, 0.01), M.white, { line: 0 }), x - 0.02, 0.18, 0.228, -0.1, 0, 0.5));
    });
    neck.add(put(part(new THREE.TorusGeometry(0.2, 0.025, 4, 12, Math.PI), M.ink, { line: 0 }), 0, -0.11, 0.0, Math.PI / 2 + 0.3, 0, 0));
    [-0.21, 0.21].forEach((x) => neck.add(put(part(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), M.blue, { line: 0.012 }), x, -0.1, 0.06, 0, 0, Math.PI / 2)));
  } else {
    // The Asker's varsity bomber: trimmer, with a ribbed collar, hem and a big chest letter.
    const body = part(lathe([[0.001, 0.02], [0.3, 0.02], [0.34, 0.12], [0.35, 0.3], [0.34, 0.46], [0.28, 0.58], [0.14, 0.65], [0.001, 0.66]], 9), O.top, { line: 0.026 });
    body.scale.z = 0.72;
    torso.add(body);
    const hem = part(new THREE.CylinderGeometry(0.3, 0.29, 0.09, 9), O.topDark, { line: 0.016 });
    hem.scale.z = 0.74;
    torso.add(put(hem, 0, 0.02, 0));
    const collar = part(new THREE.TorusGeometry(0.15, 0.05, 5, 10), O.topDark, { line: 0.014 });
    torso.add(put(collar, 0, 0.63, 0.0, Math.PI / 2));
    // Zip line and snaps down the front.
    torso.add(put(part(boxG(0.025, 0.5, 0.02), M.cream, { line: 0 }), 0, 0.33, 0.255));
    // A felt "?" patch on the chest.
    torso.add(put(part(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 9), M.cream, { line: 0.01 }), 0.16, 0.42, 0.24, Math.PI / 2 - 0.15, 0, 0));
    torso.add(put(part(bolt(0.055), M.lens, { line: 0.008 }), 0.16, 0.42, 0.255, -0.15));
    // Backpack: straps over the shoulders, the pack on the back.
    torso.add(put(part(boxG(0.5, 0.52, 0.2), M.lens, { line: 0.022 }), 0, 0.3, -0.33));
    torso.add(put(part(boxG(0.36, 0.2, 0.08), M.yellow, { line: 0.016 }), 0, 0.17, -0.45));
    [-0.16, 0.16].forEach((x) => torso.add(put(part(boxG(0.06, 0.5, 0.03), M.ink, { line: 0 }), x, 0.38, 0.235, -0.12)));
    // Head: beanie with a folded band, headphones on, round glasses, a little mouth.
    const head = part(ico(0.21, 1), O.skin, { line: 0.018 });
    head.scale.set(1, 1.1, 1);
    neck.add(put(head, 0, 0.1, 0.02));
    neck.add(put(part(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 7), O.skin, { line: 0.014 }), 0, -0.07, 0));
    const beanie = part(new THREE.SphereGeometry(0.225, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.yellow, { line: 0.022 });
    beanie.scale.set(1, 1.15, 1);
    neck.add(put(beanie, 0, 0.17, 0.0, -0.12));
    neck.add(put(part(new THREE.CylinderGeometry(0.232, 0.232, 0.09, 9), M.yellowDark, { line: 0.016 }), 0, 0.19, 0.01, -0.12));
    neck.add(put(part(ico(0.05, 0), M.cream, { line: 0.012 }), 0, 0.46, -0.06));
    // Hair tufts at the temples.
    [-1, 1].forEach((k) => neck.add(put(part(new THREE.ConeGeometry(0.04, 0.1, 4), M.ink, { line: 0 }), k * 0.19, 0.1, 0.04, 0, 0, k * 2.6)));
    neck.add(put(part(new THREE.TorusGeometry(0.235, 0.022, 4, 12, Math.PI), M.ink, { line: 0 }), 0, 0.12, 0.0, 0, 0, 0));
    [-0.235, 0.235].forEach((x) => neck.add(put(part(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 9), M.lens, { line: 0.014 }), x, 0.1, 0.0, 0, 0, Math.PI / 2)));
    [-0.085, 0.085].forEach((x) => {
      neck.add(put(part(new THREE.TorusGeometry(0.062, 0.014, 4, 10), M.ink, { line: 0 }), x, 0.11, 0.21, -0.1));
      neck.add(put(part(new THREE.CircleGeometry(0.055, 10), M.glass, { line: 0 }), x, 0.11, 0.212, -0.1));
      neck.add(put(part(boxG(0.025, 0.01, 0.005), M.white, { line: 0 }), x - 0.02, 0.135, 0.22, -0.1, 0, 0.6));
    });
    neck.add(put(part(boxG(0.035, 0.012, 0.01), M.ink, { line: 0 }), 0, 0.11, 0.215));
    neck.add(put(part(boxG(0.07, 0.014, 0.01), M.ink, { line: 0 }), 0.01, -0.01, 0.215, 0, 0, -0.15));
  }
  return { root, hips, torso, neck, L, R, AL, AR };
}

// Props.
function laptop() {
  const g = group(part(boxG(0.4, 0.03, 0.28), M.silver, { line: 0.014 }));
  // Stickers on the lid.
  [[-0.09, 0.05, M.lens, 0.08], [0.1, -0.06, M.yellow, 0.07], [0.08, 0.07, M.blue, 0.06]].forEach(([x, z, m, s]) => g.add(put(part(new THREE.CylinderGeometry(s / 2, s / 2, 0.006, 8), m, { line: 0.006 }), x, 0.018, z)));
  g.add(put(part(bolt(0.045), M.white, { line: 0.006 }), -0.06, 0.02, -0.07, -Math.PI / 2));
  return g;
}
function sprayCan() {
  const g = group(part(new THREE.CylinderGeometry(0.048, 0.048, 0.2, 8), M.can, { line: 0.012 }));
  g.add(put(part(new THREE.CylinderGeometry(0.038, 0.048, 0.04, 8), M.white, { line: 0.01 }), 0, 0.12, 0));
  g.add(put(part(boxG(0.022, 0.03, 0.022), M.ink, { line: 0 }), 0, 0.155, 0.012));
  g.add(put(part(boxG(0.1, 0.05, 0.004), M.white, { line: 0 }), 0, 0.0, 0.049));
  return g;
}

// ---------- the wall: a poster panel painted with tags, blue for Get involved, pink for FAQ
const WALL = VIEW === "plug"
  ? { bg: "#2c5cf2", streakLight: "rgba(120,170,255,.22)", streakDark: "rgba(15,40,170,.28)", tag: "#cfe0ff", drop: "#0f2386", ink: "#0d1446", fleck: "rgba(255,94,168,.75)", shade: 0x8f86e8, deep: 0x6a62c8, side: 0x1d3fc4, sideShade: 0x101d6e }
  : { bg: "#ff4f9e", streakLight: "rgba(255,200,228,.3)", streakDark: "rgba(170,20,90,.22)", tag: "#ffe3f0", drop: "#a3135f", ink: "#3d0a2a", fleck: "rgba(47,107,255,.7)", shade: 0xc58ad8, deep: 0x9a64c0, side: 0xd6307d, sideShade: 0x7a1448 };
async function wallTexture() {
  const font = new FontFace("Pirata", "url(/fonts/pirata-one-latin.woff2)");
  await font.load(); document.fonts.add(font);
  const cw = 1100, ch = 1500;
  const cv = Object.assign(document.createElement("canvas"), { width: cw, height: ch });
  const g = cv.getContext("2d");
  let seed = VIEW === "plug" ? 5 : 9;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const T = WALL;
  g.fillStyle = T.bg; g.fillRect(0, 0, cw, ch);
  // Speed streaks.
  for (let i = 0; i < 14; i++) {
    g.fillStyle = r() < 0.5 ? T.streakLight : T.streakDark;
    const y = r() * ch, h = 20 + r() * 90;
    g.beginPath(); g.moveTo(-50, y); g.lineTo(cw + 50, y - 260); g.lineTo(cw + 50, y - 260 + h); g.lineTo(-50, y + h); g.fill();
  }
  // A hand-drawn line: jittered polyline.
  const scribble = (pts, w, color) => {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = "round";
    g.beginPath(); pts.forEach(([x, y], i) => { const jx = x + (r() - 0.5) * 3, jy = y + (r() - 0.5) * 3; i ? g.lineTo(jx, jy) : g.moveTo(jx, jy); }); g.stroke();
  };
  // Tags: stacked words in the site's blackletter, pale blue with an ink outline, a hard drop
  // and drips.
  const tag = (text, x, y, size, rot, fill = T.tag) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.font = `${size}px Pirata`; g.textBaseline = "alphabetic";
    g.lineJoin = "round";
    g.fillStyle = T.drop; g.fillText(text, 10, 12);
    g.strokeStyle = T.ink; g.lineWidth = size * 0.07; g.strokeText(text, 0, 0);
    g.fillStyle = fill; g.fillText(text, 0, 0);
    // Highlight scratches along the letters' tops.
    const wdt = g.measureText(text).width;
    for (let i = 0; i < text.length * 2; i++) { const sx = r() * wdt, sy = -size * (0.35 + r() * 0.3); scribble([[sx, sy], [sx + 10 + r() * 16, sy - 6]], 3, "rgba(255,255,255,.85)"); }
    // Drips under some letters.
    g.fillStyle = fill; g.strokeStyle = T.ink; g.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const dx = r() * wdt * 0.9, len = 20 + r() * 60, w = 7 + r() * 5;
      g.beginPath(); g.moveTo(dx - w / 2, -4); g.lineTo(dx - w / 2, len); g.arc(dx, len, w / 2, Math.PI, 0, true); g.lineTo(dx + w / 2, -4); g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
  };
  // Get involved: the name, stacked down the left. FAQ: smaller words up the right, leaving the
  // left of the wall for the question mark.
  const words = VIEW === "plug" ? [["NJ", 330], ["Hack", 250], ["ers", 260]] : [["Ask", 220], ["any", 190], ["thing", 180]];
  let y = VIEW === "plug" ? 320 : 260;
  const x0 = VIEW === "plug" ? 70 : 560;
  words.forEach(([w, s], i) => { tag(w, x0 + (i % 2) * 40, y, s, -0.06 + (i % 2) * 0.05); y += s * 0.86; });
  // Doodles: stars, a bolt, arrows, a crown.
  const star = (cx, cy, s, color) => scribble(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? s * 0.45 : s; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }), 6, color);
  if (VIEW === "plug") {
    star(900, 190, 46, "#ffffff"); star(980, 760, 30, "#ffd23f"); star(140, 1380, 36, "#ff5ea8");
    scribble([[860, 420], [960, 400], [940, 380], [990, 402], [948, 430]], 7, "#ffffff");
    scribble([[880, 1180], [920, 1080], [890, 1090], [940, 990]], 9, "#ffd23f");
    scribble([[760, 320], [800, 270], [840, 310], [880, 260], [910, 320], [760, 320]], 6, "#ff5ea8");
  } else {
    star(140, 170, 44, "#ffffff"); star(990, 1330, 34, "#ffd23f"); star(420, 140, 26, "#2f6bff");
    scribble([[110, 1380], [210, 1360], [190, 1340], [240, 1362], [198, 1390]], 7, "#ffffff");
    scribble([[960, 900], [1000, 800], [970, 810], [1020, 710]], 9, "#2f6bff");
    // A little speech bubble scribbled near the top.
    scribble([[230, 330], [430, 320], [450, 420], [300, 430], [260, 480], [270, 425], [220, 420], [230, 330]], 7, "#ffffff");
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.7)" : T.fleck; g.beginPath(); g.arc(r() * cw, r() * ch, 2 + r() * 4, 0, 7); g.fill(); }
  if (VIEW === "ask") {
    // A big yellow question mark, freshly sprayed, still dripping.
    g.save(); g.translate(110, 1150); g.rotate(-0.1);
    g.font = "760px Pirata"; g.lineJoin = "round";
    g.fillStyle = "#2f6bff"; g.fillText("?", 16, 18);
    g.strokeStyle = T.ink; g.lineWidth = 36; g.strokeText("?", 0, 0);
    g.fillStyle = "#ffd23f"; g.fillText("?", 0, 0);
    g.fillStyle = "#ffd23f";
    [[110, 90], [190, 140], [240, 60]].forEach(([dx, len]) => { g.beginPath(); g.moveTo(dx - 7, -10); g.lineTo(dx - 7, len); g.arc(dx, len, 7, Math.PI, 0, true); g.lineTo(dx + 7, -10); g.fill(); });
    scribble([[60, -420], [120, -460]], 8, "rgba(255,255,255,.9)");
    g.restore();
  }
  // A paper border inside the edge, like a pasted-up poster.
  g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 10; g.strokeRect(26, 26, cw - 52, ch - 52);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

// ---------- build
const wallW = 1.95, wallH = 2.62;
{
  const geo = new THREE.ExtrudeGeometry(roundedRect(wallW, wallH, 0.08), { depth: 0.06, bevelEnabled: false, curveSegments: 3 });
  // Map the front face onto the painted texture.
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / wallW + 0.5, pos.getY(i) / wallH + 0.5);
  const wallMat = cel(0xffffff, WALL.shade, { map: await wallTexture(), deep: WALL.deep, hatch: 0.35 });
  const wall = part(geo, [wallMat, cel(WALL.side, WALL.sideShade, { hatch: 0 })], { line: 0.03, swing: 0.4 });
  wall.position.set(0.12, 0.3 + wallH / 2, -0.55);
  wall.rotation.y = 0.12;
  scene.add(wall);
}

const F = figure();
scene.add(F.root);
const rad = (d) => (d * Math.PI) / 180;
// A planted, slightly cocky stance.
F.L.hip.rotation.set(rad(-4), 0, rad(6)); F.L.knee.rotation.x = rad(6); F.L.ankle.rotation.set(rad(-2), rad(20), rad(-6));
F.R.hip.rotation.set(rad(8), 0, rad(-9)); F.R.knee.rotation.x = rad(10); F.R.ankle.rotation.set(rad(-10), rad(-25), rad(9));
F.hips.rotation.z = rad(-3);
F.torso.rotation.set(rad(-3), rad(-6), rad(4));

if (VIEW === "plug") {
  // Right hand up, waving you in; laptop under the left arm.
  F.AR.shoulder.rotation.set(rad(-14), 0, rad(-88)); F.AR.elbow.rotation.set(rad(-6), 0, rad(-72)); F.AR.wrist.rotation.set(0, rad(-25), rad(6));
  fingers(F.AR.wrist, -1);
  F.AL.shoulder.rotation.set(rad(6), 0, rad(14)); F.AL.elbow.rotation.set(rad(-50), 0, rad(-10));
  const lap = laptop();
  F.torso.add(put(lap, 0.36, 0.2, 0.06, rad(4), rad(90), rad(-84)));
  F.neck.rotation.set(rad(6), rad(-10), rad(-8));
} else {
  // Side-on to the wall, right arm reaching up with the can toward the question mark.
  F.AR.shoulder.rotation.set(rad(-128), rad(10), rad(-8)); F.AR.elbow.rotation.set(rad(-18), 0, 0); F.AR.wrist.rotation.set(rad(-30), 0, 0);
  const can = sprayCan();
  F.AR.wrist.add(put(can, 0, -0.11, 0.0, rad(-70), 0, 0));
  // A puff of paint at the nozzle.
  [[0.03, 0.12, 0.42, 0.05, M.can], [-0.02, 0.2, 0.5, 0.035, M.lens], [0.06, 0.24, 0.46, 0.03, M.can]].forEach(([x, y, z, rr, m]) => F.AR.wrist.add(put(part(ico(rr, 0), m, { line: 0.008 }), x, -0.1 + y - 0.12, 0.05 + z - 0.3)));
  F.AL.shoulder.rotation.set(rad(10), 0, rad(12)); F.AL.elbow.rotation.set(rad(-30), 0, rad(-6));
  F.neck.rotation.set(rad(-14), rad(-6), rad(0));
  F.torso.rotation.set(rad(-2), rad(26), rad(2));
}
F.root.rotation.y = rad((VIEW === "plug" ? -22 : -78) + TURN);
F.root.position.set(VIEW === "plug" ? 0.3 : 0.38, 0, 0.15);

camera.position.set(Number(params.get("cx") ?? 0.6), Number(params.get("cy") ?? 1.9), Number(params.get("cz") ?? 8.6));
camera.lookAt(0.08, Number(params.get("ly") ?? 1.45), 0);
renderer.render(scene, camera);
window.__done = true;
