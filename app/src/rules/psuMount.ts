// Stock PSU mounts (manual 1.3, 3.A, 3.B) in case mm: the bay rails' mounting holes, bracket A, adapter S, the blocks
// with their screw holes, sockets, AC inlet and fan, and the stock cable routes. Pure, unit-tested; parts/psu.ts draws
// it, parts/chassis/bay.ts draws the rails from the same numbers.
// x from the rear wall to the front, y up from the floor, z from the mesh panel to the glass.
import type { State, Pos } from '../config/state';
import type { Box } from './geom';
import { RAD, RAD_X0, RAD_BOX } from './topMount';
import { BOARD } from './board';
import { BAFFLE_Z, BAFFLE_T, COL_R, COL_L, ROWS_R, ROWS_L, FOOT, TOP_PLATE, FLOOR_TAB } from './baffle';

export type P2 = [number, number];
export type Pt3 = [number, number, number];
type Mount = Pick<State, 'psu' | 'pos' | 'atxLen'>;
/** A mount and the fan side ('out' if left out). */
export type FanMount = Mount & Partial<Pick<State, 'psuFan'>>;

// ---- Front bay rails (fixed steel, drawn in chassis/bay.ts) ----

/** Mesh-side face of both rail plates: figs 1.4.2, 3.B.1, 8.A.1 (fitted cameras, z 5…45 tried, best 25), ±5. */
export const RAIL_Z = 25;
/** Rail sheet: assumption (1 mm, as the tray). */
export const RAIL_T = 1;
/** Glass-side face of the rails: bracket A's flange and the side SFX's rear face bear on it. */
export const RAIL_FACE = RAIL_Z + RAIL_T;
/** Keyhole slot lobes [y, r] (fig 10.1, ±0.5): the Ø12.1 one lets the bracket studs in, the Ø8.5 ones hold them. */
export const LOBES: P2[] = [[255.1, 4.25], [241.4, 4.25], [230.6, 6.05], [218.4, 4.25], [191.6, 4.25]];
export const LOBE_D = 8.5, ENTRY_D = 12.1;
/** Width of the slot's neck between the lobes (fig 10.1, ±0.5). */
export const SLOT_NECK = 4.4;
/** Locking-screw holes Ø4.1 labelled P1…P4 (3.A.2, 3.A.4, 1.3.1; fig 10.1, ±0.5). */
export const P_HOLE_Y: Record<Pos, number> = { P1: 261.1, P2: 247.2, P3: 224.1, P4: 198.1 };
export const P_HOLE_D = 4.1;
/** "SFX" hole Ø4.2 and the lower-ear hole Ø4 of each rail (fig 10.1): 113.2 × 51.45 apart, the SFX rear-face screw
 *  pattern the side mount (3.B.1) screws through. */
export const SFX_Y = 216.4, EAR_Y = 103.2;
/** Columns per rail (fig 10.1): keyhole slot, P holes, SFX/ear holes, cable-tie lances. */
export const RAIL_COL = {
  inner: { slot: 277.6, p: 288.6, sfx: 293.25, lance: 281.5 },
  front: { slot: 356.4, p: 349.9, sfx: 344.7, lance: 356.2 },
} as const;
/** Front I/O module and its bracket, z: 3.B.1 and 3.A.4 projected on the module's top (y 89.5) with the fitted cameras
 *  (checked on the rail holes, ±1): glass-side edge at z 30.75 ±0.75 and 30…31.5. board.ts draws the module from
 *  IO_MODULE_Z0 to IO_Z[1]. A 170 / 180 mm ATX at P2 then runs 2 / 2.5 mm into it, though the table on p. 11 allows the
 *  180 there (its bottom at y 76, 13.5 under the module's top): this edge and the block's mesh face (±2) disagree
 *  within their errors. z does not change with the position, so check/clash.ts takes an I/O overlap up to 3 mm as the
 *  model's error at every position (rules/clashVerdict.ts). */
export const IO_Z: P2 = [2, 30];
/** The module's own mesh-side face; the bracket's walls start on the tray (IO_Z[0] = its glass face, chassis/tray.ts
 *  TRAY.z1). Assumption, no drawing shows it; it keeps clear of the front-lower stud of the mesh panel (head to z 2.8,
 *  chassis/tray.ts PANEL_KEYS, STUD). */
export const IO_MODULE_Z0 = 6;
/** Fixed steel round the stock PSU, bounding boxes: the rails (bay.ts outlines, fig 10.1; bottom edge 9.4), the
 *  front I/O bracket (bay.ts) and module (board.ts). The slanted web: WEB_BOXES. */
export const BAY_STEEL: Record<'railInner' | 'railFront' | 'ioWall' | 'ioTop' | 'ioModule', Box> = {
  railInner: { x0: 269.4, x1: 297, y0: 9.4, y1: 271.5, z0: RAIL_Z, z1: RAIL_FACE },
  railFront: { x0: 341, x1: 363, y0: 99.3, y1: 271.5, z0: RAIL_Z, z1: RAIL_FACE },
  ioWall: { x0: 341.9, x1: 342.9, y0: 14, y1: 89.5, z0: IO_Z[0], z1: IO_Z[1] },
  ioTop: { x0: 341.9, x1: 366.5, y0: 88.5, y1: 89.5, z0: IO_Z[0], z1: IO_Z[1] },
  ioModule: { x0: 346, x1: 366, y0: 22, y1: 88, z0: IO_MODULE_Z0, z1: IO_Z[1] },
};
/** Slanted web from the tray plane up to the inner rail (bay.ts draws it from webProfile). x: fig 10.1 (bend off the
 *  tray: tangent line at 255.3; inner rail edge 269.4), ±0.5. Flat part at 62° (figs 1.3.3, 1.4.1, 1.2, 8.A.1, 9.A.3
 *  rectified on planes x = const), ±3°. Rail-side bend R 1 at the mesh face: assumption (= sheet). Tray plane z 1
 *  (chassis/tray.ts TRAY.z0). y: bottom edge 9.4 (figs 1.3.3, 1.4.x, 8.A.x on the rail's face, ±0.5), top as the rails. */
