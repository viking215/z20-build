// Boxes in case millimetres (x from the rear wall to the front, y up from the floor, z from the mesh
// panel to the glass) for the parts the rules check against each other. Pure, unit-tested.
import type { State, BotFan, Drive, Slot } from '../config/state';
import { FAN_ROWS, FEET, FOOT_D, slotAt } from './floor';
import { topFanBox, aioLayout } from './topMount';
import { GLASS_Z } from './wall';

export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }

/** Intersection of two boxes, or null when they only touch or are apart. */
export function overlap(a: Box, b: Box): Box | null {
  const o = { x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), y0: Math.max(a.y0, b.y0), y1: Math.min(a.y1, b.y1), z0: Math.max(a.z0, b.z0), z1: Math.min(a.z1, b.z1) };
  return o.x1 > o.x0 && o.y1 > o.y0 && o.z1 > o.z0 ? o : null;
}

/** Smallest overlap over the three axes, mm (how deep one box goes into the other). */
export const depth = (o: Box) => Math.min(o.x1 - o.x0, o.y1 - o.y0, o.z1 - o.z0);

// Stock mounts (bracket A, adapter S, blocks, holes, cable zone): rules/psuMount.ts.
export { psuGeom, psuCableZone, type PsuGeom } from './psuMount';
import { psuGeom, psuCableZone, cableNeed, mountBoxes, type FanMount } from './psuMount';
import { BOARD } from './board';

/** Own layouts: Thermaltake Toughpower SFX 750 W on the floor (A measured, B not recalculated). */
export const OWN_PSU: Record<'A' | 'B', Box> = {
  A: { x0: 294.5, x1: 358, y0: 2, y1: 127, z0: 32, z1: 135.8 },
  B: { x0: 284, x1: 347.5, y0: 2, y1: 127, z0: 46, z1: 149.8 },
};

/** PSU boxes for the current layout (block and, for vertical mounts, the cable zone). */
export function psuBoxes(s: FanMount): Box[] {
  if (s.psu === 'A' || s.psu === 'B') return [OWN_PSU[s.psu]];
  return [psuGeom(s), psuCableZone(s)];
}

/** Fan hole pattern, mm (per spec): 120 mm fan 105 × 105, 140 mm fan 124.5 × 124.5. */
export const FAN_HOLE = { 120: 105, 140: 124.5 } as const;
/** Fan screw: radius of the thread that must pass the 5 mm floor slot (assumption: ⌀4) and its pan head under the
 *  floor (assumption: ⌀7 × 1.6). */
export const FAN_SCREW = { r: 2, head: 7, headH: 1.6 } as const;
/**
 * Centre x of the rear fan of a pair, mm. Slots take the rear fan at 68.55…96.95 (120) and 78.3…107.2 (140) with
 * all eight screws in (rules/floor.ts). 120: the cooling page (p. 13) draws 2×120 at x 8.4…248.4 (fitted camera,
 * fans exploded straight down onto their slot rows, ±1.5; the rear screws then sit at the slot ends) and the
 * owner's fans go back to ~10 mm from the rear wall (ruler): x 9…249 (ZB 8…250), clear of the 7.B HDD plate
 * screws at x 253. 140: the owner's x 11…291 (Z20_PROJECT.md §14), clear of the own PSU A; the page draws 2×140
 * at x 18.8…298.8, also inside the slots.
 * Both put the rear glass-side hole (x 16.5 / 18.75, z 172.2 / 171.95) 9.8 / 9.0 mm from the rear foot's centre
 * (rules/floor.ts FEET: x 20, z 163, ⌀25 at the floor): with the foot on, no screw head fits there, so the rear fan
 * of a pair takes three screws (screwHoles). Clearing the foot needs a centre x ≥ 85.6 (120: the front frame then
 * ends at x 265.6, over the 7.B plate holes at 253) or ≥ 95.5 (140: frame to 305.5, into the own PSU A at 294.5).
 */
const PAIR_X = { 120: 69, 140: 81 } as const;
/**
 * Centre x of a single fan, mm (assumption: the manual draws no single bottom fan): the rear-most place where all
 * four screws go through slots and the rear glass-side head clears the rear foot (x ≥ 85.6 / 95.5, see PAIR_X),
 * plus ~1.2 mm. Frames x 27…147 / 27…167, clear of 7.A (HDD from x 205), 6.B and 7.B.
 */
const SINGLE_X = { 120: 87, 140: 97 } as const;
/** Jonsbo ZB-240 frame 242 × 123 (parts/fans.ts makeZB); holes as two 120s on a 120 pitch (assumption: the
 *  standard 240 pattern). */
const ZB = { L: 242, W: 123 };
/** Fan thickness, mm, per spec (Z20_PROJECT.md fan table): Light Wings 25, Jonsbo ZB-240BR 28. The bottom fans are
 *  drawn to exactly this (parts/fanSet.ts) on the floor's inner face at y 2. */
