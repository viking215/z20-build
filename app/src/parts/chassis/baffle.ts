// Internal baffle (manual 1.2 "Remove Internal Baffle", put back in 11.2 / 11.3): a steel plate at the front on the
// glass side, floor to top, in front of the PSU bay; it hides the front of the PSU and the cables behind the glass.
// Three countersunk screws at the top (R1, R2, L1 below) and one in its foot at the floor. Own module 'baffle'
// (removable); the floor tab the foot screws into is fixed steel ('frame').
// Sources, case mm, ±1 mm unless noted:
// - fig 11.6 (baffle installed): camera solved from 8 known points (three glass screw holes, front-panel and
//   top-grid holes, power button; rms 1 mm), plane rectified at z 182 (12–16 px/mm);
// - figs 1.2 and 11.2 (baffle pulled off along its screw axes): plate homography fitted to its 10 holes as
//   measured in 11.6 (residuals ≤ 0.3 mm), outline mapped back to case mm. The three drawings agree within ±1 mm.
import * as THREE from 'three';
import { modG, M, tint, clr } from '../../core/world';
import { BAFFLE_Z, BAFFLE_T as T, FLOOR_TAB, TOP_PLATE, BOSS as GLASS_BOSS, STUD, THREAD_D, COL_R, COL_L, ROWS_R, ROWS_L, FOOT } from '../../rules/baffle';
import { glassStud } from './stud';
import { FIXED_TAB, FRONT_TAB } from '../../rules/topMount';

const STEEL = 0x2b2c2f;
const u = (v: number) => v / 100;

// Plate's mesh-side face BAFFLE_Z = 182.3 (rules/baffle.ts): glass-side face flush with the frame (owner, 21.12.2026:
// the glass is not recessed, it lies on the frame and the baffle); in 11.6 rectified at z 182 the boss hole is
// concentric with the glass screw within 0.4 mm (z ≈ 182 ±1, consistent). Sheet 1 mm (assumption, as the other sheets).

type C3 = [number, number, number];
type P2 = [number, number];

/** Outline [x, y, corner radius], counter-clockwise seen from the glass (1.2, 11.2, 11.6; radii as drawn, ±1).
 *  Wide upper part x 311.5…367.5; at y 99…111 the rear edge steps forward to x 332.6 along a 30° line; at the
 *  bottom a foot (x 322.5…339) with the screw and a notch round the lower glass screw boss (357.1, 12.9).
 *  Measured: rear edge 310.2…312.3, front edge 367.1…368.6, top 293.5…294.4, foot bottom 3.6…4.3. Front edge and
 *  top kept 0.5 mm inside the shell (inner faces x 368, y 293); the top front corner follows its R6 corner. */
const OUTLINE: C3[] = [
  [322.5, 4, 2],
  [339, 4, 0.5],
  [339, 12.7, 0.5],
  [348.8, 12.7, 1],
  [354, 17.8, 1.5],
  [367.5, 17.8, 1],
  [367.5, 292.5, 5.5],
  [311.5, 292.5, 1],
  [311.5, 111, 4],
  [332.6, 98.9, 4],
  [332.6, 28.5, 2],
  [322.5, 19, 1.5],
];

// Countersunk holes and the foot screw: rules/baffle.ts COL_R, COL_L, ROWS_R, ROWS_L, FOOT. R1, R2 and L1 take the
// top screws in 1.2, where bracket A is at P1; the rows under R1 are its P1…P4 (owner), a pair in its row.
/** Countersink at the glass face / through hole, mm (drawn rings 8.2–8.3 and 4.5–5, ±1). */
const CSK_D = 8, HOLE_D = 4;
/** Clearance for the upper glass screw boss: Ø12.5 (1.2, 11.2: 13.1–13.4 to the outer edge of the drawn line),
 *  on the glass screw axis (shell.ts; measured 356.9…357.0, 281.2…281.3). */
const BOSS: P2 = [357.1, 281.2], BOSS_D = 12.5;