export const WEB = { x0: 255.3, x1: 269.4, ang: 62, rRail: 1, trayZ: 1, y0: 9.4, y1: 271.5 };
const WEB_TH = (WEB.ang * Math.PI) / 180;
export interface WebProfile { S: number; bends: P2[]; at: (s: number) => [number, number, number, number] }
/** Mesh-side face of the web in the x-z plane by arc length s: [x, z, nx, nz], n toward the glass side. The two bend
 *  radii follow from the tray and rail planes and the 62° flat part. */
export function webProfile(): WebProfile {
  const sn = Math.sin(WEB_TH), cs = Math.cos(WEB_TH), k = 1 - cs, dx = WEB.x1 - WEB.x0, dz = RAIL_Z - WEB.trayZ;
  const R = (dx * sn - dz * cs) / k, L = (dz * sn - dx * k) / k; // bend radii sum and flat length
  const r0 = R - WEB.rRail, r1 = WEB.rRail, s1 = r0 * WEB_TH, s2 = s1 + L, S = s2 + r1 * WEB_TH;
  const ax = WEB.x0 + r0 * sn, az = WEB.trayZ + r0 * k, cx = ax + L * cs + r1 * sn, cz = az + L * sn - r1 * cs;
  return {
    S,
    bends: [[0, s1], [s2, S]],
    at: (s) => {
      if (s <= s1) {
        const f = s / r0;
        return [WEB.x0 + r0 * Math.sin(f), WEB.trayZ + r0 * (1 - Math.cos(f)), -Math.sin(f), Math.cos(f)];
      }
      if (s <= s2) return [ax + (s - s1) * cs, az + (s - s1) * sn, -sn, cs];
      const f = WEB_TH - (s - s2) / r1;
      return [cx - r1 * Math.sin(f), cz + r1 * Math.cos(f), -Math.sin(f), Math.cos(f)];
    },
  };
}
/** z of the web's mesh-side face at x: tray bend, flat part, rail bend (taken straight), rail plane. */
export function webZ(x: number): number {
  const sn = Math.sin(WEB_TH), cs = Math.cos(WEB_TH), k = 1 - cs, dx = WEB.x1 - WEB.x0, dz = RAIL_Z - WEB.trayZ;
  const r0 = (dx * sn - dz * cs) / k - WEB.rRail, L = (dz * sn - dx * k) / k;
  const ax = WEB.x0 + r0 * sn, az = WEB.trayZ + r0 * k, bx = ax + L * cs, bz = az + L * sn;
  if (x <= WEB.x0) return WEB.trayZ;
  if (x <= ax) return WEB.trayZ + r0 - Math.sqrt(r0 * r0 - (x - WEB.x0) ** 2);
  if (x <= bx) return az + (x - ax) * Math.tan(WEB_TH);
  return Math.min(RAIL_Z, bz + ((x - bx) * (RAIL_Z - bz)) / (WEB.x1 - bx));
}
/** The web as 1 mm slices along x, each from its mesh-side face to its glass-side face (sheet 1 mm, 2.1 in z on the
 *  62° part). */
export const WEB_BOXES: Box[] = Array.from({ length: 16 }, (_, i) => {
  const xa = WEB.x0 + i, xb = Math.min(xa + 1, WEB.x1 + RAIL_T);
  return { x0: xa, x1: xb, y0: WEB.y0, y1: WEB.y1, z0: webZ(xa), z1: Math.min(RAIL_FACE, webZ(xb) + RAIL_T / Math.cos(WEB_TH)) };
});
/** Open gap between the rails, x (fig 10.1: inner rail ≤ 296.6, front rail ≥ 341): cables and the side SFX's inlet. */
export const RAIL_GAP: P2 = [297, 341];
/** Inner face of the front wall (assumption, as the own layouts' front 140 box). */
export const FRONT_X = 368;
/** Internal baffle, removable (chassis/baffle.ts: plate flush with the frame, rules/baffle.ts BAFFLE_Z, outline x 311.5…367.5, y 4…292.5): the
 *  stock blocks, bracket A and the cables in front of the glass stay on its mesh side. */
export const BAFFLE: Box = { x0: 311.5, x1: 367.5, y0: 4, y1: 292.5, z0: BAFFLE_Z, z1: BAFFLE_Z + BAFFLE_T };

// ---- Blocks ----

/** Sheet of bracket A and adapter S: assumption (the plate edge reads ≈1 mm in 8.A.4s). */
export const SHEET = 1.2;
/** PSU top (its rear face, under bracket A's plate) above the rail's P hole: 5.S 8.7, 8.A.4s 9.1, 1.3.3 ≈8.8 (straight
 *  side views registered to 10.1), ±1. */
export const TOP_OVER_P = 8.8;
export const psuTop = (pos: Pos): number => P_HOLE_Y[pos] + TOP_OVER_P;

/** ATX rear face 150 × 86 (ATX12V PSDG 2.2, fig 9); SFX 125 × 63.5 × 100 (SFX12V 2.0, fig 10). */
export const ATX_W = 150, ATX_H = 86;
export const SFX_W = 125, SFX_H = 63.5, SFX_D = 100;
/** Vertical ATX: x 277.5…363.5 (5.S 277.3…364.2, 8.A.4s 277.9…363.2, registered to 10.1), ±1. z: rails' face + bracket
 *  flange + 0.3 (two readings 27.2 / 27.5), ±2. 3.A.3 and 3.B.2 (ATX on bracket A at P1, cameras refitted from above,
 *  fit/final_specs.json) agree: block, cable and bracket holes within 2…5 mm. */
