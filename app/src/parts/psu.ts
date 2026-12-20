// PSU. Own layouts: Thermaltake Toughpower SFX 750 W on the floor at the front, 125 × 63.5 × 103.8;
// A = modular sockets to the glass (as built, measured), B = sockets to the mesh (not recalculated after measuring).
// Stock mounts from the Z20 manual (3.A, 3.B, 1.3): ATX or SFX vertically on bracket A at P1–P4 (SFX via adapter S),
// SFX on the side of the bay rails. Geometry, holes, screws and cable zone: rules/psuMount.ts (sources there).
import * as THREE from 'three';
import { modG, mm, M, V, spins, clr } from '../core/world';
import { makeFan } from './fans';
import { state } from '../config/state';
import {
  psuGeom, psuCableZone, psuHoles, psuSockets, psuFanFace, acInlet, inletEars, psuScrews, bracketA, adapterS,
  type Plate, type Screw, type Stud,
} from '../rules/psuMount';

export { psuGeom, type PsuGeom } from '../rules/psuMount';
export const ORANGE = 0xf5a524, RED = 0xe24b4a;

/** Group for the stock-mount PSU block, rebuilt on every change. */
export const PSG = modG('psuS');
/** Bracket A and adapter S (removable case parts, their own checkbox), rebuilt with the block. */
export const BRG = modG('psuBr');

export function buildOwnPsu(): void {
  const a = modG('psuA');
  mm(294.5, 358, 2, 127, 32, 135.8, 0x888780, a); // body, measured position
  // Fans: face flush with the block, rotor in a 15 mm well behind it (SFX fan thickness, assumption).
  const f5 = makeFan(0.4, { style: 'plain', blades: 9, depth: 0.15, cut: true });
  f5.g.rotation.y = -Math.PI / 2;
  f5.g.position.set(1.095, 0.795, -0.091);
  spins.push({ bl: f5.bl, spd: 3 });
  // A: side plates, modular sockets toward the glass, AC inlet.
  mm(298.5, 354.5, 6, 123, 31, 32, 0x2a2a2c, a);
  mm(298.5, 354.5, 6, 123, 135.8, 136.8, 0x1c1c1e, a);
  const sockA: [number, number, number, number][] = [
    [321.2, 331.2, 50, 90], [321.2, 331.2, 93, 115], [321.2, 331.2, 14, 29], [321.2, 331.2, 31, 45],
    [335, 345, 33, 47], [335, 345, 55, 69], [335, 345, 77, 91], [335, 345, 97, 115], [335, 345, 14, 29],
  ];
  for (const s of sockA) mm(s[0], s[1], s[2], s[3], 136.8, 138.8, 0x0c0c0d, a);
  mm(328.5, 350.5, 88, 114, 28, 31, 0x0c0c0d, a);
  mm(344.5, 354.5, 72, 84, 29, 31, 0x0c0c0d, a);

  const b = modG('psuB');
  mm(284, 347.5, 2, 127, 46, 149.8, 0x888780, b);
  mm(288, 343.5, 6, 123, 45, 46, 0x1c1c1e, b);
  mm(288, 343.5, 6, 123, 149.8, 150.8, 0x2a2a2c, b);
  const sockB: [number, number, number, number][] = [
    [303.2, 313.2, 39, 79], [303.2, 313.2, 14, 36], [303.2, 313.2, 100, 115], [303.2, 313.2, 84, 98],
    [317, 327, 82, 96], [317, 327, 60, 74], [317, 327, 38, 52], [317, 327, 14, 32], [317, 327, 100, 115],
  ];
  for (const s of sockB) mm(s[0], s[1], s[2], s[3], 43, 45, 0x0c0c0d, b);
  mm(318.5, 340.5, 18, 44, 150.8, 153.8, 0x0c0c0d, b);
  mm(334.5, 344.5, 48, 60, 150.8, 152.8, 0x0c0c0d, b);

  a.add(f5.g);
  const f5b = makeFan(0.4, { style: 'plain', blades: 9, depth: 0.15, cut: true });
  f5b.g.rotation.y = -Math.PI / 2;
  f5b.g.position.set(0.99, 0.795, 0.049);
  spins.push({ bl: f5b.bl, spd: 3 });
  b.add(f5b.g);
  modG('psu');
}

/** Orange cable zone (also what the card and the drives are checked against). */
function zone(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number, g: THREE.Object3D): THREE.Mesh {
  const m = mm(x0, x1, y0, y1, z0, z1, c, g);
  m.material = M(c, 0.28);
  (m.material as THREE.Material).depthWrite = false;
  return m;
}
export { zone };

