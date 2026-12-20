// Scene, camera, shared materials and the mm-based helpers.
// Case coordinates in mm: x from the outer face of the rear wall (0) to the front (370),
// y from the outer floor (0) up (295), z from the outer face of the right mesh panel (0) to the glass (186).
// three.js: 1 unit = 100 mm, X = x/100 - 1.85, Y = y/100 + 0.15, Z = z/100 - 0.93.
import * as THREE from 'three';
import type { CaseColor } from '../config/state';

export const wrap = document.getElementById('w3d') as HTMLDivElement;
export const cv = document.getElementById('cv3d') as HTMLCanvasElement;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);

export const cam = {
  target: new THREE.Vector3(0, 1.55, 0),
  radius: 6.8,
  theta: 0.95,
  phi: 1.12,
  auto: !reduce,
};
export function camUpd(): void {
  const { target: t, radius: r, theta, phi } = cam;
  camera.position.set(t.x + r * Math.sin(phi) * Math.cos(theta), t.y + r * Math.cos(phi), t.z + r * Math.sin(phi) * Math.sin(theta));
  camera.lookAt(t);
}

scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const d1 = new THREE.DirectionalLight(0xffffff, 0.75);
d1.position.set(4, 7, 3);
scene.add(d1);
const d2 = new THREE.DirectionalLight(0xffffff, 0.25);
d2.position.set(-4, 2, -3);
scene.add(d2);

/** Matte standard material; opacity makes it transparent. */
export function M(c: number, o?: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.05, transparent: o !== undefined, opacity: o === undefined ? 1 : o });
}

/**
 * Case colour versions. The model is drawn black (the owner's case); the other versions recolour two sets of parts:
 *  body   — shell, mesh panel, rear wall, glass frame's posts / gussets / rim, baffle, top bracket;
 *  accent — tray, bay rails, PCI fixing strip, retention plate and slot covers, GPU support, handle, feet;
 *  print  — the border and the squares printed on the glass (black on the black and the orange case, white on the
 *           pink one: the maker's product pictures, jonsbo.com Z20 Black / Orange-Black / Pink-White; the glass
 *           itself is clear in all three). Some of the squares are printed in the accent colour (parts/shell.ts);
 *  screw  — the panels' thumb screws: black on the black and the orange case, light on the pink one (same
 *           pictures);
 *  strap  — the Velcro cable straps: black on the black and the orange case (the maker's mesh-side render of the
 *           orange one; owner), white on the pink one (owner).
 * Sources: black and orange — the maker's straight mesh-side and glass-side renders (owner's images: tray, rails,
 * strip, support, handle and feet orange; shell, posts, gussets and baffle black); white and pink — the maker's rear
 * render (owner's image: wall white, plate, covers and feet pink, the tray pink through the mesh). Not shown in
 * those images and assumed by analogy: the top bracket's colour in both, the plate and covers in the orange one, the
 * handle in the pink one. The colours are the renders' lit surfaces toned down for the scene's light (by eye). PSU
 * brackets, the glass's printed border and the C14 inlet keep their colours.
 */
type Role = 'body' | 'accent' | 'print' | 'screw' | 'strap';
const SCHEMES: Record<CaseColor, Record<Role, number | null>> = {
  black: { body: null, accent: null, print: null, screw: null, strap: null },
  orange: { body: null, accent: 0xee8f38, print: null, screw: null, strap: null },
  pink: { body: 0xe6e5ea, accent: 0xea9ab2, print: 0xf1f0f3, screw: 0xd2d3d8, strap: 0xf4f4f6 },
};
/** The black the body textures are painted with (parts/shell.ts, parts/chassis/rear.ts COL). */
const PAINT = 0x2b2c2f;
const schemeMats: [THREE.MeshStandardMaterial, Role, number][] = [];
interface Painted { role: Role; paint: number; src: ImageData | null; texs: THREE.Texture[] }
const schemeCanvases = new Map<HTMLCanvasElement, Painted>();
let scheme: CaseColor = 'black';
/** Colour of a part of the role whose black-version colour is c. */
export const schemeHex = (role: Role, c: number): number => SCHEMES[scheme][role] ?? c;
/** Registers a material of a recoloured part; it keeps its own colour in the black version. */
export function tint<T extends THREE.MeshStandardMaterial>(role: Role, m: T): T {
  schemeMats.push([m, role, m.color.getHex()]);
  m.color.setHex(schemeHex(role, m.color.getHex()));
  return m;
}
/** Registers a painted texture of a recoloured part (its canvas is painted in the black version, on paint). */
export function tintTex<T extends THREE.Texture>(role: Role, c: HTMLCanvasElement, t: T, paint = PAINT): T {
  const e = schemeCanvases.get(c) ?? { role, paint, src: null, texs: [] };
  schemeCanvases.set(c, e);
  e.texs.push(t);
  if (SCHEMES[scheme][role] !== null) repaint(c, e);
  return t;
}
/** Shifts the canvas's own (black-version) pixels by the difference between the version's colour and its paint, so the
 *  painted details keep their offset from the sheet's colour (clipped at white). The original is kept from the
 *  first recolouring on. */