const ATX_X0 = 277.5, ATX_Z0 = RAIL_FACE + SHEET + 0.3;
/** SFX on adapter S: centred across (3.A.1); 21.5 from S's mesh end (3.A.1 read twice: 19…21 ±5 and 25 ±2), ±3. */
const SFX_X0 = ATX_X0 + (ATX_H - SFX_H) / 2, SFX_Z0 = ATX_Z0 + 21.5;
/** SFX on the side (3.B.1): rear face on the rails, its corner holes (6 from the edges) on the rails' SFX/ear holes. */
const SFX_SIDE: Box = {
  x0: RAIL_COL.inner.sfx - 6, x1: RAIL_COL.inner.sfx - 6 + SFX_H,
  y0: (SFX_Y + EAR_Y) / 2 - SFX_W / 2, y1: (SFX_Y + EAR_Y) / 2 + SFX_W / 2,
  z0: RAIL_FACE, z1: RAIL_FACE + SFX_D,
};

export interface PsuGeom extends Box { top: number; down: boolean }

/** Block bounds for the stock mounts. Vertical: the rear face up against bracket A (SFX under adapter S), a longer
 *  ATX grows down. Side: the rear face on the rails, facing the mesh. */
export function psuGeom(s: Mount): PsuGeom {
  const top = psuTop(s.pos);
  if (s.psu === 'ATX') return { x0: ATX_X0, x1: ATX_X0 + ATX_H, y0: top - s.atxLen, y1: top, z0: ATX_Z0, z1: ATX_Z0 + ATX_W, top, down: true };
  if (s.psu === 'SFXV') {
    const y1 = top - SHEET;
    return { x0: SFX_X0, x1: SFX_X0 + SFX_H, y0: y1 - SFX_D, y1, z0: SFX_Z0, z1: SFX_Z0 + SFX_W, top, down: true };
  }
  return { ...SFX_SIDE, top: SFX_SIDE.y1, down: false };
}

const isOut = (s: FanMount) => (s.psuFan ?? 'out') === 'out';

/** Point (u, v) of the rear (AC) face seen from outside, u along the long side, v along the short one with v at its
 *  max on the fan side (as the PSDG / SFX12V drawings). 'out': fan to the front wall (+x); 'in': to the board (−x),
 *  the block turned 180° about its own axis. */
export function rearUV(s: FanMount, u: number, v: number): Pt3 {
  const g = psuGeom(s), out = isOut(s), x = out ? g.x0 + v : g.x1 - v;
  if (!g.down) return [x, out ? g.y0 + u : g.y1 - u, g.z0];
  return [x, g.y1, out ? g.z0 + u : g.z1 - u];
}

/** ATX12V PSDG 2.2 fig 9/10: 4 × No. 6-32 UNC on the rear face (6 / 138 / 114 along, 16 / 64 / 6 / 74 across). The
 *  manual draws this set with the fan to the front (3.A.1, the screw lines map to it ±1.5). */
export const ATX_HOLES: P2[] = [[6, 16], [6, 80], [144, 80], [120, 6]];
/** SFX: SFX12V 2.0 fig 10 gives (6, 6), (6, 57.5), (119, 31.8); the 4-corner 113 × 51.5 set is de facto (the manual's
 *  3.B.1 and 3.A.1 S insets show 4 corner screws; the rails' holes are 113.2 × 51.45). */
export const SFX_HOLES: P2[] = [[6, 6], [6, 57.5], [119, 6], [119, 57.5]];

/** Threaded holes on the block's rear face. */
export const psuHoles = (s: FanMount): Pt3[] => (s.psu === 'ATX' ? ATX_HOLES : SFX_HOLES).map(([u, v]) => rearUV(s, u, v));

const span = (a: Pt3, b: Pt3): Box => ({
  x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]), z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]),
});

/** AC inlet's socket body [u0, u1, v0, v1] on the rear face. ATX, as the manual draws it with the fan to the front: a
 *  C14 across the face at the glass end, its flange ears along v (x), not along u as PSDG fig 9 has it (not to
 *  scale). Its centre (x, z), ATX on bracket A at P1, rectified on the block's top: 3.B.2 (camera refitted from
 *  above) body x ≈ 296…324, z ≈ 140…160, ears (291.9, 151.3) / (332.5, 151.3), 40.6 apart as a C14 screw flange's
 *  40 (common catalogue size: the scale checks), so ≈ (312.2, 151.3); read from bracket A's two glass-end screws
 *  instead (the rectification is off by 3…9 there) ≈ (320.6, 157.9); 3.A.3 (refitted from above) ears (296.3, 152.5)
 *  / (340, 153.1) ≈ (318.2, 152.8), from A's screws ≈ (320.5, 157.9); 3.A.1 from A's screws (315…319, 154…156); 5.S
 *  inset: glass end, board side. Taken (317, 153.5), ±5: body 28 × 20 (3.B.2) → u 116…136, v 25.5…53.5; ears at
 *  u 126, v 19.5 / 59.5. SFX: the manual's SFX has it at the end and on the side of its fan, the mirror of SFX12V
 *  fig 10 (u 78…112, v 11.5…36): with the fan to the front (3.A.1 S inset: fins on the board-side face, no fan) it is
 *  at the mesh end, front side (z ≈ 70, x ≈ 333, ±5); on the side (3.B.1 inset) low and toward the front, switch
 *  toward the board (x ≈ 304…335, y ≈ 107…139, ±5) → u 13…47, v 22…46, ±5. */
const INLET = { ATX: [116, 136, 25.5, 53.5], SFX: [13, 47, 22, 46] };
/** C14 flange screws of the ATX inlet (u, v), 40 apart: see INLET. */
export const INLET_EARS: P2[] = [[126, 19.5], [126, 59.5]];
/** The inlet's outline on the rear face (zero thickness along the face normal). */
export function acInlet(s: FanMount): Box {
  const [u0, u1, v0, v1] = s.psu === 'ATX' ? INLET.ATX : INLET.SFX;
  return span(rearUV(s, u0, v0), rearUV(s, u1, v1));
}
/** The ATX inlet's two flange screws on the rear face (none drawn for the SFX). */
export const inletEars = (s: FanMount): Pt3[] => (s.psu === 'ATX' ? INLET_EARS.map(([u, v]) => rearUV(s, u, v)) : []);

/** Fan grille on the long side at v max (the manual shows it only on the ATX: to the front, 3.A.2, 3.A.3, 5.S inset).
 *  ATX up to Ø134 (a 135 mm fan; smaller on a short block); SFX Ø92 (assumption). */
