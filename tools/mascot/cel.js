// The mascot's look: hand-drawn cel shading on low-poly shapes, a different hand from the
// tiny planet's toon print.
//  * Two flat tones per material, lit and shade, and the shade is its own colour (orange goes
//    pink in shadow, white goes lavender), the way an illustrator picks shadow colours by hand.
//  * Where a surface turns away into shadow, a thin rim of a third colour (pink, cyan) catches it.
//  * Shade is scribbled over with wobbly hatching, drawn in screen space like pen strokes.
//  * Outlines are a brush line: an inked hull whose thickness swells and thins along the shape.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const INK = 0x14122b;

const cache = new Map();
// lit, shade and rim colours; `hatch` is how strongly the shade is scribbled over (0 to 1).
// With `map`, lit is the texture itself and shade/deep/rim are multipliers on it (for the wall).
export function cel(lit, shade, { rim = null, hatch = 0.55, deep = null, map = null } = {}) {
  const key = [lit, shade, rim, hatch, deep, map?.uuid].join();
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshLambertMaterial({ color: map ? 0xffffff : lit, flatShading: true, map });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLit = { value: new THREE.Color(lit) };
    shader.uniforms.uShade = { value: new THREE.Color(shade) };
    shader.uniforms.uDeep = { value: new THREE.Color(deep ?? new THREE.Color(shade).multiplyScalar(0.72).getHex()) };
    shader.uniforms.uRim = { value: new THREE.Color(rim ?? shade) };
    shader.uniforms.uRimOn = { value: rim === null ? 0 : 1 };
    shader.uniforms.uHatch = { value: hatch };
    shader.uniforms.uInk = { value: new THREE.Color(INK) };
    shader.uniforms.uMap = { value: map ? 1 : 0 };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uDeep; uniform vec3 uRim; uniform float uRimOn; uniform float uHatch; uniform vec3 uInk; uniform float uMap;`)
      .replace("#include <opaque_fragment>", `
  // How much light reached this point, relative to the surface colour: about 1.6 in full sun,
  // about 0.55 in shadow (sky light only), lower where the sky light falls off underneath.
  float Y = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float L = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / max(Y, 1e-4);
  vec3 base = uMap > 0.5 ? diffuseColor.rgb : uLit;
  vec3 col = base;
  if (L < 0.95) {
    col = uMap > 0.5 ? base * (L < 0.42 ? uDeep : uShade) : (L < 0.42 ? uDeep : uShade);
    // Pen hatching in the shade: diagonal strokes that wobble and break up like a hand drew them.
    vec2 p = gl_FragCoord.xy;
    float wob = sin(p.y * 0.045 + p.x * 0.01) * 2.2 + sin(p.x * 0.11) * 0.8;
    float s = fract((p.x + p.y * 1.25 + wob) / 9.0);
    float gap = step(0.5, fract(sin(floor((p.x + p.y * 1.25 + wob) / 9.0) * 12.9898) * 43758.5453));
    float stroke = smoothstep(0.16, 0.06, abs(s - 0.5)) * mix(1.0, gap, 0.45);
    col = mix(col, mix(col, uInk, 0.55), stroke * uHatch * (L < 0.42 ? 1.0 : 0.6));
    // A rim of colour where the surface turns away from the eye on the shadow side.
    float facing = dot(normalize(normal), normalize(vViewPosition));
    if (uRimOn > 0.5 && facing < 0.38) col = uMap > 0.5 ? base * uRim : uRim;
  }
  gl_FragColor = vec4(col, diffuseColor.a);`);
  };
  m.customProgramCacheKey = () => key;
  cache.set(key, m);
  return m;
}

// A brush outline around a mesh: a back-facing ink hull, pushed out along smoothed normals by an
// amount that swells and thins with position, so the line reads as drawn rather than ruled.
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const hash = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.5453; return s - Math.floor(s); };
export function brush(geo, width = 0.022, swing = 0.65) {
  const g = mergeVertices(geo.clone().deleteAttribute("normal").deleteAttribute("uv") ?? geo, 1e-4);
  g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Smooth variation along the shape, plus a little grit.
    const v = 0.5 + 0.5 * Math.sin(x * 9.1 + y * 6.3) * Math.cos(z * 7.7 - y * 3.1);
    const w = width * (1 - swing / 2 + swing * v + 0.15 * (hash(x, y, z) - 0.5));
    pos.setXYZ(i, x + nor.getX(i) * w, y + nor.getY(i) * w, z + nor.getZ(i) * w);
  }
  return new THREE.Mesh(g, inkMat);
}

// A mesh with cel material and brush outline, casting and catching hard shadows.
export function part(geo, mat, { line = 0.022, swing = 0.65 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  if (line > 0) m.add(brush(geo, line, swing));
  return m;
}