function repaint(c: HTMLCanvasElement, e: Painted): void {
  const g = c.getContext('2d') as CanvasRenderingContext2D, to = SCHEMES[scheme][e.role];
  if (!e.src) {
    if (to === null) return; // still as painted
    e.src = g.getImageData(0, 0, c.width, c.height);
  }
  const out = new ImageData(new Uint8ClampedArray(e.src.data), c.width, c.height), d = out.data;
  if (to !== null) {
    const p = e.paint, dr = (to >> 16) - (p >> 16), dg = ((to >> 8) & 255) - ((p >> 8) & 255), db = (to & 255) - (p & 255);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      d[i] += dr; // Uint8ClampedArray clips
      d[i + 1] += dg;
      d[i + 2] += db;
    }
  }
  g.putImageData(out, 0, 0);
  for (const t of e.texs) t.needsUpdate = true;
}
export function setCaseColor(v: CaseColor): void {
  if (v === scheme) return;
  scheme = v;
  for (const [m, role, c] of schemeMats) m.color.setHex(schemeHex(role, c));
  for (const [c, e] of schemeCanvases) repaint(c, e);
}

/** Module groups: each checkbox with data-mod="name" toggles modG(name). */
export const MODS: Record<string, THREE.Group> = {};
export function modG(n: string): THREE.Group {
  if (!MODS[n]) {
    MODS[n] = new THREE.Group();
    scene.add(MODS[n]);
  }
  return MODS[n];
}

export function box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, parent: THREE.Object3D): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

/** Box by its bounds in case mm. */
export function mm(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number, parent: THREE.Object3D): THREE.Mesh {
  return box((x1 - x0) / 100, (y1 - y0) / 100, (z1 - z0) / 100, c, (x0 + x1) / 200 - 1.85, (y0 + y1) / 200 + 0.15, (z0 + z1) / 200 - 0.93, parent);
}

/** Point in case mm. */
export function V(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x / 100 - 1.85, y / 100 + 0.15, z / 100 - 0.93);
}

/** Back to case mm. */
export function toMm(v: THREE.Vector3): [number, number, number] {
  return [(v.x + 1.85) * 100, (v.y - 0.15) * 100, (v.z + 0.93) * 100];
}

export type Pt = [number, number, number];

/** Spinning rotors; tag = group that owns them (removed when that group is rebuilt). */
export interface Spin {
  bl: THREE.Object3D;
  spd: number;
  tag?: THREE.Object3D;
}
export const spins: Spin[] = [];

/** ARGB elements, hue cycles in updRGB. */
export interface Glow {
  mat: THREE.Material & { color: THREE.Color };
  phase: number;
  dh: number;
  s?: number;
  l?: number;
}
export const rgbRings: Glow[] = [];
export function updRGB(T: number): void {
  for (const q of rgbRings) q.mat.color.setHSL((T * 0.1 + q.phase + q.dh) % 1, q.s === undefined ? 0.85 : q.s, q.l || 0.62);
}

/** Remove all children of a rebuilt group with their rotors and glow rings, and free their GPU buffers
 *  (a removed mesh keeps its buffers until its geometry is disposed). A shared material that is still in
 *  use elsewhere is simply set up again on the next frame. */
export function clr(g: THREE.Object3D): void {
  const mats = new Set<THREE.Material>();
  while (g.children.length) {
    const c = g.children[0];
    g.remove(c);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) for (const x of Array.isArray(m.material) ? m.material : [m.material]) mats.add(x);
    });
  }
  for (const x of mats) x.dispose();
  for (let i = rgbRings.length - 1; i >= 0; i--) if (mats.has(rgbRings[i].mat)) rgbRings.splice(i, 1);
  for (let i = spins.length - 1; i >= 0; i--) if (spins[i].tag === g) spins.splice(i, 1);
}

export function canvas2d(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d') as CanvasRenderingContext2D];
}