export function psuFanFace(s: FanMount): { x: number; y: number; z: number; dir: 1 | -1; r: number } {
  const g = psuGeom(s), out = isOut(s);
  const r = s.psu === 'ATX' ? Math.min(s.atxLen, ATX_W) / 2 - 8 : 46;
  return { x: out ? g.x1 : g.x0, y: (g.y0 + g.y1) / 2, z: (g.z0 + g.z1) / 2, dir: out ? 1 : -1, r };
}

/** Modular sockets on the face opposite the rear, the plug housings 3 mm proud and 24 across (assumption). ATX: three
 *  as 8.A.4s draws them with the fan to the front, its camera rescaled to 5.S's registration (it read 2.8 % large;
 *  fit/final_specs.json): centres x ≈ 297.9 / 315 / 332.6, 10 wide, ±1; centred across (assumption). SFX: three,
 *  centred (assumption). */
export function psuSockets(s: FanMount): Box[] {
  const g = psuGeom(s), xc = (g.x0 + g.x1) / 2, yc = (g.y0 + g.y1) / 2, zc = (g.z0 + g.z1) / 2;
  if (!g.down) return [[-40, -18], [-11, 11], [18, 40]].map(([a, b]) => ({ x0: xc - 12, x1: xc + 12, y0: yc + a, y1: yc + b, z0: g.z1, z1: g.z1 + 3 }));
  const out = isOut(s);
  const xs: P2[] = s.psu === 'ATX'
    ? [[15.4, 25.4], [32.5, 42.5], [50.1, 60.1]].map(([a, b]): P2 => (out ? [g.x0 + a, g.x0 + b] : [g.x1 - b, g.x1 - a]))
    : [[-25.5, -13.5], [-6, 6], [13.5, 25.5]].map(([a, b]): P2 => [xc + a, xc + b]);
  return xs.sort((a, b) => a[0] - b[0]).map(([x0, x1]) => ({ x0, x1, y0: g.y0 - 3, y1: g.y0, z0: zc - 12, z1: zc + 12 }));
}

/** Floor's inner face (geom.ts FLOOR). */
export const FLOOR_Y = 2;

/** Room the modular cables need: 4…26 mm off the socket face, 2 mm round the sockets along the face and 44 mm across
 *  (assumption). Under a low block it can reach below the floor: geom.ts partHits reports that. */
export function cableNeed(s: FanMount): Box {
  const g = psuGeom(s), k = psuSockets(s);
  const lo = (f: (b: Box) => number) => Math.min(...k.map(f)), hi = (f: (b: Box) => number) => Math.max(...k.map(f));
  if (!g.down) {
    const xc = (g.x0 + g.x1) / 2;
    return { x0: xc - 22, x1: xc + 22, y0: lo((b) => b.y0) - 2, y1: hi((b) => b.y1) + 2, z0: g.z1 + 4, z1: g.z1 + 26 };
  }
  const zc = (g.z0 + g.z1) / 2;
  return { x0: lo((b) => b.x0) - 2, x1: hi((b) => b.x1) + 2, y0: g.y0 - 26, y1: g.y0 - 4, z0: zc - 22, z1: zc + 22 };
}
/** The cable room drawn orange (and checked against the card, drives, fans): cableNeed cut at the floor. */
export function psuCableZone(s: FanMount): Box {
  const z = cableNeed(s);
  return { ...z, y0: Math.max(z.y0, FLOOR_Y) };
}

// ---- Bracket A and adapter S ----

/** Flat sheet part: plane by its normal axis, the face it starts at and its thickness; outline, cut-outs and round
 *  holes in plate coordinates: (x, z) for axis y, (x, y) for axis z, (z, y) for axis x. */
export interface Plate { n: string; axis: 'x' | 'y' | 'z'; at: number; t: number; outline: P2[]; cuts: P2[][]; holes: { c: P2; d: number }[] }
/** Screw: c = where the head bears, dir = into the part along the axis; hh 0 = countersunk (head in the sheet). */
export interface Screw { axis: 'x' | 'y' | 'z'; c: Pt3; dir: 1 | -1; head: number; hh: number; d: number; len: number }
/** Stud of bracket A in a keyhole slot, along z: head on the mesh side of the rail, neck, collar in a lobe (z ranges),
 *  diameters. */
export interface Stud { x: number; y: number; head: P2; neck: P2; collar: P2; headD: number; neckD: number; collarD: number }

/** Clearance hole for a No. 6-32 screw (Ø3.5) and its pan head Ø7 × 2.2; countersunk clearance Ø3.6 in S for the
 *  SFX screws' flat heads; 6 mm of thread in the block (a 6-32 × 1/4" PSU screw): assumptions. */
const CLEAR_D = 4, THREAD_D = 3.5, HEAD_D = 7, HEAD_H = 2.2, CSK_D = 3.6, BITE = 6;
const rect = (a0: number, a1: number, b0: number, b1: number): P2[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
/** Arc round c from a0 to a1 (degrees), n segments, drawn outside the circle (its chords touch it): a cut-out along
 *  it leaves at least r of metal round c. */
const arc = (c: P2, r: number, a0: number, a1: number, n = 12): P2[] => {
  const R = r / Math.cos((((a1 - a0) / n / 2) * Math.PI) / 180);
  return Array.from({ length: n + 1 }, (_, i): P2 => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)];
  });
};
const deg = (c: P2, q: P2) => (Math.atan2(q[1] - c[1], q[0] - c[0]) * 180) / Math.PI;

/** The two board-side holes near the glass end, (x, z) on bracket A, that the window goes round: one of the set for
 *  the fan to the front, one of the turned set. */
const H_OUT: P2 = [ATX_X0 + ATX_HOLES[3][1], ATX_Z0 + ATX_HOLES[3][0]];
const H_IN: P2 = [ATX_X0 + ATX_H - ATX_HOLES[1][1], ATX_Z0 + ATX_W - ATX_HOLES[1][0]];

