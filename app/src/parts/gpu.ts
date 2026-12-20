// Graphics card in the model. Founders Edition cards use the FE model scaled to their L × H; the rest are
// drawn generically: shroud, fans underneath, power socket on the top edge (an assumption, 0.62 of the
// length). Red boxes: where the card runs into the bottom fans, the PSU or a drive (rules/gpuCheck).
// The support bracket (manual ch. 9) stands under the free end of the card.
import * as THREE from 'three';
import { modG, mm, spins, clr, V, schemeHex } from '../core/world';
import { makeFan } from './fans';
import { buildGpuFE, SOCK_FACE } from './gpuFE';
import { ORANGE, RED, zone } from './psu';
import { state } from '../config/state';
import { gpuById, type Gpu } from '../rules/gpus';
import { cardBox, supportBoxes, type Box } from '../rules/geom';

export type { Gpu };

let feG: THREE.Group;
const gGen = new THREE.Group();
/** Red overlap zones: the card (clashG) and other parts (partG). */
export const clashG = new THREE.Group();
export const partG = new THREE.Group();
/** Support bracket (rebuilt). */
const supG = new THREE.Group();
/** FE local frame: the 5070 FE model is built 242 × 112, placed at its card box. */
const FE_L = 242, FE_H = 112;

export function buildGpuGroups(): void {
  const gB = modG('gpu');
  feG = buildGpuFE(gB);
  gB.add(gGen, clashG, supG);
  modG('clash').add(partG);
}

export function curGpu(): Gpu {
  return gpuById(state.gpu);
}

/** Where the 12V-2x6 plug of the current card is, mm (socket face). */
export function socketAt(c: Gpu): [number, number, number] {
  const b = cardBox(c, state.slot);
  if (c.fe) return [1 + (c.L * 148) / FE_L, b.y1 - 20, b.z1 + SOCK_FACE];
  return [1 + c.L * 0.62, b.y1 - 9, b.z1 + 6];
}

function redZones(boxes: Box[], g: THREE.Group, col = RED): void {
  for (const o of boxes) {
    const p = 0.6; // a little proud of the faces so the zone shows
    const m = zone(o.x0 - p, o.x1 + p, o.y0 - p, o.y1 + p, o.z0 - p, o.z1 + p, col, g);
    const mt = m.material as THREE.MeshStandardMaterial;
    mt.opacity = 0.55;
    mt.emissive = new THREE.Color(col);
    mt.emissiveIntensity = 0.5;
  }
}

/** Draw the card. glassBad: the plug zone hits the glass. clashes / parts: overlap boxes to show red; warns: orange
 *  (overlaps from the model's unmeasured sizes, rules/geom.ts WARN_HITS). */