/** Closed outline with each corner [x, y, r] rounded by an arc of radius r. */
function rounded(c: C3[]): P2[] {
  const out: P2[] = [];
  c.forEach(([x, y, r], i) => {
    const [px, py] = c[(i + c.length - 1) % c.length], [nx, ny] = c[(i + 1) % c.length];
    const la = Math.hypot(px - x, py - y), lb = Math.hypot(nx - x, ny - y);
    const ax = (px - x) / la, ay = (py - y) / la, bx = (nx - x) / lb, by = (ny - y) / lb;
    const th = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by)));
    if (!r || th > Math.PI - 1e-6) return void out.push([x, y]);
    const d = r / Math.tan(th / 2), h = r / Math.sin(th / 2), bl = Math.hypot(ax + bx, ay + by);
    const cx = x + ((ax + bx) / bl) * h, cy = y + ((ay + by) / bl) * h;
    const a0 = Math.atan2(y + ay * d - cy, x + ax * d - cx);
    let da = Math.atan2(y + by * d - cy, x + bx * d - cx) - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 16)));
    for (let k = 0; k <= n; k++) out.push([cx + r * Math.cos(a0 + (da * k) / n), cy + r * Math.sin(a0 + (da * k) / n)]);
  });
  return out;
}
function circle(cx: number, cy: number, d: number): THREE.Path {
  const p = new THREE.Path();
  p.absarc(u(cx), u(cy), u(d / 2), 0, Math.PI * 2, true);
  return p;
}
/** Flat sheet in the x-y plane (case mm), its mesh-side face at z0. */
function sheet(outline: P2[], holes: THREE.Path[], z0: number, t: number, mat: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(u(x), u(y))));
  s.holes.push(...holes);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: u(t), bevelEnabled: false, curveSegments: 16 }), mat);
  m.position.set(-1.85, 0.15, u(z0) - 0.93);
  return m;
}
/** Lathe profile [r, z] (mm) turned about the z axis at (x, y). */
function turned(prof: P2[], x: number, y: number, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(u(r), u(z))), 24), mat);
  m.rotation.x = Math.PI / 2; // lathe +Y → +Z
  m.position.set(u(x) - 1.85, u(y) + 0.15, -0.93);
  return m;
}

const screwG = new THREE.Group();
const SCR = new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.45, metalness: 0.4 }), REC = M(0x1a1b1d);

/** The baffle's countersunk screws (11.3 inset: flat head, cross recess), heads flush with the plate; head Ø7.6,
 *  shank Ø3: assumption (M3-size). Each [x, y, shank end z] (rules/psuMount.ts baffleScrews). */
export function setBaffleScrews(pts: [number, number, number][]): void {
  clr(screwG);
  const zf = BAFFLE_Z + T;
  for (const [x, y, z0] of pts) {
    const prof: P2[] = z0 < BAFFLE_Z ? [[0, z0], [1.5, z0], [1.5, BAFFLE_Z]] : [[0, BAFFLE_Z], [1.5, BAFFLE_Z]];
    screwG.add(turned([...prof, [3.8, zf], [0, zf]], x, y, SCR));
    for (const [w, h] of [[3.2, 0.7], [0.7, 3.2]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(u(w), u(h), u(0.1)), REC);
      c.position.set(u(x) - 1.85, u(y) + 0.15, u(zf + 0.05) - 0.93);
      screwG.add(c);
    }
  }
}