/**
 * Window of bracket A (x, z): fig 1.3.3 rectified on the plate (camera fitted on the bracket alone, outline, flanges
 * and the stud's ear matching), ±2; the shape as 3.A.1 draws it. Board-side edge x 278.5, mesh end z 68 → 67 at
 * x 317.6, then cut on the diagonal to (344.5, 44); front edge x 344.5; glass end z 164…165 to x 307, on the diagonal
 * up to z 176 at x 296. Round the two board-side holes near the glass end the edge bulges in (4 mm of metal round
 * each hole, as the drawing's wavy edge; the drawn holes sit ~4 mm toward the board of the PSDG set).
 * The manual contradicts itself here. The views of the mounted block draw a bigger window, the grille seen almost
 * over the whole face: 3.A.3 (camera from above, P1) x 280…357.5, z 35…164, its edge going round (283.5, 147.5) and
 * the turned set's (357.5, 57.5); 3.B.2 grille to x 351, z 37.5, inner edge x ≈ 352…357, z ≈ 29…34; the 5.S inset
 * alike. The model keeps 1.3.3 / 3.A.1, the drawings of the bracket alone. With the bigger window the ATX turned
 * with its fan to the board would have its inlet free (here it is under the diagonal cut: manual.ts cInlet).
 */
const RING = 6;
function windowA(): P2[] {
  const xb = 278.5, top = 176;
  const inTop: P2 = [H_IN[0] + Math.sqrt(RING ** 2 - (top - H_IN[1]) ** 2), top];
  const lo = (h: P2): P2 => [xb, h[1] - Math.sqrt(RING ** 2 - (h[0] - xb) ** 2)];
  const hi = (h: P2): P2 => [xb, h[1] + Math.sqrt(RING ** 2 - (h[0] - xb) ** 2)];
  return [
    [xb, 68], [317.6, 67], [344.5, 44], [344.5, 164], [307, 165], [296, top],
    ...arc(H_IN, RING, deg(H_IN, inTop), deg(H_IN, lo(H_IN)), 24),
    ...arc(H_OUT, RING, deg(H_OUT, hi(H_OUT)), deg(H_OUT, lo(H_OUT)), 24),
  ];
}

/**
 * Bracket A (3.A.1, 1.3.1–1.3.3, 3.A.4, 5.S, 8.A.4s; ±3 unless noted): a plate over the block's rear face with a big
 * window, a flange bent down on the mesh side (two studs into the rails' keyhole slots, two threaded holes for the
 * locking screws through the P holes), a shallow flange bent down on the board side, a tab bent up on the glass side
 * (two holes with rings) and 8 clearance holes: the ATX set for the fan to the front and the same set turned 180°
 * (fan to the board), pairs 24 and 10 mm apart as drawn in 3.A.1 and 1.3.3.
 */
export const BR = {
  /** Board-side edge and its flange (outer face): 4.5 mm off the block; the near stud 4.6 mm in (3.A.1; the two
   *  readings: 267 +8/−3 and the stud's ear at 272.6). */
  x0: 273,
  /** Front edge of the plate, the glass tab and the mesh flange: 5.S (registered at 32 px/mm, the block's front face
   *  within 0.3): plate and tab end at 366.1…366.6, the mesh flange's end seen past the block at 364…366.5; ±0.5.
   *  8.A.4s with its camera rescaled to 5.S (fit/final_specs.json) agrees within 1. 1.7 mm short of the front wall. */
  x1: 366.3,
  /** Mesh flange's outer face on the rails' face; glass tab's inner face over the block's glass face. */
  z0: RAIL_FACE,
  z1: ATX_Z0 + ATX_W + SHEET,
  /** Mesh flange down to T − 24 (5.S: its rounded end seen past the block at y ≈ 232 with the top at 256; 3.A.1 25 ±3). */
  meshDown: 24,
  /** Board flange down 10 (3.A.1, 11 ±3), as deep as the mesh flange over its first 26 mm (3.A.1). */
  boardDown: 10,
  /** Locking-screw holes at the P holes (T − 8.8); studs 6.1 below them, one rigid part: the rails' holding lobes sit
   *  6.0 / 5.8 / 5.7 / 6.5 under P1…P4 (fig 10.1, ±0.5), 6.1 is the middle of that spread. */
  studBelowP: 6.1,
  window: windowA(),
  /** Glass tab (x, y over T): 296.5…349.4 at T + 9.1, 45° down to T + 4.4 at 354, on to the front edge (5.S, 8.A.4s:
   *  296.4…350.2 / 297…348.5 at T + 9.4 / 8.8), ±1; holes Ø3.2 in Ø5.2 rings at x 322.7 / 347.8, T + 4.7 (±1). */
  tab: { x0: 296.5, x1: 349.4, h: 9.1, xs: 354, hs: 4.4, holes: [322.7, 347.8], hy: 4.7, d: 3.2, ring: 5.2 },
  /** Stud: a cross head Ø9 on the mesh side (1.3.1 inset: about the locking screws' head; passes only the Ø12.1 entry
   *  lobe), a Ø4 neck that slides along the slot's 4.4 neck, a Ø7.6 collar that sits in a Ø8.5 lobe (sets the position;
   *  0.45 a side takes the lobes' ±0.4 spread round studBelowP). The neck is 1.2 long, so pulled 1.2 toward the glass
   *  the collar leaves the lobe and the bracket slides ("Slide up or down", 3.A.4, 1.3.2). Head Ø9 from 1.3.1; the
   *  other sizes and the mechanism are assumptions; drawn engaged. */
  stud: { headD: 9, headH: 1.5, neckD: 4, neckL: 1.2, collarD: 7.6 },
};

/** The 8 PSU holes of bracket A at the block's rear face: 'out' = ATX set with the fan to the front, 'in' = turned. */
export function bracketHoles(pos: Pos): Record<'out' | 'in', Pt3[]> {
  const m = (psuFan: 'out' | 'in') => psuHoles({ psu: 'ATX', pos, atxLen: 140, psuFan });
  return { out: m('out'), in: m('in') };
}