export function buildGpu(c: Gpu, glassBad: boolean, clashes: Box[], parts: Box[], warns: Box[] = []): void {
  clr(gGen);
  clr(clashG);
  clr(partG);
  const b = cardBox(c, state.slot);
  feG.visible = !!c.fe;
  if (c.fe) {
    const sx = c.L / FE_L, sz = (c.H - 8) / FE_H;
    feG.scale.set(sx, 1, sz);
    feG.position.copy(V((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2));
    // Keep the rotors as on the 5070 FE: undo the extra stretch inside each fan group. The 12V-2x6 socket keeps
    // its real size on every card, its face SOCK_FACE over the card box (socketAt), so the plug seats the same.
    const rx = sx, rz = sz / ((FE_H - 8) / FE_H), k = Math.min(rx, rz);
    feG.children.forEach((o) => {
      if (o.userData.fan) o.scale.set(k / rx, k / rz, 1);
      if (o.userData.realSize) {
        o.scale.set(1 / sx, 1, 1 / sz);
        o.position.z = FE_H / 200 + SOCK_FACE / 100 / sz;
      }
    });
  } else {
    const x0 = b.x0, x1 = b.x1, yb = b.y0, yt = b.y1, zb = b.z0, zt = b.z1, col = c.col || 0x2c2e33;
    mm(x0, x1 - 2, yt - 3, yt, zb, zt - 1, 0x1b1c1f, gGen); // backplate
    mm(x0, x1 - 6, yt - 4.6, yt - 3, zb, zt - 3, 0x1f3a2a, gGen); // PCB
    mm(x0, x1, yb, yt - 4.6, zb, zt, col, gGen); // shroud
    mm(x0, x1, yb + 3, yb + 5, zt, zt + 0.6, 0x6a6d75, gGen);
    // Fans in the shroud: face flush with its underside, rotor in a 12 mm pocket (assumption), shallower on a
    // thin custom card (1 mm of shroud left above it).
    const n = c.fans, d = Math.min(c.H - 20, (c.L - 20) / n - 6, 100), dep = Math.min(12, c.T - 4.6 - 1);
    for (let i = 0; d > 0 && dep > 0 && i < n; i++) {
      const f = makeFan(d / 200, { style: 'plain', blades: 9, depth: dep / 100, grille: false, cut: true });
      f.g.rotation.x = Math.PI / 2;
      f.g.position.copy(V(x0 + 10 + ((c.L - 20) * (i + 0.5)) / n, yb, (zb + zt) / 2));
      gGen.add(f.g);
      spins.push({ bl: f.bl, spd: 6, tag: gGen });
    }
    const xp = x0 + c.L * 0.62;
    mm(xp - 9, xp + 9, yt - 14, yt - 4, zt, zt + 6, 0x0c0c0d, gGen);
    zone(xp - 9, xp + 9, yt - 14, yt - 4, zt + 6, zt + c.need, glassBad ? RED : ORANGE, gGen);
  }
  redZones(clashes, clashG);
  redZones(parts, partG);
  redZones(warns, partG, ORANGE);
  buildSupport(c);
}

function buildSupport(c: Gpu): void {
  clr(supG);
  if (state.gpuSup === 'none') return;
  // Bracket M, lever N, pad O, thumbscrew and the two screws A (rules/geom.ts SUP, supportBoxes: sizes, sources).
  const b = supportBoxes(c, state.slot, state.gpuSup === 'low'), k = 0x2a2b2e, w = (v: number) => v / 100;
  const steel = new THREE.MeshStandardMaterial({ color: schemeHex('accent', k), roughness: 0.55, metalness: 0.35 });
  const plate = (pts: [number, number][], holes: [number, number][][], depth: number) => {
    const sh = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
    for (const hl of holes) sh.holes.push(new THREE.Path(hl.map(([u, v]) => new THREE.Vector2(u, v))));
    return new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), steel);
  };
  const ring = (u: number, v: number, r: number, f: (q: [number, number]) => [number, number]) =>
    Array.from({ length: 24 }, (_, i): [number, number] => f([u + r * Math.cos((Math.PI * i) / 12), v + r * Math.sin((Math.PI * i) / 12)]));
  // Slotted plate across x (shape in z, y; extruded back from its front face), the slot with round ends.
  const { post: p, slot: sl } = b, r = (sl.z1 - sl.z0) / 2, zc = (sl.z0 + sl.z1) / 2, arc: [number, number][] = [];
  for (let i = 0; i <= 8; i++) arc.push([zc + r * Math.cos((Math.PI * i) / 8), sl.y1 - r + r * Math.sin((Math.PI * i) / 8)]);
  for (let i = 8; i <= 16; i++) arc.push([zc + r * Math.cos((Math.PI * i) / 8), sl.y0 + r + r * Math.sin((Math.PI * i) / 8)]);
  const toZY = ([z, y]: [number, number]): [number, number] => [w(z) - 0.93, w(y) + 0.15];
  const pm = plate([[p.z0, p.y0], [p.z1, p.y0], [p.z1, p.y1], [p.z0, p.y1]].map((q) => toZY(q as [number, number])), [arc.map(toZY)], w(p.x1 - p.x0));
  pm.rotation.y = -Math.PI / 2; // local (u, v, w) → world (−w, v, u)
  pm.position.set(w(p.x1) - 1.85, 0, 0);
  // Wing at the glass, its top falling to the rear edge (shape in x, y; extruded towards the glass).
  const g = b.wing, toXY = ([x, y]: [number, number]): [number, number] => [w(x) - 1.85, w(y) + 0.15];
  const wm = plate(([[g.x0, g.y0], [g.x1, g.y0], [g.x1, g.y1], [g.x0, b.wingTop]] as [number, number][]).map(toXY), [], w(g.z1 - g.z0));
  wm.position.z = w(g.z0) - 0.93;
  // Foot with the two holes (shape in x, −z; extruded up), 0.2 round the shanks (assumption).
  const f = b.base, { head: hD, headH, r: sr } = b.screw, toXZ = ([x, z]: [number, number]): [number, number] => [w(x) - 1.85, 0.93 - w(z)];
  const fm = plate(([[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]] as [number, number][]).map(toXZ), b.holes.map(([x, z]) => ring(x, z, sr + 0.2, toXZ)), w(f.y1 - f.y0));
  fm.rotation.x = -Math.PI / 2; // local (u, v, w) → world (u, w, −v)
  fm.position.y = w(f.y0) + 0.15;
  supG.add(pm, wm, fm);
  // Lever N: tab and the bar bent back over it as boxes, then the bar slanted in plan and pad O on its end.
  for (const q of [b.tab, b.root]) mm(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, k, supG);
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9, metalness: 0.05 });
  for (const [q, mat] of [[b.arm, steel], [b.pad, black]] as const) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w(q.l1 - q.l0), w(q.y1 - q.y0), w(2 * q.hw)), mat), l = (q.l0 + q.l1) / 2;
    bar.rotation.y = Math.atan2(-q.uz, q.ux); // local +x along the bar
    bar.position.copy(V(q.x + q.ux * l, (q.y0 + q.y1) / 2, q.z + q.uz * l));
    supG.add(bar);
  }
  // Thumbscrew head on the plate's front face; screws A: pan heads under the floor, shanks up through the foot.
  const metal = new THREE.MeshStandardMaterial({ color: 0xa9acb2, roughness: 0.35, metalness: 0.6, emissive: 0x3c3f44 });
  const h = b.head, ts = new THREE.Mesh(new THREE.CylinderGeometry(w(h.y1 - h.y0) / 2, w(h.y1 - h.y0) / 2, w(h.x1 - h.x0), 24), metal);
  ts.rotation.z = Math.PI / 2;
  ts.position.copy(V((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, (h.z0 + h.z1) / 2));
  supG.add(ts);
  const tip = f.y1 + 0.5; // shank 0.5 past the foot (as fanSet.ts, assumption)
  for (const [x, z] of b.holes) {
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(w(hD / 2), w(hD / 2), w(headH), 20), metal), sk = new THREE.Mesh(new THREE.CylinderGeometry(w(sr), w(sr), w(tip), 12), metal);
    hd.position.copy(V(x, -headH / 2, z));
    sk.position.copy(V(x, tip / 2, z));
    supG.add(hd, sk);
  }
}