export const BOT_T = { lw: 25, zb: 28 } as const;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Bottom fans: count, size, height of their top above the floor, fan centres along x, centre z (between its
 *  two slot rows) and footprint. */
export interface BotSpec { n: number; size: 0 | 120 | 140; h: number; box: Box | null; zb: boolean; xs: number[]; z: number }
function bot(size: 120 | 140, n: 1 | 2, zb = false): BotSpec {
  const xs = n === 2 ? [PAIR_X[size], PAIR_X[size] + size] : [SINGLE_X[size]], h = 2 + (zb ? BOT_T.zb : BOT_T.lw);
  const z = r2((FAN_ROWS[size][0] + FAN_ROWS[size][1]) / 2), xc = (xs[0] + xs[n - 1]) / 2;
  const hx = zb ? ZB.L / 2 : (xs[n - 1] - xs[0] + size) / 2, hz = zb ? ZB.W / 2 : size / 2;
  return { n, size, h, zb, xs, z, box: { x0: xc - hx, x1: xc + hx, y0: 2, y1: h, z0: r2(z - hz), z1: r2(z + hz) } };
}
export const BOT: Record<BotFan, BotSpec> = {
  zb240: bot(120, 2, true),
  lw140x2: bot(140, 2),
  lw120x2: bot(120, 2),
  lw140: bot(140, 1),
  lw120: bot(120, 1),
  none: { n: 0, size: 0, h: 2, zb: false, box: null, xs: [], z: 0 },
};
/** Hole centres [x, z] of all fans of an option (four per fan; FAN_HOLE pattern round each centre). */
export function botHoles(b: BotSpec): [number, number][] {
  const out: [number, number][] = [];
  if (b.size === 0) return out;
  const d = FAN_HOLE[b.size] / 2;
  for (const x of b.xs) for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push([x + sx * d, b.z + sz * d]);
  return out;
}
/** A fan screw's pan head at [x, z] would run into a foot (its circle meets the foot's, rules/floor.ts FEET). */
export const underFoot = ([x, z]: [number, number]): boolean =>
  FEET.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < (FOOT_D + FAN_SCREW.head) / 2);
/** Holes that get a screw: all but those under a foot (the rear glass-side hole of a pair, see PAIR_X). */
export const screwHoles = (b: BotSpec): [number, number][] => botHoles(b).filter((p) => !underFoot(p));
/** Bevel of the drawn fan frames in plan, per side (parts/fans.ts ExtrudeGeometry bevelSize): Light Wings 0.8, ZB 0.6. */
export const FRAME_BEVEL = { lw: 0.8, zb: 0.6 } as const;
/** A bottom fan option's frames as drawn: the spec footprint plus the bevel in plan (heights as the box, fanSet.ts
 *  seat); the rounded corners are left square (the check errs on the side of a hit there). */
export function botFrame(b: BotSpec): Box | null {
  if (!b.box) return null;
  const d = b.zb ? FRAME_BEVEL.zb : FRAME_BEVEL.lw, o = b.box;
  return { x0: r2(o.x0 - d), x1: r2(o.x1 + d), y0: o.y0, y1: o.y1, z0: r2(o.z0 - d), z1: r2(o.z1 + d) };
}

/**
 * Drives. Places are read off the manual's pictures (pp. 16–19), an estimate.
 * ssdSide (6.A): on the front frame, in the gap between the frame and the front panel (screws go in from
 * the front; SSD ≤ 7 mm, "9 mm MAX"), upper part, mesh side. The manual marks it "not compatible" with
 * the SFX on the side (p. 16). The model has only 4 mm there (front of the block at x 363.5, front wall
 * from 368), so the SSD is drawn 4 mm thick. Bracket A reaches x 366.3 (5.S), so the box's rear 2.3 mm overlap its
 * mesh flange (y ≥ T − 24) at P2–P4 and its plate (y T…T + 1.2, in the box's 140…240) at P3 and P4. Not reported:
 * the box is an estimate, the manual allows the pair, the frame in front of the rails is not modelled (unit test
 * geom.test.ts pins the overlap).
 * hddStd (7.A): the middle of the floor across, keeping the strip at the glass free for the support
 * bracket (the manual: compatible).
 * hddAdd (7.B): a 3.5″ drive (101.6 wide, per spec) on plate U, screwed through its bottom holes into the plate
 * (rules/hddPlate.ts). 7.B.1 / 7.B.2 draw U under the drive, centred on the plate's floor screws (x 253 / 345, centre
 * 299, ±2 by the drawings); it starts at x 250, where the 2×120 / ZB pairs the manual allows with it end (BOT box
 * x1 249 / 250): 1.8 forward of centred.
 */
export const DRIVE: Record<Exclude<Drive, 'none'>, Box> = {
  ssdSide: { x0: 364, x1: 368, y0: 140, y1: 240, z0: 10, z1: 80 },
  ssdBot: { x0: 262, x1: 362, y0: 2, y1: 20, z0: 60, z1: 130 },
  hddStd: { x0: 205, x1: 352, y0: 5, y1: 31, z0: 45, z1: 147 },
  hddAdd: { x0: 250, x1: 351.6, y0: 8, y1: 34, z0: 30, z1: 177 },
};