export function bracketA(pos: Pos): { plates: Plate[]; studs: Stud[]; lockHoles: Pt3[]; lockScrews: Screw[]; tabHoles: Pt3[] } {
  const T = psuTop(pos), t = SHEET, h = bracketHoles(pos), py = P_HOLE_Y[pos], sy = py - BR.studBelowP;
  const { x0, x1, z0, z1, tab, stud } = BR;
  const plate: Plate = {
    n: 'plate', axis: 'y', at: T, t, outline: rect(x0, x1, z0, z1), cuts: [BR.window],
    holes: [...h.out, ...h.in].map((p) => ({ c: [p[0], p[2]] as P2, d: CLEAR_D })),
  };
  // Mesh flange (x, y), corners rounded R4 at the bottom (5.S draws its end rounded; the radius: assumption).
  const yb = T - BR.meshDown, r = 4, corner = (cx: number, a0: number): P2[] =>
    [0, 1, 2, 3, 4].map((i) => [cx + r * Math.cos(((a0 + i * 22.5) * Math.PI) / 180), yb + r + r * Math.sin(((a0 + i * 22.5) * Math.PI) / 180)]);
  const lock = [RAIL_COL.inner.p, RAIL_COL.front.p];
  const mesh: Plate = {
    n: 'meshFlange', axis: 'z', at: z0, t, outline: [[x0, T], ...corner(x0 + r, 180), ...corner(x1 - r, 270), [x1, T]], cuts: [],
    holes: lock.map((x) => ({ c: [x, py] as P2, d: THREAD_D })),
  };
  // Board flange (z, y): as deep as the mesh flange at the corner, rising to boardDown over 26 mm.
  const board: Plate = {
    n: 'boardFlange', axis: 'x', at: x0, t, outline: [[z0 + t, T], [z0 + t, yb], [z0 + 26, T - BR.boardDown], [z1, T - BR.boardDown], [z1, T]], cuts: [], holes: [],
  };
  // Glass tab (x, y), up from the plate's top face; its board-side top corner cut 2 × 2 (assumption).
  const glass: Plate = {
    n: 'glassTab', axis: 'z', at: z1 - t, t,
    outline: [[tab.x0, T + t], [tab.x0, T + tab.h - 2], [tab.x0 + 2, T + tab.h], [tab.x1, T + tab.h], [tab.xs, T + tab.hs], [x1, T + tab.hs], [x1, T + t]],
    cuts: [], holes: tab.holes.map((x) => ({ c: [x, T + tab.hy] as P2, d: tab.d })),
  };
  const nz = RAIL_Z - stud.neckL;
  const studs: Stud[] = [RAIL_COL.inner.slot, RAIL_COL.front.slot].map((x) => ({
    x, y: sy, head: [nz - stud.headH, nz], neck: [nz, RAIL_Z], collar: [RAIL_Z, RAIL_FACE], headD: stud.headD, neckD: stud.neckD, collarD: stud.collarD,
  }));
  // Locking screws from the mesh side: head on the rail, through the P hole into the flange's thread.
  const lockScrews: Screw[] = lock.map((x) => ({ axis: 'z', c: [x, py, RAIL_Z], dir: 1, head: HEAD_D, hh: HEAD_H, d: THREAD_D, len: RAIL_T + t }));
  return {
    plates: [plate, mesh, board, glass], studs, lockScrews,
    lockHoles: lock.map((x): Pt3 => [x, py, z0]),
    tabHoles: tab.holes.map((x): Pt3 => [x, T + tab.hy, z1]),
  };
}

/** The baffle's screws (rules/baffle.ts), each [x, y, shank end z]: R1 into the upper plate and the foot into the
 *  floor tab, always (owner, 21.12.2026: without the PSU bracket the baffle holds by these two); with bracket A in
 *  (ATX, SFXV) the pair at its row into its glass tab (at P1: R2 / L1). Shanks 0.5 past the sheet they thread into. */
export function baffleScrews(s: Pick<State, 'psu' | 'pos'>): Pt3[] {
  const tab = s.psu === 'ATX' || s.psu === 'SFXV' ? bracketA(s.pos).plates[3].at - 0.5 : null;
  const row = ROWS_L[(['P1', 'P2', 'P3', 'P4'] as Pos[]).indexOf(s.pos)];
  const pts: Pt3[] = [[COL_R, ROWS_R[0], TOP_PLATE.z0 - 0.5]];
  if (tab !== null) for (const x of [COL_R, COL_L]) pts.push([x, row, tab]);
  pts.push([FOOT[0], FOOT[1], FLOOR_TAB.z0 - 0.5]);
  return pts;
}

/** SFX12V 2.0 fig 10 holes in both orientations (6 / 119 along, 6 / 31.75 / 57.5 across): the six holes of S round
 *  its window (3.A.1 S insets: three at each end of the window, two corners and the middle). */
export const SFX_S_HOLES: P2[] = [[6, 6], [6, 31.75], [6, 57.5], [119, 6], [119, 31.75], [119, 57.5]];
/** Metal round each SFX hole of S, radius (the drawing: about twice the hole): assumption. */
const S_RING = 4.5;
/** Window of S (x, z): the rectangle of its SFX holes (3.A.1 S inset: the window spans nearly the whole hole
 *  rectangle), the edge going round each of the six holes. */
function windowS(): P2[] {
  const h = SFX_S_HOLES.map(([u, v]): P2 => [SFX_X0 + v, SFX_Z0 + u]);
  const [a, m, b] = [h[0][0], h[1][0], h[2][0]], [z0, z1] = [h[0][1], h[3][1]], R = S_RING;
  return [
    ...arc([a, z0], R, 90, 0, 6), ...arc([m, z0], R, 180, 0, 12), ...arc([b, z0], R, 180, 90, 6),
    ...arc([b, z1], R, 270, 180, 6), ...arc([m, z1], R, 360, 180, 12), ...arc([a, z1], R, 360, 270, 6),
  ];
}
export const S_WINDOW: P2[] = windowS();

