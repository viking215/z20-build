// Tower air coolers instead of the AIO (manual p. 13: up to 163 mm for AMD). Generic, no logos.
// Single tower: base on the CPU (socket centre, rules/geom.ts CPU — the pump's place), fin stack 50 × 125, one fan (120, smaller on a low
// cooler) on the front face blowing to the rear. Dual tower: sized as the PA120 SE (rules/geom.ts DUAL), two stacks in a row
// along x, a fan between them and optionally one on the front face, blowing to the rear fan (maker's Z20 image); the
// front fan's bottom at the RAM clearance from the panel over the modules' bottom edge; covers optional.
// Height comes from the panel; the shapes are an illustration.
import * as THREE from 'three';
import { modG, mm, V, spins, clr, type Pt } from '../core/world';
import { makeFan } from './fans';
import { COOLER_IHS as IHS, CPU, DUAL, coolerBox, dualBoxes, type Box, type DualState } from '../rules/geom';
import type { State } from '../config/state';

export const coolerG = modG('cooler');

const finMat = () => new THREE.MeshStandardMaterial({ color: 0xc8cacd, roughness: 0.4, metalness: 0.7, transparent: true, opacity: 0.85 });
const pipeMat = () => new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.8 });
/** Fans' yaw: π/2 takes air from the front (+x) and blows to the rear; −π/2 (rear fan on intake, State.airflow
 *  'rearIn') turns them round to blow forward, and the outer fan goes to the rear face, where that air comes in
 *  (owner, 21.12.2026; the dual tower's place: rules/geom.ts dualBoxes). */
let yaw = Math.PI / 2;
export function setCoolerForward(on: boolean): void {
  yaw = on ? -Math.PI / 2 : Math.PI / 2;
}
/** 120 fan on a stack face, axis along x, taking air from the front (+x) and blowing to the rear (see yaw). */
function coolFan(x: number, z: number, phase: number): void {
  const f = makeFan(0.53, { style: 'lw', blades: 7, sem: 'in', phase });
  f.g.rotation.y = yaw;
  f.g.position.copy(V(x, CPU.y, z));
  spins.push({ bl: f.bl, spd: 4, tag: coolerG });
  coolerG.add(f.g);
}

/** Single tower; returns where its fan cable leaves the frame (none without a fan), mm. */
export function buildCooler(h: number): Pt[] {
  clr(coolerG);
  const top = IHS + h, cx = CPU.x, cy = CPU.y;
  mm(cx - 20, cx + 20, cy - 20, cy + 20, IHS, IHS + 10, 0x9a9da3, coolerG); // base
  const pipe = pipeMat();
  for (const dy of [-30, -12, 12, 30]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, (top - IHS - 14) / 100, 10), pipe);
    c.rotation.x = Math.PI / 2;
    c.position.copy(V(cx, cy + dy, (IHS + 8 + top - 6) / 2));
    coolerG.add(c);
  }
  // Fin stack with a few visible fins.
  const fin = finMat();
  const z0 = IHS + 22;
  for (let z = z0; z < top - 1; z += 6) {
    const m = mm(cx - 25, cx + 25, cy - 62.5, cy + 62.5, z, z + 0.8, 0xc8cacd, coolerG);
    m.material = fin;
  }
  mm(cx - 25, cx + 25, cy - 62.5, cy + 62.5, top - 1.5, top, 0x2a2b2e, coolerG); // top cover
  // Fan: the largest common frame size (120 / 92 / 80 / 70 / 60 / 50 / 40 mm, per spec) that fits the fin stack's
  // height, centred on it, so a low cooler's fan stays under its top cover; none on a stack under 40 (cooler < 62).
  const size = [120, 92, 80, 70, 60, 50, 40].find((s) => s <= top - z0), zc = (z0 + top) / 2;
  if (!size) return [];
  const f = makeFan((size / 100 - 0.14) / 2, { style: 'lw', blades: 7, sem: 'in', phase: 0.33 });
  const fx = cx + (yaw < 0 ? -1 : 1) * (25 + 12.5); // on the face the air comes in at
  f.g.rotation.y = yaw;
  f.g.position.copy(V(fx, cy, zc));
  spins.push({ bl: f.bl, spd: 4, tag: coolerG });
  coolerG.add(f.g);
  // Its cable leaves the frame's top edge (inside the wall, a quarter of the size towards the board).
  return [[fx, cy + size / 2 - 1.6, zc - size / 4]];
}

/** Fin pitch drawn, mm (the real stacks have ~2 mm; every few fins shown). */
const PITCH = 5;

/**
 * Dual tower (rules/geom.ts DUAL, dualBoxes; PA120 SE blueprint): base, mounting bar and spring screw on the CPU, six
 * U heat pipes from the base into both stacks (side by side in the base, 18 apart across the fins), their ends 8 mm
 * over the top fin, fins with the thinner lowest part on each stack's outer face, the fan(s); with coolCap a dark
 * cover over each stack's pipe ends (the blueprint has none; the maker's Z20 image has them). Returns where the fan
 * cables leave the frames (top corner at the board side), mm.
 */