/** Front 140 of the own layouts (frame x 341.4…366.4, centre y 205, z 96.5): its side against the front bay rail
 *  (chassis/bay.ts: RAIL_Z 25, 1 mm sheet) with a 0.5 mm gap, as the owner asked; its rubber pads (parts/fans.ts:
 *  13.9 from the centre) 0.2 off the front panel's inner face x 368. */
export const FRONT_FAN: Box = { x0: 341.4, x1: 366.4, y0: 135, y1: 275, z0: 26.5, z1: 166.5 };
/** Below the floor (inner face at y 2): a card that goes lower runs into it. */
export const FLOOR: Box = { x0: 0, x1: 370, y0: -100, y1: 2, z0: 0, z1: 186 };

/** Card slot pitch, mm. */
export const SLOT = 20.32;
/** Top of the card (backplate side) in slot 1, mm above the floor. */
export const CARD_TOP = 89;

export interface CardDims { L: number; H: number; T: number }
/** Card box: from the bracket (x = 1), height H with its edge at z = 17.4 + H (as the 5070 FE lies). */
export function cardBox(c: CardDims, slot: Slot): Box {
  const top = CARD_TOP - SLOT * (slot - 1);
  return { x0: 1, x1: 1 + c.L, y0: top - c.T, y1: top, z0: 25.4, z1: 17.4 + c.H };
}

/**
 * GPU support (manual ch. 9): bracket M screwed to the floor at the glass, lever N clamped in M's slot by its
 * thumbscrew, pad O stuck on N. Sizes, mm. Sources:
 * - 9.A.3 (p. 25; fitted camera, ±3): M's two screws A come up through the glass-side slot row (z 172.2), along x,
 *   10.3 apart, the first ~10 in front of M's upright; frame 3 of 9.A.3, scaled by the 9.55 floor grid: 10 apart,
 *   the foot running forward (+x) from the upright. Holes along x in one slot row: the foot lies along x.
 * - 9.A.3 again for N: the drawn bar, unprojected onto any height through the fitted camera, runs 45° from straight
 *   back (−x) towards the mesh (−z): ±4° for ±1.5 px on the drawn line, ±2.5° for ±3° of camera. Its visible part
 *   (~27 from M's wing on) only bounds the length from below. Frame 3 of 9.A.3 draws the bar slanted the same way.
 * - Kit p. 3 (part M), 9.A.2, 9.B.3 (one drawing of M): the slotted plate stands across the foot, the foot is bent
 *   forward off its bottom with the two holes along it, a wing with a chamfered top runs back from its glass-side
 *   edge. Lengths read in hole pitches (k3: 3.4, 9.A.2: 3.55 pitches of foot) and scaled by the pitch, ±2…4.
 * - p. 26 side views 9.B (scaled by their 23.5 / 8.5 mm dimensions, ±1): heights of M, its slot, N and O.
 * Conflict on N (open question, Z20_PROJECT.md §13): the kit drawings (p. 3, 9.A.1, 9.A.2, 9.B.1–3) and the p. 26 side
 * views draw the bar leaving its tab square, straight back along the screw axis (0°), and 9.B.1 turns N over about the
 * bar, which keeps the tab flat on M only for a square bar. Straight back, the pad would stay at z 168…177, past the
 * glass-side edge of every card (z 157.4 at most). The model follows 9.A.3, the only view of N in the case, in both
 * modes (no view of 9.B in the case).
 */