/**
 * Adapter S (3.A.1, right inset): a plate the size of the ATX rear face under bracket A, with a window over the SFX's
 * rear face, a 3 mm lip down along the board side and the glass end (±3), the ATX set as threaded holes (bracket A's
 * screws, all outside the SFX) and the six SFX holes, countersunk (flat heads flush, so A lies flat on S: assumption;
 * the drawing shows the screws, not their heads). The SFX hangs on the four corners (3.A.1: four screws) and turns on
 * S with its fan; S does not.
 */
export function adapterS(pos: Pos): { plates: Plate[]; atxHoles: Pt3[]; sfxHoles: Pt3[] } {
  const T = psuTop(pos), t = SHEET, y = T - t, g = psuGeom({ psu: 'ATX', pos, atxLen: 140 });
  const atx = bracketHoles(pos).out.map((p): Pt3 => [p[0], y, p[2]]);
  const sfx = SFX_S_HOLES.map(([u, v]): Pt3 => [SFX_X0 + v, y, SFX_Z0 + u]);
  const plate: Plate = {
    n: 'plate', axis: 'y', at: y, t, outline: rect(g.x0, g.x1, g.z0, g.z1), cuts: [S_WINDOW],
    holes: [...atx.map((p) => ({ c: [p[0], p[2]] as P2, d: THREAD_D })), ...sfx.map((p) => ({ c: [p[0], p[2]] as P2, d: CSK_D }))],
  };
  const lip = 3;
  const board: Plate = { n: 'boardLip', axis: 'x', at: g.x0, t, outline: rect(g.z0, g.z1, y - lip, y), cuts: [], holes: [] };
  const glass: Plate = { n: 'glassLip', axis: 'z', at: g.z1 - t, t, outline: rect(g.x0 + t, g.x1, y - lip, y), cuts: [], holes: [] };
  return { plates: [plate, board, glass], atxHoles: atx, sfxHoles: sfx };
}

/** Radiator's footprint (x, z) over the vertical mounts at P1…P3 (topMount.ts RAD_BOX; the 'rear' layout there,
 *  config/apply.ts). */
const RAD_XZ = { x1: RAD_X0.rear + RAD.len, z0: RAD_BOX.z0, z1: RAD_BOX.z1 };
/** Is this bracket A screw left out? With the AIO and the block at P2 the manual holds it with 3 screws (p. 15 tip,
 *  5.S inset "A ×3": none at the board side by the glass end, the radiator's end tank right over it), so the one
 *  under the radiator goes. The tip names a 30 mm radiator; the CR240 is 27, its fins then 4 mm over that screw's
 *  head, no room for a screwdriver either (assumption). */
export const skipsScrew = (s: Partial<Pick<State, 'cooler'>> & Pick<State, 'pos'>, p: Pt3): boolean =>
  s.cooler === 'aio' && s.pos === 'P2' && p[0] <= RAD_XZ.x1 && p[2] >= RAD_XZ.z0 && p[2] <= RAD_XZ.z1;

/** Screws that hold the block: through bracket A into the ATX (the set of its fan side; BITE into the block) or into
 *  S (3 mm past S: assumption); S into the SFX's four corners (countersunk); the side SFX through the rails' SFX/ear
 *  holes from the mesh side (3.B.1). Without the bracket screw skipsScrew leaves out. */
export function psuScrews(s: FanMount & Partial<Pick<State, 'cooler'>>): Screw[] {
  const T = psuTop(s.pos), keep = (p: Pt3) => !skipsScrew(s, p);
  if (s.psu === 'SFXS') return psuHoles(s).map((p) => ({ axis: 'z', c: [p[0], p[1], RAIL_Z], dir: 1, head: HEAD_D, hh: HEAD_H, d: THREAD_D, len: RAIL_T + BITE }));
  const a = (p: Pt3, len: number): Screw => ({ axis: 'y', c: [p[0], T + SHEET, p[2]], dir: -1, head: HEAD_D, hh: HEAD_H, d: THREAD_D, len });
  if (s.psu === 'ATX') return psuHoles(s).filter(keep).map((p) => a(p, SHEET + BITE));
  return [
    ...adapterS(s.pos).atxHoles.filter(keep).map((p) => a(p, 2 * SHEET + 3)),
    ...psuHoles(s).map((p): Screw => ({ axis: 'y', c: [p[0], T, p[2]], dir: -1, head: HEAD_D, hh: 0, d: THREAD_D, len: SHEET + BITE })),
  ];
}

/** Sheet parts of the vertical mounts (bracket A, and S for the SFX) as boxes; none for the side mount. */
export function mountBoxes(s: Mount): Box[] {
  if (s.psu !== 'ATX' && s.psu !== 'SFXV') return [];
  return [...bracketA(s.pos).plates, ...(s.psu === 'SFXV' ? adapterS(s.pos).plates : [])].map(plateBox);
}

/** How far the AC inlet's area reaches under metal, mm: under bracket A's plate (and S's) for the vertical mounts,
 *  behind the rails for the side one (0: all of it free). The inlet's place is read off the drawings ±5 and the
 *  windows ±2, so up to INLET_TOL is within the model's error. The same for every position. */
export const INLET_TOL = Math.hypot(5, 2);
const coverMemo = new Map<string, number>();
export function inletCover(s: FanMount): number {
  if (s.psu === 'A' || s.psu === 'B') return 0;
  const key = s.psu + (s.psuFan ?? 'out');
  const m = coverMemo.get(key);
  if (m !== undefined) return m;
  const i = acInlet({ ...s, pos: 'P1', atxLen: 140 });
  let c = 0;
  if (s.psu === 'SFXS') c = Math.max(0, RAIL_GAP[0] - i.x0, i.x1 - RAIL_GAP[1]);
  else {
    const wins = s.psu === 'SFXV' ? [BR.window, S_WINDOW] : [BR.window];
    for (let x = i.x0; x <= i.x1 + 1e-9; x += 0.5)
      for (let z = i.z0; z <= i.z1 + 1e-9; z += 0.5)
        for (const w of wins) if (!inPoly([x, z], w)) c = Math.max(c, polyDist([x, z], w));
  }
  coverMemo.set(key, c);
  return c;
}