export function buildCooler2(s: DualState): Pt[] {
  clr(coolerG);
  const d = dualBoxes(s), D = DUAL, B = D.base, top = IHS + d.h, fin1 = top - D.cap, cx = CPU.x, cy = CPU.y;
  // Base, bar across it, knurled nut and screw head (blueprint, ±1).
  mm(cx - B.x / 2, cx + B.x / 2, cy - B.y / 2, cy + B.y / 2, IHS, IHS + B.h, 0x9a9da3, coolerG);
  mm(cx - D.bar.x / 2, cx + D.bar.x / 2, cy - D.bar.y / 2, cy + D.bar.y / 2, IHS + B.h, IHS + D.bar.h, 0x3a3b3f, coolerG);
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.5, metalness: 0.5 });
  for (const [r, z0, z1] of [[8, D.bar.h, D.bar.h + 4], [5, D.bar.h + 4, D.screw]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r / 100, r / 100, (z1 - z0) / 100, 20), dark);
    c.rotation.x = Math.PI / 2;
    c.position.copy(V(cx, cy, IHS + (z0 + z1) / 2));
    coolerG.add(c);
  }
  // Heat pipes: one U per pipe, its legs in the middle of each stack, up to the pipe ends.
  const pipe = pipeMat(), leg = D.stack / 2, xr = d.rear.x0 + leg, xf = d.front.x0 + leg, zb = IHS + D.pipeD / 2 + 1, end = top - D.pipeD / 2;
  for (let i = 0; i < D.pipes; i++) {
    const k = i - (D.pipes - 1) / 2, yb = cy + k * (D.pipeD + 0.6), ys = cy + k * D.pipeP;
    const pts: Pt[] = [
      [xr, ys, end], [xr, ys, IHS + 27], [xr + 4, (ys + yb) / 2, IHS + 9], [cx - B.x / 2, yb, zb],
      [cx + B.x / 2, yb, zb], [xf - 4, (ys + yb) / 2, IHS + 9], [xf, ys, IHS + 27], [xf, ys, end],
    ];
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'catmullrom', 0.2);
    coolerG.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 80, D.pipeD / 200, 8, false), pipe));
    if (!s.coolCap) for (const x of [xr, xf]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(D.pipeD / 200, 10, 6), pipe); // rounded pipe end
      cap.position.copy(V(x, ys, end));
      coolerG.add(cap);
    }
  }
  // Fins up to D.cap under the top: the lowest D.step of a stack is D.cut thinner on its outer face (rear face of the
  // rear stack, front face of the front one).
  const fin = finMat();
  const zs: number[] = [];
  for (let z = d.rear.z0; z < fin1 - 0.8 - PITCH / 2; z += PITCH) zs.push(z);
  zs.push(fin1 - 0.8); // the top fin
  for (const [b, out] of [[d.rear, -1], [d.front, 1]] as [Box, number][])
    for (const z of zs) {
      const low = z < b.z0 + D.step, x0 = low && out < 0 ? b.x0 + D.cut : b.x0, x1 = low && out > 0 ? b.x1 - D.cut : b.x1;
      mm(x0, x1, b.y0, b.y1, z, z + 0.8, 0xc8cacd, coolerG).material = fin;
    }
  // Covers over the pipe ends (rules/geom.ts dualBoxes caps), a lighter rim along their lower edge.
  if (s.coolCap)
    for (const c of d.caps) {
      mm(c.x0, c.x1, c.y0, c.y1, c.z0 + 1.2, c.z1, 0x2a2b2e, coolerG);
      mm(c.x0 + 0.4, c.x1 - 0.4, c.y0 + 0.4, c.y1 - 0.4, c.z0, c.z0 + 1.2, 0x55585e, coolerG);
    }
  // Fans, centred on their boxes; the cable leaves the frame at the top corner next to the board.
  const out: Pt[] = [];
  for (const [f, ph] of [[d.mid, 0.33], [d.fan, 0.45]] as [Box | null, number][]) {
    if (!f) continue;
    const xc = (f.x0 + f.x1) / 2;
    coolFan(xc, (f.z0 + f.z1) / 2, ph);
    out.push([xc, f.y1 - 4, f.z0 + 6]);
  }
  return out;
}

/** Where the air goes through the fins (for the particles), mm. */
export function coolerFlow(s: Pick<State, 'cooler' | 'coolerH'> & DualState): Box | null {
  if (s.cooler === 'aio') return null;
  if (s.cooler === 'air') {
    const b = coolerBox(s.coolerH), dx = s.airflow === 'rearIn' ? -DUAL.fanT : 0; // the fan on the rear face
    return { ...b, x0: b.x0 + dx, x1: b.x1 + dx, z0: IHS + 22 };
  }
  const d = dualBoxes(s), f = d.fan ?? d.front;
  return { x0: Math.min(d.rear.x0, f.x0), x1: Math.max(d.front.x1, f.x1), y0: d.mid.y0, y1: d.mid.y1, z0: d.rear.z0, z1: d.rear.z1 };
}

/** Point for the label above the cooler (h: its overall height above the CPU lid). */
export const coolerLabelAt = (h: number) => V(134, 230, IHS + h);
