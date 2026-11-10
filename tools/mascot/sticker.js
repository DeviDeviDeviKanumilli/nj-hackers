// The "What it takes" icons for Get involved, in the mascot's hand: the planet kit's props
// (venue, picnic, mentors, trophy) re-shaded with the cel material and brush outline from cel.js,
// to be die-cut into stickers by build.py.
//   sticker.html?prop=venue
import * as THREE from "three";
import { renderer, scene, camera, sun, VIGNETTES } from "../planet/kit.js";
import { cel, brush } from "./cel.js";

const params = new URLSearchParams(location.search);
const PROP = params.get("prop") ?? "venue";

// Pick an illustrator's shadow colour for a lit colour: darker, cooler, a touch more saturated,
// leaning toward violet; warm colours get a pink rim, cool ones cyan.
function shadeFor(hex) {
  const c = new THREE.Color(hex), hsl = {};
  c.getHSL(hsl);
  const warm = hsl.h < 0.2 || hsl.h > 0.88;
  // Warm colours fall to orange and pink, as on the Builder's hoodie; the rest lean violet.
  const toward = warm ? (hsl.h < 0.12 ? 0.95 : 0.04) : 0.74;
  const hue = hsl.h + (((toward - hsl.h + 1.5) % 1) - 0.5) * (warm ? 0.5 : 0.35);
  const grey = hsl.s < 0.12;
  const shade = new THREE.Color().setHSL((hue + 1) % 1, grey ? 0.35 : Math.min(1, hsl.s * 0.9 + 0.12), hsl.l * (warm ? 0.72 : 0.64));
  return { shade: shade.getHex(), rim: warm ? 0xffd23f : 0x7fd6ff };
}

const prop = VIGNETTES[PROP]();
if (PROP === "venue") prop.scale.setScalar(0.62);
prop.rotation.y = -0.45;
const meshes = [];
prop.traverse((o) => { if (o.isMesh && o.material?.isMeshToonMaterial) meshes.push(o); });
for (const m of meshes) {
  // Drop the kit's ruled edges and hulls; the brush line replaces them.
  [...m.children].forEach((k) => m.remove(k));
  const hex = m.material.color.getHex();
  const { shade, rim } = shadeFor(hex);
  m.material = cel(hex, shade, { rim, hatch: 0.45 });
  m.material.flatShading = true;
  const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).length();
  if (size > 0.12) m.add(brush(m.geometry, Math.min(0.042, 0.018 + size * 0.01)));
}
scene.clear();
scene.add(new THREE.HemisphereLight(0xffffff, 0x5a628a, 1.9));
sun.intensity = 3.2;
sun.position.set(-6, 10, 8);
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 40 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
scene.add(prop);
// A low pad under each prop, blue or pink like the two walls, for it to stand and cast on.
{
  const blue = PROP === "venue" || PROP === "mentors";
  const geo = new THREE.CylinderGeometry(1.75, 1.75, 0.16, 10);
  geo.translate(0, -0.08, 0);
  const pad = new THREE.Mesh(geo, blue ? cel(0x2f6bff, 0x4a2aa8, { rim: 0x7fd6ff, hatch: 0.35 }) : cel(0xff4f9e, 0xa8246e, { rim: 0xffd23f, hatch: 0.35 }));
  pad.receiveShadow = true;
  pad.scale.z = 0.8;
  pad.add(brush(geo, 0.04, 0.4));
  scene.add(pad);
}
camera.fov = 30; camera.updateProjectionMatrix();
camera.position.set(0, 3.8, 7.4); camera.lookAt(0, 0.62, 0);
renderer.render(scene, camera);
window.__done = true;
