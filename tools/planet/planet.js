// Renders the NJ Hackers "tiny planet": a toon-shaded little world with the hackathon venue,
// a neighbourhood, and the shore, plus one prop on a hexagon isle with ?prop.
// Run tools/planet/render.cjs to turn it into images.
import * as THREE from "three";
import { C, VIEW, VIGNETTE, VIGNETTES, apartment, boat, bush, camera, cloud, diner, ferris, finish, gradient, house, hullMat, islet, letters, lighthouse, lineMat, mesh, person, pineTree, range, rnd, rock, roundTree, scene, sun, tent, toon, venue, waterTower } from "./kit.js";

// ---------- the planet
const R = 10;
const world = new THREE.Group();
scene.add(world);
const D2R = Math.PI / 180;
const dirOf = (lat, lon) => new THREE.Vector3(Math.sin(lon * D2R) * Math.cos(lat * D2R), Math.sin(lat * D2R), Math.cos(lon * D2R) * Math.cos(lat * D2R));
const SEA = dirOf(6, 238), SEA_R = 26 * D2R;
const angle = (a, b) => a.angleTo(b);
// A footpath that winds once around the world.
const PATH_AXIS = dirOf(34, 40);
const onPath = (d) => Math.abs(d.dot(PATH_AXIS) + 0.05 * Math.sin(Math.atan2(d.x, d.z) * 5)) < 0.045;
const hills = (d) => 0.22 * Math.sin(3.1 * d.x + 1.3) * Math.sin(2.7 * d.y + 0.4) + 0.14 * Math.sin(5.3 * d.z + 2.1) * Math.cos(4.1 * d.x) + 0.08 * Math.sin(9 * d.y + d.z * 7);
const ground = (d) => {
  const a = angle(d, SEA);
  if (a < SEA_R) return R - 0.28;
  if (a < SEA_R + 0.08) return R - 0.05;
  return R + hills(d);
};

{
  const geo = new THREE.IcosahedronGeometry(R, 7);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    v.multiplyScalar(ground(v));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < pos.count; f += 3) {
    a.fromBufferAttribute(pos, f); b.fromBufferAttribute(pos, f + 1); c.fromBufferAttribute(pos, f + 2);
    const centre = a.add(b).add(c).normalize();
    const s = angle(centre, SEA);
    let hex;
    if (s < SEA_R - 0.06) hex = s < SEA_R * 0.55 ? C.seaDeep : C.sea;
    else if (s < SEA_R + 0.1) hex = C.sand;
    else if (onPath(centre)) hex = 0xe2cf9f;
    else { const n = Math.sin(centre.x * 13.1) * Math.cos(centre.y * 11.7) * Math.sin(centre.z * 9.3 + 1); hex = n > 0.55 ? C.dirt : C.grass[Math.floor((n + 1) * 2.4) % 4]; }
    col.setHex(hex);
    for (let k = 0; k < 3; k++) colors.set([col.r, col.g, col.b], (f + k) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // Faceted, low-poly ground: each face lit as one flat plane.
  { const n = geo.attributes.normal, p2 = geo.attributes.position, e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), q = new THREE.Vector3();
    for (let f = 0; f < p2.count; f += 3) { q.fromBufferAttribute(p2, f); e1.fromBufferAttribute(p2, f + 1).sub(q); e2.fromBufferAttribute(p2, f + 2).sub(q); e1.cross(e2).normalize(); for (let k = 0; k < 3; k++) n.setXYZ(f + k, e1.x, e1.y, e1.z); } }
  const planetMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient });
  const planet = new THREE.Mesh(geo, planetMat);
  planet.receiveShadow = true;
  const hull = new THREE.Mesh(geo, hullMat); hull.scale.setScalar(1.012);
  planet.add(hull);
  world.add(planet);
}

// Props are drawn big against the planet, like a toy.
const PROP = 1.45;
const placed = [];
const UP = new THREE.Vector3(0, 1, 0);
function place(obj, lat, lon, { yaw = rnd() * Math.PI * 2, sink = 0.04, scale = 1, keep = 0.9, face = null } = {}) {
  const d = dirOf(lat, lon);
  scale *= PROP;
  obj.scale.multiplyScalar(scale);
  obj.position.copy(d).multiplyScalar(ground(d) - sink);
  obj.quaternion.setFromUnitVectors(UP, d);
  // Face a direction (e.g. toward the viewer) by turning about the local up.
  if (face !== null) yaw = face;
  obj.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw));
  world.add(obj);
  placed.push({ d, r: keep * scale });
  return obj;
}
const free = (d, r) => !onPath(d) && placed.every((p) => angle(p.d, d) * R > p.r + r);
function scatter(n, make, inLat, inLon, spread, { r = 0.6, scale = [0.9, 1.1] } = {}) {
  let tries = 0, made = 0;
  while (made < n && tries++ < n * 40) {
    const lat = inLat + range(-spread, spread), lon = inLon + range(-spread, spread);
    const d = dirOf(lat, lon);
    if (angle(d, SEA) < SEA_R + 0.12 || !free(d, r) || lat > 62) continue;
    place(make(), lat, lon, { scale: range(...scale), keep: r });
    made++;
  }
}

// The landmarks stand on the top of the world, where they read upright against the sky.
// Each page's view turns its own landmark to the front.
// Hackathon (view 0)
place(venue(), 60, 0, { face: 0, keep: 2.6 });
place(tent(C.pink), 46, -20, { keep: 0.9 });
place(tent(C.blue), 48, 22, { keep: 0.9 });
for (let i = 0; i < 16; i++) { const lat = range(40, 50), lon = range(-14, 14); const d = dirOf(lat, lon); if (free(d, 0.28)) place(person(), lat, lon, { keep: 0.28 }); }
place(waterTower(), 36, -52, { keep: 1.0 });
place(apartment(), 30, 56, { keep: 1.2 });
place(tent(C.yellow), 22, 8, { keep: 0.9 });