const k = 0.01; // mm → three units
const BR_C = 0x46474c, S_C = 0x5c5d62, SCREW_C = 0x8a8c90, DARK = 0x0c0c0d;

/** Sheet part from the rules as an extruded shape: plate coordinates (x, z) for axis y, (x, y) for z, (z, y) for x;
 *  extruded along the normal from p.at. */
function sheet(p: Plate, c: number, g: THREE.Object3D): THREE.Mesh {
  const sh = new THREE.Shape(p.outline.map(([a, b]) => new THREE.Vector2(a * k, b * k)));
  for (const cut of p.cuts) sh.holes.push(new THREE.Path(cut.map(([a, b]) => new THREE.Vector2(a * k, b * k))));
  for (const h of p.holes) {
    const q = new THREE.Path();
    q.absarc(h.c[0] * k, h.c[1] * k, (h.d / 2) * k, 0, Math.PI * 2, true);
    sh.holes.push(q);
  }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: p.t * k, bevelEnabled: false, curveSegments: 12 }), M(c));
  if (p.axis === 'z') m.position.copy(V(0, 0, p.at));
  else if (p.axis === 'y') {
    m.rotation.x = Math.PI / 2; // (a, b, n) → (a, −n, b)
    m.position.copy(V(0, p.at + p.t, 0));
  } else {
    m.rotation.y = -Math.PI / 2; // (a, b, n) → (−n, b, a)
    m.position.copy(V(p.at + p.t, 0, 0));
  }
  m.name = p.n;
  g.add(m);
  return m;
}

/** Cylinder along a case axis between two coordinates on it, radii at both ends. */
function cyl(axis: 'x' | 'y' | 'z', at: [number, number, number], a0: number, a1: number, r0: number, r1: number, c: number, g: THREE.Object3D): THREE.Mesh {
  // CylinderGeometry runs along +y from its bottom (radiusBottom) to its top (radiusTop).
  const lo = Math.min(a0, a1), hi = Math.max(a0, a1), rLo = a0 < a1 ? r0 : r1, rHi = a0 < a1 ? r1 : r0;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rHi * k, rLo * k, (hi - lo) * k, 20), M(c));
  const p: [number, number, number] = [...at];
  p[axis === 'x' ? 0 : axis === 'y' ? 1 : 2] = (lo + hi) / 2;
  m.position.copy(V(p[0], p[1], p[2]));
  if (axis === 'x') m.rotation.z = -Math.PI / 2; // +y → +x
  if (axis === 'z') m.rotation.x = Math.PI / 2; // +y → +z
  g.add(m);
  return m;
}
const AX = { x: 0, y: 1, z: 2 } as const;

/** Screw: pan head outside the part (countersunk: a cone in the sheet), shank into it. */
function screw(s: Screw, g: THREE.Object3D): void {
  const a = s.c[AX[s.axis]];
  if (s.hh > 0) cyl(s.axis, s.c, a - s.dir * s.hh, a, s.head / 2, s.head / 2, SCREW_C, g);
  else cyl(s.axis, s.c, a, a + s.dir * 1.2, s.head / 2, s.d / 2, SCREW_C, g);
  cyl(s.axis, s.c, a, a + s.dir * s.len, s.d / 2, s.d / 2, SCREW_C, g);
}

/** Bracket A's stud: collar in the rail's lobe, neck and cross head on the mesh side. */
function stud(s: Stud, g: THREE.Object3D): void {
  const at: [number, number, number] = [s.x, s.y, 0];
  cyl('z', at, s.collar[0], s.collar[1], s.collarD / 2, s.collarD / 2, BR_C, g);
  cyl('z', at, s.neck[0], s.neck[1], s.neckD / 2, s.neckD / 2, BR_C, g);
  cyl('z', at, s.head[0], s.head[1], s.headD / 2, s.headD / 2, BR_C, g);
  // Cross recess on the head's mesh face, drawn as two dark bars just proud of it.
  const h = s.headD * 0.3, w = 0.35, z0 = s.head[0] - 0.05;
  mm(s.x - h, s.x + h, s.y - w, s.y + w, z0, z0 + 0.3, DARK, g);
  mm(s.x - w, s.x + w, s.y - h, s.y + h, z0, z0 + 0.3, DARK, g);
}