export const SUP = {
  /** Screw row: the glass-side slot row (rules/floor.ts FLOOR_SLOTS). */
  rowZ: 172.2,
  /** Hole centres in front of the plate's front face, then the pitch 10.3: 9.3 / 19.6, where the fitted 9.A.3 draws
   *  both screws A (±3). The kit (p. 3) and 9.A.2 put the first one ~0.55 pitch off the bend, 5.8 / 16.1: conflict,
   *  open question (with those, SUP_X1 would be 312.37). */
  holes: [9.3, 19.6],
  /** Foot: forward of the plate 36 along its glass-side edge (3.4–3.55 pitches), across 14.1 (k3 1.25, 9.A.2 1.5
   *  pitches) centred on the row. The kit and 9.A.2 cut its end at a slant (mesh-side edge ~19.5); drawn and checked
   *  square here (simplification). */
  footL: 36, footW: 14.1,
  /** Sheet of M, of N (p. 26: N 2.1 between its drawn edges; M assumed the same). */
  t: 2,
  /** Top of M: 49.1 over the floor's inner face (p. 26). */
  top: 51.1,
  /** Wing behind the plate (1.3–1.33 pitches); its rear edge stops 11 lower (k3, 9.A.2; p. 26 draws 6.6); its
   *  bottom 0.9 over the floor (p. 26, ±0.5). */
  wingL: 13.5, wingTop: 40.1, wingGap: 0.9,
  /** Slot in the plate: 4 wide (p. 26: 4.2 between the drawn edges), centred on the row; its top end 46.1 over the
   *  floor's face, the lowest screw 11.5 (9.A) / 13.6 (9.B) over it (p. 26). */
  slotW: 4, slotTop: 48.1,
  /** Pad top over the screw axis (p. 26): 9.A 23.5 − 11.5, 9.B 8.5 − 13.6 (N turned over, 9.B.1). */
  padUp: { std: 12, low: -5.1 },
  /** Lever N: bar 9 wide (9.A.2 10.6, 9.A.1 8.6, k3 7 bar widths at the scale of M), reaching 58 from its tab along
   *  the bar (9.A.1, 9.A.2, k3: 56…63 with the jog near its end, not drawn here); tab 13.6 high (p. 26); pad O 2.8
   *  thick (p. 26), 11 long (9.A.1, p. 26 9.5), as wide as the bar, on its end. */
  barW: 9, reach: 58, tabH: 13.6, padT: 2.8, padL: 11,
  /** N in plan: degrees from straight back (−x) towards the mesh (−z), 9.A.3 (±5; the kit drawings: 0, see above). */
  ang: 45,
  /** Thumbscrew head on the plate's front face: ⌀7.2 × 4 (k3 N, 9.A.2: 7.0–7.4 at the scale of M, ±1). */
  head: 7.2, headL: 4,
} as const;
/** Glass-side face of M (the wing): the foot's glass-side edge. */
const SUP_ZG = SUP.rowZ + SUP.footW / 2;

/** Gap between parts that do not touch, mm (no shared faces): lever N behind M's plate, the thumbscrew head in
 *  front of it, a screw head and a foot. */
const SUP_GAP = 0.2;
/** Front-most front face of M's plate: the front screw's pan head (FAN_SCREW, assumption: screws A as the fan
 *  screws) 0.2 off the front-glass foot (rules/floor.ts FEET, FOOT_D) under the floor; 9.A.3 draws M behind it. */
export const SUP_X1 = r2(FEET[3][0] - Math.sqrt(((FOOT_D + FAN_SCREW.head) / 2 + SUP_GAP) ** 2 - (SUP.rowZ - FEET[3][1]) ** 2) - SUP.holes[1]);
/** Where M stands (front face of its plate): as far forward as SUP_X1 and the card allow, N's root (its tab) at the
 *  card's end (assumption; the slanted bar then puts the pad 31…45 behind it, under the card's length), then back
 *  until both screws go through floor slots (rules/floor.ts slotAt), as M slides along the slot row (9.A.3). */
export function supportX(c: CardDims): number {
  const fits = (x: number) => SUP.holes.every((d) => slotAt(x + d, SUP.rowZ, FAN_SCREW.r) >= 0);
  let i = Math.floor(Math.min(c.L + 1 + SUP.t + SUP_GAP, SUP_X1) * 20 + 1e-6); // 0.05 mm steps
  while (i > 0 && !fits(i / 20)) i--;
  return i / 20;
}

/** A level strip that runs slanted in plan (lever N, pad O): centre line from (x, z) + l0·u to (x, z) + l1·u, u = (ux,
 *  uz) a unit vector, half-width hw, from y0 to y1. Case mm. */