// Neighbourhood (view 120)
place(diner(), 60, 120, { face: 0, keep: 2.0 });
place(apartment(), 56, 98, { keep: 1.1 });
place(apartment(), 50, 142, { keep: 1.1 });
scatter(7, house, 34, 120, 20, { r: 1.1 });
for (let i = 0; i < 6; i++) { const lat = range(46, 52), lon = range(112, 128); const d = dirOf(lat, lon); if (free(d, 0.28)) place(person(), lat, lon, { keep: 0.28 }); }
place(waterTower(), 26, 170, { keep: 1.0 });

// Shore (view 240)
place(lighthouse(), 58, 222, { keep: 1.0 });
place(ferris(), 60, 256, { face: 0, keep: 1.9 });
scatter(3, house, 46, 240, 8, { r: 1.1 });
[[2, 236], [-10, 226], [-4, 252], [-18, 242]].forEach(([lat, lon]) => { const b = boat(); b.position.y = 0.12; place(b, lat, lon, { sink: 0, keep: 0.7 }); });
place(apartment(), 30, 296, { keep: 1.2 });

// Letters on top, turned toward the camera for this view.
{
  const L = letters();
  L.scale.setScalar(1.8);
  // Set back from the pole, away from the viewer, so the landmark stands in front of it.
  const back = dirOf(80, VIEW + 180);
  L.position.copy(back).multiplyScalar(R - 0.1);
  L.quaternion.setFromUnitVectors(UP, back);
  L.rotateY((VIEW) * D2R);
    world.add(L);
  placed.push({ d: UP.clone(), r: 3.0 }); placed.push({ d: back, r: 3.4 });
}

// Trees and rocks everywhere else.
{
  const N = 520, golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = golden * i;
    const d = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
    if (angle(d, SEA) < SEA_R + 0.13) continue;
    // Groves, not an even carpet: trees where this smooth field is high, clearings elsewhere.
    const grove = Math.sin(d.x * 4.2 + 1) * Math.sin(d.y * 3.7 + 2) + Math.cos(d.z * 4.9);
    const roll = rnd();
    if (grove < -0.35 || roll < 0.3) continue;
    const kind = roll < 0.66 ? roundTree : roll < 0.82 ? pineTree : roll < 0.94 ? bush : rock;
    const r = kind === bush || kind === rock ? 0.35 : 0.55;
    if (!free(d, r)) continue;
    const lat = Math.asin(d.y) / D2R, lon = Math.atan2(d.x, d.z) / D2R;
    place(kind(), lat, lon, { keep: r, scale: range(0.85, 1.15) });
  }
}

// Things in the air.
const air = [];
[[13.5, 9, 3], [-14, 4, 4], [12.5, -7, 6], [-10, -10, 7]].forEach(([x, y, z]) => { const c = cloud(); c.position.set(x, y, z); c.lookAt(camera.position); scene.add(c); air.push(c); });
[[-14.5, 11, 0], [15, 0.5, -2], [5, -14, 4]].forEach(([x, y, z]) => { const s = islet(); s.position.set(x, y, z); s.rotation.set(range(-0.3, 0.3), rnd() * 6, range(-0.3, 0.3)); scene.add(s); air.push(s); });

world.rotation.y = -VIEW * D2R;

if (VIGNETTE) {
  scene.remove(world); air.forEach((a) => scene.remove(a));
  const isle = new THREE.Group();
  const under = new THREE.ConeGeometry(2.0, 2.0, 7); under.rotateX(Math.PI); under.translate(0, -1.0, 0);
  isle.add(mesh(under, 0xd3ccc0, { threshold: 20 }));
  const top = new THREE.CylinderGeometry(2.05, 2.0, 0.32, 7); top.translate(0, 0.0, 0);
  isle.add(mesh(top, C.grass[0], { threshold: 20 }));
  const dirtTop = new THREE.CylinderGeometry(2.0, 2.0, 0.1, 7); dirtTop.translate(0, -0.2, 0);
  isle.add(mesh(dirtTop, C.dirt, { outline: "none" }));
  const prop = VIGNETTES[VIGNETTE]();
  if (VIGNETTE === "venue") prop.scale.setScalar(0.62);
  if (VIGNETTE === "waterTower") prop.scale.setScalar(0.95);
  prop.position.y = 0.16; prop.rotation.y = -0.45;
  isle.add(prop);
  [[-1.45, 0.16, 0.7], [1.5, 0.16, -0.5], [1.2, 0.16, 1.0]].forEach(([x, y, z], i) => { const t = i ? bush() : roundTree(); t.scale.setScalar(i ? 1.2 : 0.75); t.position.set(x, y, z); isle.add(t); });
  scene.add(isle);
  camera.fov = 30; camera.updateProjectionMatrix();
  camera.position.set(0, 4.2, 10.5); camera.lookAt(0, 0.35, 0);
  sun.position.set(-8, 12, 9);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 40 }); sun.shadow.camera.updateProjectionMatrix();
  lineMat.linewidth = 2.6;
}
// ?mask=1 renders lighting only: every surface white, outlines white, so the picture is just the
// toon light bands and cast shadows. tools/planet/build_art.py uses it to place comic shading.
finish();