/** Bracket A (and adapter S for the SFX) with their studs and locking screws. */
function buildBracket(): void {
  const a = bracketA(state.pos);
  for (const p of a.plates) sheet(p, BR_C, BRG);
  for (const s of a.studs) stud(s, BRG);
  for (const s of a.lockScrews) screw(s, BRG);
  // Rings round the glass tab's holes (pressed nuts as drawn in 5.S / 8.A.4s), on its glass side.
  const tab = a.plates[3];
  for (const h of a.tabHoles) {
    const r = new THREE.Shape();
    r.absarc(0, 0, 2.6 * k, 0, Math.PI * 2, false);
    const q = new THREE.Path();
    q.absarc(0, 0, 1.6 * k, 0, Math.PI * 2, true);
    r.holes.push(q);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(r, { depth: 0.8 * k, bevelEnabled: false, curveSegments: 16 }), M(SCREW_C));
    m.position.copy(V(h[0], h[1], tab.at + tab.t));
    BRG.add(m);
  }
  if (state.psu === 'SFXV') for (const p of adapterS(state.pos).plates) sheet(p, S_C, BRG);
}

/** Rebuild the stock-mount PSU: block, its holes, AC inlet, fan on the chosen side, sockets, the orange cable zone;
 *  bracket A and adapter S for the vertical mounts, the rail screws for the side mount. */
export function buildStockPsu(): void {
  clr(PSG);
  clr(BRG);
  if (state.psu === 'A' || state.psu === 'B') return;
  const g = psuGeom(state), body = 0x888780, fan = psuFanFace(state);
  // Solid block; the fan's opening is cut into its face by the fan itself (fans.ts, cut): the rotor sits in a well
  // inside the housing (25 mm ATX / 15 mm SFX fan, assumption), the grille flush with the face, so nothing sticks
  // out of the block's box. One group: check/clash.ts takes it as one solid box.
  const bg = new THREE.Group();
  bg.name = 'psuBody';
  PSG.add(bg);
  mm(g.x0, g.x1, g.y0, g.y1, g.z0, g.z1, body, bg).name = 'psuBlock';
  // Threaded holes on the rear face: dark dots just proud of it (inside the bracket's / rails' holes).
  for (const h of psuHoles(state)) {
    if (g.down) cyl('y', h, h[1], h[1] + 0.15, 1.75, 1.75, DARK, PSG);
    else cyl('z', h, h[2] - 0.15, h[2], 1.75, 1.75, DARK, PSG);
  }
  // AC inlet on the rear face (in the windows of A and S, or in the gap between the rails), and the ATX's C14 flange
  // screws beside it. On the vertical mounts a decal in the face (its top face on it, drawn over it), so where A covers
  // it (the ATX turned to the board) nothing reaches into the plate; on the side mount 0.3 proud into the rail gap.
  const i = acInlet(state), decal = (m: THREE.Mesh) => {
    const q = m.material as THREE.MeshStandardMaterial;
    q.polygonOffset = true;
    q.polygonOffsetFactor = q.polygonOffsetUnits = -2;
  };
  if (g.down) decal(mm(i.x0, i.x1, i.y1 - 0.05, i.y1, i.z0, i.z1, 0x18181a, PSG));
  else mm(i.x0, i.x1, i.y0, i.y1, i.z0 - 0.3, i.z0, 0x18181a, PSG);
  for (const e of inletEars(state)) decal(cyl('y', e, e[1] - 0.05, e[1], 1.6, 1.6, SCREW_C, PSG));
  // Fan: 'out' faces the front wall, 'in' the case interior; local +z outward, its face on the block's face.
  const f = makeFan(fan.r / 100, { style: 'plain', blades: 9, depth: state.psu === 'ATX' ? 0.25 : 0.15, cut: true });
  f.g.rotation.y = fan.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  f.g.position.copy(V(fan.x, fan.y, fan.z));
  PSG.add(f.g);
  spins.push({ bl: f.bl, spd: 3, tag: PSG });
  for (const b of psuSockets(state)) mm(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, DARK, PSG);
  const z = psuCableZone(state);
  zone(z.x0, z.x1, z.y0, z.y1, z.z0, z.z1, ORANGE, PSG);
  if (g.down) buildBracket();
  // Screws into the block go with it; bracket A → adapter S screws (pan heads on A for the SFX) with the bracket. The
  // screws through A in groups named 'aScrew': check/clash.ts tells a clash they alone make.
  for (const s of psuScrews(state)) {
    const viaA = s.axis === 'y' && s.hh > 0, sg = new THREE.Group();
    sg.name = viaA ? 'aScrew' : 'screw';
    (state.psu === 'SFXV' && viaA ? BRG : PSG).add(sg);
    screw(s, sg);
  }
}