export interface Bar { x: number; z: number; ux: number; uz: number; l0: number; l1: number; hw: number; y0: number; y1: number }
/** Outline of a strip in plan, [x, z], in order round it. */
export function barCorners(b: Bar): [number, number][] {
  const at = (l: number, s: number): [number, number] => [b.x + b.ux * l - s * b.uz * b.hw, b.z + b.uz * l + s * b.ux * b.hw];
  return [at(b.l0, 1), at(b.l1, 1), at(b.l1, -1), at(b.l0, -1)];
}
const plan = (q: [number, number][], y0: number, y1: number): Box => {
  const xs = q.map((v) => v[0]), zs = q.map((v) => v[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0, y1, z0: Math.min(...zs), z1: Math.max(...zs) };
};
/** Bounding box of a strip. */
export const barBox = (b: Bar): Box => plan(barCorners(b), b.y0, b.y1);
/** Where a strip runs into a box: the bounding box of its outline clipped to the box in plan (Sutherland–Hodgman),
 *  or null when they only touch or are apart. */
export function barHit(b: Bar, o: Box): Box | null {
  const y0 = Math.max(b.y0, o.y0), y1 = Math.min(b.y1, o.y1);
  if (y1 <= y0) return null;
  let q = barCorners(b);
  for (const d of [(v: [number, number]) => v[0] - o.x0, (v: [number, number]) => o.x1 - v[0], (v: [number, number]) => v[1] - o.z0, (v: [number, number]) => o.z1 - v[1]]) {
    const r: [number, number][] = [];
    q.forEach((v, i) => {
      const w = q[(i + 1) % q.length], dv = d(v), dw = d(w);
      if (dv >= 0) r.push(v);
      if (dv < 0 !== dw < 0) r.push([v[0] + (dv / (dv - dw)) * (w[0] - v[0]), v[1] + (dv / (dv - dw)) * (w[1] - v[1])]);
    });
    q = r;
  }
  let a = 0;
  q.forEach((v, i) => (a += v[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * v[1]));
  return Math.abs(a) > 1e-6 ? plan(q, y0, y1) : null;
}
/** Overlap of a support part (a box or a strip) with a box. */
export const partHit = (p: Box | Bar, o: Box): Box | null => ('ux' in p ? barHit(p, o) : overlap(p, o));
/** A strip cut into pieces no longer than its width (red zones that follow the slanted bar). */
export const barPieces = (b: Bar): Bar[] => {
  const n = Math.ceil((b.l1 - b.l0) / (2 * b.hw) - 1e-9), d = (b.l1 - b.l0) / n;
  return Array.from({ length: n }, (_, i) => ({ ...b, l0: b.l0 + i * d, l1: b.l0 + (i + 1) * d }));
};

export interface SupBoxes {
  x: number; s: number; post: Box; wing: Box; base: Box; tab: Box; root: Box; arm: Bar; pad: Bar; head: Box;
  /** The slot cut in the plate, the screw holes [x, z] in the foot, the top of the wing's rear edge, screws A. */
  slot: Box; holes: [number, number][]; wingTop: number; screw: typeof FAN_SCREW;
}
/**
 * Support parts for a card (case mm). M: post = the slotted plate across x (front face at x), wing behind it at the
 * glass, base = the foot on the floor. N: tab on the plate's rear face round the screw axis (y s, z rowZ), root = the
 * bar bent back over the tab, arm = the bar on from the root's middle at SUP.ang, pad O on its last 11, at the card's
 * bottom but within the slot's travel (p. 26: no lower than 23.5 / 8.5 over the floor's face). Where the pad lands
 * across (z ≈ 131…145) is set by M's row and N, not by the card: it can miss a narrow card.
 */
export function supportBoxes(c: CardDims, slot: Slot, low: boolean): SupBoxes {
  const k = cardBox(c, slot), x = supportX(c), up = low ? SUP.padUp.low : SUP.padUp.std, t = SUP.t;
  // Pad top at the card's bottom (exactly, so the two only touch), within the slot's travel.
  const p = Math.min(Math.max(k.y0, FLOOR.y1 + (low ? SUP_MIN.low : SUP_MIN.std)), SUP.slotTop - SUP.slotW / 2 + up), s = p - up, zt = SUP.rowZ + SUP.barW / 2;
  const xn = x - t - SUP_GAP, xa = xn - SUP.barW, h = SUP.head / 2, hw = SUP.barW / 2, a = (SUP.ang * Math.PI) / 180;
  const yb = p - SUP.padT, n = { x: xn - hw, z: SUP.rowZ, ux: -Math.cos(a), uz: -Math.sin(a), hw }, len = SUP.reach - hw;
  return {
    x,
    s,
    post: { x0: x - t, x1: x, y0: FLOOR.y1, y1: SUP.top, z0: SUP_ZG - SUP.footW, z1: SUP_ZG },
    wing: { x0: x - t - SUP.wingL, x1: x - t, y0: FLOOR.y1 + SUP.wingGap, y1: SUP.top, z0: SUP_ZG - t, z1: SUP_ZG },
    base: { x0: x, x1: x + SUP.footL, y0: FLOOR.y1, y1: FLOOR.y1 + t, z0: SUP_ZG - SUP.footW, z1: SUP_ZG },
    // Tab: from the bar down (9.A) or up (9.B, N turned over), to 6.8 past the screw axis.
    tab: { x0: xn - t, x1: xn, y0: low ? yb : s - SUP.tabH / 2, y1: low ? s + SUP.tabH / 2 : yb - t, z0: zt - SUP.barW, z1: zt },
    root: { x0: xa, x1: xn, y0: yb - t, y1: yb, z0: zt - SUP.barW, z1: zt },
    arm: { ...n, l0: 0, l1: len, y0: yb - t, y1: yb },
    pad: { ...n, l0: len - SUP.padL, l1: len, y0: yb, y1: p },
    head: { x0: x + SUP_GAP, x1: x + SUP_GAP + SUP.headL, y0: s - h, y1: s + h, z0: SUP.rowZ - h, z1: SUP.rowZ + h },
    // The slot reaches 2 below the lowest screw (9.A, p. 26) and up to slotTop.
    slot: { x0: x - t, x1: x, y0: FLOOR.y1 + SUP_MIN.std - SUP.padUp.std - SUP.slotW / 2, y1: SUP.slotTop, z0: SUP.rowZ - SUP.slotW / 2, z1: SUP.rowZ + SUP.slotW / 2 },
    holes: SUP.holes.map((d) => [x + d, SUP.rowZ]),
    wingTop: SUP.wingTop,
    screw: FAN_SCREW,
  };
}

/** Base of the support bracket to the lowest pad position: 23.5 mm standard (9.A), 8.5 mm low (9.B), manual p. 26. */
export const SUP_MIN = { std: 23.5, low: 8.5 } as const;

/** Inner face of the glass, mm (rules/wall.ts). */
export { GLASS_Z };
const GLASS: Box = { x0: 0, x1: 370, y0: 0, y1: 295, z0: GLASS_Z, z1: 300 };
/** Air cooler limit by platform, mm (manual p. 2 and the maker's spec: AMD 163, Intel 164). The build has a Ryzen. */
export const COOLER_MAX = { amd: 163, intel: 164 } as const;
/** Top of the CPU lid, mm from the mesh panel (the pump's bottom face). */
export const COOLER_IHS = 21.8;
/** Room from the CPU lid to the glass in the model: 161.2, 1.8 short of the manual's 163 (board, socket and glass
 *  heights not measured); a cooler drawn taller goes into the glass. */
export const GLASS_ROOM = r2(GLASS_Z - COOLER_IHS);
/** Top face of the board, mm (parts/board.ts PCB z 12.6…14.2). */
export const BOARD_Z = 14.2;
/** CPU socket centre, case mm: 131 from the board's rear edge, 92 below its top edge (photo of the board, ±3 mm;
 *  parts/board.ts socket; the pump's place). */
export const CPU = { x: 134, y: r2(BOARD.top - 92) } as const;
/** Tower cooler: fin stack 50 × 125 over the socket and its 120 fan on the front face. */
export const coolerBox = (h: number): Box => ({ x0: 109, x1: 184, y0: r2(CPU.y - 62.5), y1: r2(CPU.y + 62.5), z0: COOLER_IHS, z1: COOLER_IHS + h });
/** XPG Lancer Blade RGB in A2 / B2 (parts/ram.ts): 133.35 × 40 × 7.86 per spec, bottom edge 3 mm above the board.
 *  The height comes from the panel (ramH, default h); panel range hMin…hMax (assumption). */
export const RAM = { xs: [198.15, 216.35], half: 3.93, y0: r2(BOARD.top - 141.2), y1: r2(BOARD.top - 7.8), z0: 17.2, h: 40, hMin: 25, hMax: 70 } as const;
export const ramBoxes = (h: number): Box[] => RAM.xs.map((x) => ({ x0: x - RAM.half, x1: x + RAM.half, y0: RAM.y0, y1: RAM.y1, z0: RAM.z0, z1: RAM.z0 + h }));

/**
 * Dual-tower air cooler sized as the Thermalright Peerless Assassin 120 SE (thermalright.com spec page: heatsink
 * 125 across × 110 along the airflow × 155, 6 heat pipes ⌀6, fans 120 × 120 × 25, two in the box). Blueprint on the
 * same page, measured at 8.87 px/mm (its 155) / 9.01 (its 110), ±1: stacks 40 with a 30 gap, symmetric over the
 * base; fins from 38 above the base's contact face, the lowest 20 of each stack 10 thinner on its outer face; the
 * pipe ends stick out 8 above the top fin (the 155 includes them); pipes 18 apart across; base 36 along the airflow
 * × 48 across, 12 high; mounting bar 92 × 20 up to 16; spring screw head up to 25.7, under the middle fan.
 * Airflow to the rear, as in the maker's Z20 image.
 */
export const DUAL = {
  depth: 110, stack: 40, width: 125, fin0: 38, step: 20, cut: 10, cap: 8, pipes: 6, pipeD: 6, pipeP: 18, fan: 120, fanT: 25,
  base: { x: 36, y: 48, h: 12 }, bar: { x: 20, y: 92, h: 16 }, screw: 25.7,
  /** Lowest height: the lowest dual tower with a 120 fan in research.md (Noctua NH-D12L, 145, noctua.at). */
  hMin: 145,
  /** RAM clearance as the makers give it: the tallest module under the front fan (DeepCool AK620: "43mm RAM height
   *  clearance", its drawing 47 from the board to the fan, i.e. 43 over a module's bottom edge at RAM.z0). Default 35:
   *  Amazon listing quoted on the Tom's Hardware forum; 40 (getpc.co.in) and 42 (pcbuildhelper.com) also found;
   *  Thermalright gives none. */
  clr: 35,
  /** Panel range of the clearance (assumption); the model also keeps the fans under the cooler's height (clrTop). */
  clrMin: 20, clrMax: 80,
  /** Front fan raise on its clips: 13, pcbuildhelper.com for the PA120 SE (42 → ~55 one notch up; unverified). */
  raiseMax: 13,
} as const;
export type DualState = Pick<State, 'coolerH2' | 'coolFans' | 'coolRaise' | 'coolClr' | 'coolCap'> & Partial<Pick<State, 'airflow'>>;
/** fan: the second (outer) fan; back: it sits on the rear stack's rear face (rear fan on intake). */
export interface DualBoxes { rear: Box; front: Box; caps: Box[]; mid: Box; fan: Box | null; back: boolean; h: number; clr: number; top: number }
/** Largest RAM clearance with the fans within the cooler's height h (a maker's height includes the fans), mm. */
export const clrTop = (h: number): number => Math.floor((COOLER_IHS + Math.max(h, DUAL.hMin) - DUAL.fan - RAM.z0) * 10 + 1e-6) / 10;
/** Dual tower: both fin stacks; the pipe ends over them, or the covers (coolCap: dark covers on both stacks in the
 *  maker's Z20 image, owner_promo_pci_strip.png, none on the PA120 SE; drawn over the pipe ends from the top fin to
 *  the top, assumption); the front fan (2 fans) with its bottom at the clearance over the RAM's bottom edge, raised
 *  by coolRaise; the middle fan level with it unraised, but not lower than the spring screw nor over h. Also the
 *  height h (from the CPU lid, at least DUAL.hMin), the clearance used (at most clrTop(h)) and the overall top above
 *  the lid (only a raised front fan sticks out over h). With the rear fan on intake (airflow 'rearIn') the air comes
 *  from the rear, so the second fan goes on the rear stack's rear face and pushes it into the fins (owner,
 *  21.12.2026): level with the middle fan, no raise (no RAM under it; the board's VRM heatsink there is drawn 46.2
 *  high, an estimate, the fan's bottom is at 47.5 or higher). */
export function dualBoxes(s: DualState): DualBoxes {
  const D = DUAL, h = Math.max(s.coolerH2, D.hMin), zc = COOLER_IHS + h, zf = zc - D.cap, x0 = CPU.x - D.depth / 2;
  const st = (a: number): Box => ({ x0: a, x1: a + D.stack, y0: CPU.y - D.width / 2, y1: CPU.y + D.width / 2, z0: COOLER_IHS + D.fin0, z1: zf });
  const py = ((D.pipes - 1) / 2) * D.pipeP + D.pipeD / 2, xm = D.stack / 2;
  const cap = (a: number): Box =>
    s.coolCap ? { ...st(a), z0: zf, z1: zc } : { x0: a + xm - D.pipeD / 2, x1: a + xm + D.pipeD / 2, y0: CPU.y - py, y1: CPU.y + py, z0: zf, z1: zc };
  const fan = (a: number, z: number): Box => ({ x0: a, x1: a + D.fanT, y0: CPU.y - D.fan / 2, y1: CPU.y + D.fan / 2, z0: z, z1: z + D.fan });
  const back = s.coolFans === 2 && s.airflow === 'rearIn';
  const r = s.coolFans === 2 && !back ? Math.min(Math.max(s.coolRaise, 0), D.raiseMax) : 0, clr = Math.min(s.coolClr, clrTop(h)), fz = r2(RAM.z0 + clr);
  const mid = fan(CPU.x - D.fanT / 2, r2(Math.min(Math.max(fz, COOLER_IHS + D.screw), zc - D.fan)));
  const front = s.coolFans !== 2 ? null : back ? fan(x0 - D.fanT, mid.z0) : fan(x0 + D.depth, r2(fz + r));
  const top = r2(Math.max(h, front ? front.z1 - COOLER_IHS : 0));
  return { rear: st(x0), front: st(x0 + D.depth - D.stack), caps: [cap(x0), cap(x0 + D.depth - D.stack)], mid, fan: front, back, h, clr, top };
}
/** Every part of the dual tower as a box (fins, pipe ends or covers, fans). */
export const dualParts = (d: DualBoxes): Box[] => [d.rear, d.front, ...d.caps, d.mid, ...(d.fan ? [d.fan] : [])];
/** Tower cooler (single or dual): its overall height above the CPU lid, mm. */
export const coolTop = (s: Pick<State, 'cooler' | 'coolerH'> & DualState): number => (s.cooler === 'air2' ? dualBoxes(s).top : s.coolerH);

/** Dual tower: the front fan's bottom over the RAM top, mm (negative: it sits on the modules); null without that fan
 *  or with it on the rear face. */
export const ramGap = (s: DualState & Pick<State, 'ramH'>): number | null => {
  const d = dualBoxes(s);
  return d.fan && !d.back ? r2(d.fan.z0 - RAM.z0 - s.ramH) : null;
};
/** How much more the front fan may rise: its clips (DUAL.raiseMax) and the glass (GLASS_ROOM), mm. */
export const raiseLeft = (s: DualState): number => {
  const f = dualBoxes(s).fan as Box;
  return r2(Math.min(DUAL.raiseMax - Math.min(Math.max(s.coolRaise, 0), DUAL.raiseMax), GLASS_Z - f.z1));
};

/** What other than the card runs into what (each a red zone in the model, or an orange one for WARN_HITS). */
export type Hit =
  | 'drvFan' | 'drvOwn' | 'drvPsu' | 'drvFront' | 'supFan' | 'supDrv' | 'supCard' | 'supPsu' | 'ownFan' | 'cabFan' | 'cabFloor' | 'blkFan'
  | 'coolGlass' | 'coolModel' | 'coolRam' | 'ramTop';
/** Overlaps that come from the model's own unmeasured sizes, not from a rule (a ⚠ line, drawn orange): a cooler within
 *  the manual's limit drawn into the glass (coolModel), tall RAM under the AIO's top fans (ramTop, the slot field's
 *  place is an assumption, rules/topMount.ts ROWS). */
export const WARN_HITS: readonly Hit[] = ['coolModel', 'ramTop'];

/** Parts other than the card running into each other: what and where. */
export function partHits(s: State, c: CardDims): { k: Hit; o: Box }[] {
  const out: { k: Hit; o: Box }[] = [];
  const put = (k: Hit, o: Box | null) => {
    if (o) out.push({ k, o });
  };
  const add = (k: Hit, a: Box, b: Box | null) => put(k, b && overlap(a, b));
  const fan = BOT[s.bot].box, own = s.psu === 'A' || s.psu === 'B';
  if (own) add('ownFan', OWN_PSU[s.psu as 'A' | 'B'], fan);
  else {
    add('cabFan', psuCableZone(s), fan);
    add('blkFan', psuGeom(s), fan);
    // A block hung this low leaves its cables less than their room above the floor (red: the missing part).
    add('cabFloor', cableNeed(s), FLOOR);
  }
  if (s.drive !== 'none') {
    const d = DRIVE[s.drive];
    add('drvFan', d, fan);
    if (own) {
      add('drvOwn', d, OWN_PSU[s.psu as 'A' | 'B']);
      if (s.front === 'lw140') add('drvFront', d, FRONT_FAN);
    } else for (const b of psuBoxes(s)) add('drvPsu', d, b);
  }
  if (s.gpuSup !== 'none') {
    const b = supportBoxes(c, s.slot, s.gpuSup === 'low'), m = [b.post, b.wing, b.base, b.head], n = [b.tab, b.root, ...barPieces(b.arm), b.pad];
    // Every part against the bottom fan frames as drawn (botFrame): one zone round M's overlaps (the thumbscrew head
    // with them), one per piece of N (its bar runs slanted, SUP.ang).
    const fr = botFrame(BOT[s.bot]);
    const o = fr ? m.map((q) => overlap(q, fr)).filter((v): v is Box => !!v) : [];
    const lo = (k: keyof Box) => Math.min(...o.map((v) => v[k])), hi = (k: keyof Box) => Math.max(...o.map((v) => v[k]));
    if (o.length) out.push({ k: 'supFan', o: { x0: lo('x0'), x1: hi('x1'), y0: lo('y0'), y1: hi('y1'), z0: lo('z0'), z1: hi('z1') } });
    if (fr) for (const q of n) put('supFan', partHit(q, fr));
    // Every part against the drive.
    if (s.drive !== 'none') for (const q of [...m, ...n]) put('supDrv', partHit(q, DRIVE[s.drive]));
    // At the glass a long ATX at P4 comes down to the support (also its cable room and bracket A / adapter S).
    for (const q of [...m, ...n]) for (const p of [...psuBoxes(s), ...mountBoxes(s)]) put('supPsu', partHit(q, p));
    // A pad that cannot go as low as the card's bottom pushes N into the card: zones along the part of N under it.
    // The tab of a turned-over N (9.B) stands 11.9 over the pad at the glass-side row: it and M reach only a card over
    // 147.75 high (not checked).
    const k = cardBox(c, s.slot);
    for (const q of [b.root, ...barPieces(b.arm), b.pad]) put('supCard', partHit(q, k));
  }
  if (s.cooler !== 'aio') {
    // A tower cooler drawn past the glass's inner face: over the manual's limit it hits the glass; within it only the
    // model's room (GLASS_ROOM, 1.3 short of the manual) is too small.
    const k: Hit = coolTop(s) > COOLER_MAX[s.cpu] ? 'coolGlass' : 'coolModel';
    if (s.cooler === 'air') add(k, coolerBox(s.coolerH), GLASS);
    else {
      // Dual tower: every part at the glass; the front fan over A2 / B2 (rear fan, top fans, card, bay web and the PSUs
      // stay clear at any height, clearance and raise: tests/unit/cooler2.test.ts).
      const d = dualBoxes(s);
      for (const b of dualParts(d)) add(k, b, GLASS);
      if (d.fan) for (const r of ramBoxes(s.ramH)) add('coolRam', d.fan, r);
    }
  }
  // Tall RAM under the top fans of the AIO (they hang under the radiator; with a tower cooler they sit on the plate).
  if (s.cooler === 'aio' && (s.top === 'zb240' || s.top === 'lw120')) for (const r of ramBoxes(s.ramH)) add('ramTop', r, topFanBox(s.top, aioLayout(s)));
  return out;
}