/** Bounding box of a plate in case mm. */
export function plateBox(p: Plate): Box {
  const a = p.outline.map((q) => q[0]), b = p.outline.map((q) => q[1]);
  const [a0, a1, b0, b1] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)];
  const n0 = p.at, n1 = p.at + p.t;
  if (p.axis === 'y') return { x0: a0, x1: a1, y0: n0, y1: n1, z0: b0, z1: b1 };
  if (p.axis === 'z') return { x0: a0, x1: a1, y0: b0, y1: b1, z0: n0, z1: n1 };
  return { x0: n0, x1: n1, y0: b0, y1: b1, z0: a0, z1: a1 };
}

/** Point in polygon (even-odd). */
export function inPoly(q: P2, poly: P2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > q[1] !== yj > q[1] && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance from a point to a polygon's edges. */
export function polyDist(q: P2, poly: P2[]): number {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay;
    const k = Math.max(0, Math.min(1, ((q[0] - ax) * dx + (q[1] - ay) * dy) / (dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(q[0] - ax - k * dx, q[1] - ay - k * dy));
  }
  return d;
}

// ---- Stock cable routes ----

export interface Route { pts: Pt3[]; r: number }
/** Board connectors the power cables end in (parts/board.ts): top of the EPS socket (2 below the board's top
 *  edge) and the middle of the 24-pin (95.5 below it). */
export const EPS_TOP = Math.round((BOARD.top - 2) * 100) / 100, P24_Y = Math.round((BOARD.top - 95.5) * 100) / 100;
/** CPU cable: through the cable cover at the top of the tray (chassis/tray.ts), out of its rear end (fig 3.B.2) and
 *  down into the EPS from above (p. 12). */
export const TOP_TO_EPS: Pt3[] = [[236, 264, 18], [150, 265, 18], [88, 265, 18], [64, 262, 21], [58, 259, 29], [65.5, 254, 34], [65.5, EPS_TOP, 34]];
const TO_BOARD24: Pt3[] = [[250, P24_Y + 1, 44], [243, P24_Y, 44], [241.5, P24_Y, 28]];
/** 12V-2x6: height (y) of its run along the glass from the PSU to the card, under a tower cooler's fans (the dual
 *  tower's front fan starts at y 100.5, geom.ts DUAL; the cable is 11 thick). Illustration. */
const V12_Y = 86;

/**
 * Stock cable routes after the manual, illustrations (control points of the drawn curves): AC from the rear inlet
 * along the top to the PSU's inlet (vertical: down through the windows of A and S; side: down the channel between the
 * rails and the mesh and into the inlet facing the mesh, 3.B.1); 24-pin to the board; CPU up the channel under the
 * Velcro straps (p. 28; reached through the gap between the rails) or over the block, then along the tray's top edge
 * (p. 12); 12V-2x6 down to the card's socket (p. 21). Radii, mm. sock: the card's 12V-2x6 socket; acIn: the AC
 * extension from the case's rear inlet to the front end of the tray's cable cover (parts/cables.ts AC_IN).
 */
export function stockRoutes(s: FanMount, sock: Pt3, acIn: Pt3[]): Record<'ac' | 'p24' | 'cpu' | 'v12', Route> {
  const g = psuGeom(s), k = psuSockets(s), ac = acInlet(s), [sx, sy, sz] = sock;
  const ix = (ac.x0 + ac.x1) / 2, iy = (ac.y0 + ac.y1) / 2, iz = (ac.z0 + ac.z1) / 2;
  const toCard: Pt3[] = [[sx + 22, sy + 8, Math.min(sz + 40, 175)], [sx, sy, Math.min(sz + 30, 175)], [sx, sy, Math.min(sz + 16, 177)]];
  const kx = (b: Box) => (b.x0 + b.x1) / 2, ky = (b: Box) => (b.y0 + b.y1) / 2;
  if (!g.down) {
    const z = g.z1 + 3;
    return {
      ac: { pts: [...acIn, [262, 278, 20], [300, 279, 13], [322, 262, 11], [ix, iy + 20, 10], [ix, iy, 15], [ix, iy, g.z0]], r: 4 },
      p24: { pts: [[kx(k[0]), ky(k[0]), z], [kx(k[0]), ky(k[0]), z + 12], [296, ky(k[0]), z + 18], [280, 156, 132], [270, 158, 90], [262, 158, 60], ...TO_BOARD24], r: 6 },
      cpu: { pts: [[kx(k[2]), ky(k[2]), z], [kx(k[2]), ky(k[2]) + 3, z + 12], [300, 234, 140], [276, 250, 80], [262, 262, 30], ...TOP_TO_EPS], r: 3 },
      v12: { pts: [[kx(k[1]), ky(k[1]), z], [kx(k[1]), ky(k[1]) - 4, z + 16], [300, V12_Y, 166], ...toCard], r: 5.5 },
    };
  }
  const T = g.top, y0 = g.y0 - 3, zc = (g.z0 + g.z1) / 2;
  return {
    ac: { pts: [...acIn, [262, Math.max(277, T + 9), 30], [288, Math.max(277, T + 9), 33], [ix, T + 10, iz], [ix, ac.y1, iz]], r: 4 },
    p24: { pts: [[kx(k[0]), y0, zc], [kx(k[0]), Math.max(y0 - 11, 16), zc], [268, Math.max(g.y0 - 16, 16), 60], [262, 157, 50], ...TO_BOARD24], r: 6 },
    cpu: {
      pts: [[kx(k[1]), y0, zc], [kx(k[1]), y0 - 11, zc - 20], [318, g.y0 - 18, 50], [318, g.y0 - 14, 14], [300, g.y0 + 6, 11],
        [286, (g.y0 + 268) / 2, 11], [282, 262, 12], [276, 278, 14], [256, 277.5, 16], ...TOP_TO_EPS],
      r: 3,
    },
    v12: { pts: [[kx(k[2]), y0, zc], [kx(k[2]), y0 - 11, zc + 10], [300, Math.max(Math.min(g.y0 - 20, V12_Y), 14), 166], ...toCard], r: 5.5 },
  };
}