export function buildBaffle(): void {
  const g = new THREE.Group();
  g.name = 'baffle';
  modG('baffle').add(g); // removable (manual 1.2): own checkbox
  const steel = tint('body', M(STEEL)), cone = tint('body', new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide }));
  const zf = BAFFLE_Z + T; // glass-side face
  const csk: P2[] = [...ROWS_R.map((y): P2 => [COL_R, y]), ...ROWS_L.map((y): P2 => [COL_L, y]), FOOT];
  const plate = sheet(rounded(OUTLINE), [...csk.map(([x, y]) => circle(x, y, CSK_D)), circle(BOSS[0], BOSS[1], BOSS_D)], BAFFLE_Z, T, steel);
  plate.name = 'bafflePlate';
  g.add(plate);
  // Countersinks: cone from Ø8 at the glass face down to the Ø4 hole at the back face.
  for (const [x, y] of csk) g.add(turned([[HOLE_D / 2, BAFFLE_Z], [CSK_D / 2, zf]], x, y, cone));
  // Screws: set by the PSU mount (setBaffleScrews), in their own group so they go with the baffle.
  screwG.name = 'baffleScrews';
  g.add(screwG);
  // Fixed floor tab the foot screws into (1.2: a small tab bent up from the floor at the front glass corner; in
  // 11.6 it stays hidden behind the foot): x 324…338, top y 15, behind the plate (rules/baffle.ts FLOOR_TAB), its
  // hole at the foot screw drawn as the screw + 0.2 (the thread is not drawn). Size: assumption (not measurable).
  const ft = FLOOR_TAB;
  const tab = sheet(rounded([[ft.x0, ft.y0, 0], [ft.x1, ft.y0, 0], [ft.x1, ft.y1, 1.5], [ft.x0, ft.y1, 1.5]]), [circle(FOOT[0], FOOT[1], THREAD_D)], ft.z0, ft.z1 - ft.z0, steel);
  tab.name = 'baffleFloorTab';
  modG('frame').add(tab);

  // Fixed upper plate behind the baffle (rules/baffle.ts TOP_PLATE): R1's thread, the upper glass screw boss, its
  // bottom edge round the boss; the bracket's front screw goes into its tab, jogged back behind the bracket's front
  // tab (rules/topMount.ts FIXED_TAB).
  const tp = TOP_PLATE, b = GLASS_BOSS, br = b.d / 2, dy = b.y - tp.y0, dx = Math.sqrt(br * br - dy * dy);
  const a0 = Math.atan2(-dy, -dx), a1 = Math.atan2(-dy, dx), lobe: P2[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = a0 + ((a1 + 2 * Math.PI - a0) % (2 * Math.PI)) * (i / 16);
    lobe.push([b.x + br * Math.cos(a), b.y + br * Math.sin(a)]);
  }
  const outline: P2[] = [[tp.x0, tp.y0], ...lobe, ...rounded([[tp.x1, tp.y0, 0], [tp.x1, tp.y1, tp.r], [tp.x0, tp.y1, 0]]).slice(0)];
  const upper = sheet(outline, [circle(COL_R, ROWS_R[0], THREAD_D), circle(b.x, b.y, 2.5)], tp.z0, tp.z1 - tp.z0, steel);
  upper.name = 'baffleTopPlate';
  modG('frame').add(upper);
  // Upper front glass stud on the plate, through the baffle's Ø12.5 hole and the glass (chassis/stud.ts; the owner's
  // photo shows the plate and the stud in that hole, no wide boss).
  modG('frame').add(glassStud(STUD.x, STUD.y, tp.z1, 'glassStudFrontUp'));
  // Tab the bracket's front screw goes into (rules/topMount.ts FIXED_TAB) and the jog joining it to the upper plate:
  // a 1 mm web across x at the tab's front end, from the tab's mesh-side face to the plate's.
  const fx = FIXED_TAB;
  const ftab = sheet(rounded([[fx.x0, fx.y0, 1], [fx.x1, fx.y0, 0], [fx.x1, fx.y1, 0], [fx.x0, fx.y1, 1]]), [circle(FRONT_TAB.screw[0], FRONT_TAB.screw[1], fx.thread)], fx.z0, fx.z1 - fx.z0, steel);
  ftab.name = 'bracketFixedTab';
  modG('frame').add(ftab);
  const jog = new THREE.Mesh(new THREE.BoxGeometry(u(T), u(fx.y1 - tp.y0), u(tp.z0 - fx.z0)), steel);
  jog.name = 'bracketFixedJog';
  jog.position.set(u(fx.x1 + T / 2) - 1.85, u((fx.y1 + tp.y0) / 2) + 0.15, u((tp.z0 + fx.z0) / 2) - 0.93);
  modG('frame').add(jog);
}
