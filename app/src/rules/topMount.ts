// Top radiator / fan bracket: its slot field and the screw holes of what hangs under it. Case mm (x from the rear
// wall, y up from the floor, z from the mesh side). Pure, unit-tested; chassis/topBracket.ts draws the bracket,
// parts/aio.ts and parts/fanSet.ts place the radiator and the fans with it.
import { BAFFLE, BAFFLE_Z } from './baffle';
import type { Box } from './geom';
import { REAR_WALL, GLASS_Z, GLASS_STUD } from './wall';
import type { State } from '../config/state';

/** Plate, 1 mm steel. Top 292: the line drawn 1.1 mm under the shell's inner face in the straight side views (figs
 *  5.S, 8.A.4s, 10.1, measured ±0.5; the shell's 2 mm reads 2.0 in the same views). Shell inner face 293. */
export const PLATE = { y0: 291, y1: 292 } as const;
/** Glass-side lip: bottom edge y 280.4 (figs 5.S, 8.A.4s, 10.1, ±0.5); 11.6 deep (fig 1.4.3 reads 12.5, ±1). */
export const LIP_Y = 280.4;
/** Rear bend, concentric with the shell's R8 corner (inner radius 6 about x 8, y 287): radii 4…5, 1 mm off the shell. */
export const BEND = { x: 8, y: 287, r0: 4, r1: 5 } as const;
/** Lip's rear corner, a flat tab cut closer to the shell than the bends behind it. The owner's glass-side photo of his
 *  case (glass off, 9.55 px/mm on the glass studs; the top panel's 2 mm edge reads 1.75 there): the dark groove
 *  between the lip and the shell is 0.5…0.6 wide down the rear edge and round the corner as far as x 18.4 (±0.5),
 *  where the lip's top edge steps down; from there on it is 1.1 (the plate's line, PLATE). So: rear edge and corner
 *  arc 0.5 off the shell's inner faces (x 2, R6 about BEND's centre, y 293), top y 292.5 as far as x 18.4. */
export const LIP_TAB = { x0: 2.5, r: 5.5, y1: 292.5, x1: 18.4 } as const;
/** Tray-side tab 0.2 mm off the tray (inner face z 2, chassis/tray.ts TRAY.z1), lip 0.2 mm off the glass (inner face
 *  rules/wall.ts GLASS_Z); 1 mm steel. */
export const TAB_Z = 2.2, LIP_Z = Math.round((GLASS_Z - 0.2) * 10) / 10, STEEL = 1;
/** Lip's front end: x 311 (fig 10.1, straight glass-side view, ±0.5), 0.5 behind the baffle's rear edge (x 311.5):
 *  the lip lies in front of the baffle's plane, so it has to stop short of it. */
export const LIP_X1 = 311;
/** Plate's front edge (fig 1.4.3, ±1). */
export const PLATE_X1 = 317;
/** Rear-top glass stud, on the bracket's lip (owner, 21.12.2026: three studs are on the frame, one on the radiator
 *  bracket; it comes out with the bracket): on the glass screw axis (shell.ts 13.0, 281.2), in a pressed ring Ø10.4
 *  0.4 deep like the rear-bottom one (photo Ø10.5; fig 10.1 draws a ring Ø11.6 there, ±0.5); the stud itself:
 *  rules/wall.ts GLASS_STUD. */
export const LIP_BOSS = { x: 13, y: 281.2, dimple: 10.4, dimDepth: 0.4, d: GLASS_STUD.d, hole: GLASS_STUD.hole, z1: GLASS_STUD.z1 } as const;

/** Pan-head screw head used for the bracket's own screws (front tab, tray tab): Ø6.9 (fig 10.1 ring round the front
 *  screw, ±0.5), 1.2 high (assumption), the cross recess drawn as a 0.05 mark on it (topBracket.ts); shank Ø3 (M3
 *  class, assumption). */
export const HEAD = { d: 6.9, h: 1.2, mark: 0.05 } as const, SHANK_D = 3;
/** Hole a screw threads into: drawn as the shank + 0.2, the thread itself is not drawn. */
export const THREAD_HOLE = SHANK_D + 0.2;

/** Front tab: bent down from the plate's front glass-side corner, parallel to the glass, behind the baffle. It cannot
 *  lie in the lip's plane: the baffle's plate (the same plane, flush with the lip: the lip stops at x 311, the plate starts at 311.5) is there from x 311.5 on, and the
 *  baffle comes off first (manual 1.2 → 1.4), so whatever holds the bracket at the front is behind it; fig 1.2 shows
 *  the tab with its screw once the baffle is off, fig 11.6 with the baffle on shows nothing there. x, y: fig 10.1
 *  (straight glass-side view, ±0.5): the tab x 312.8…322.9 down to the lip's line, the screw at (318.9, 284.0) (fig
 *  1.2 with the fitted camera: 318…320.7, 283.5…285). The screw goes in from the glass side (fig 1.4.1: unscrewed
 *  toward the glass), its head (with the mark) 0.2 off the baffle's back face; the tab right behind it, 1 mm steel. */
export const FRONT_TAB = {
  x0: 312.8, x1: 322.9, y0: LIP_Y, screw: [318.9, 284] as [number, number], head: HEAD, hole: 3.4,
  z1: BAFFLE_Z - 0.2 - HEAD.mark - HEAD.h, z0: BAFFLE_Z - 0.2 - HEAD.mark - HEAD.h - STEEL,
} as const;
/** The plate reaches forward to the front tab over z 165…: assumption (not drawn; as wide as the tab is long). */
export const FRONT_NECK_Z = 165;
/** Fixed tab of the case the front screw goes into: fig 10.1 draws it round the bracket's tab, x 311.0…325.1,
 *  y 279.3…291.4 (±0.5; the rear edge kept 0.2 off the own layout's radiator end x 311, the top 0.2 under the
 *  bracket's plate); 0.2 behind the bracket's tab; it joins the fixed upper plate (rules/baffle.ts TOP_PLATE) at
 *  x 325.1. */
export const FIXED_TAB = {
  x0: 311.2, x1: 325.1, y0: 279.3, y1: PLATE.y0 - 0.2, z0: FRONT_TAB.z0 - 0.2 - STEEL, z1: FRONT_TAB.z0 - 0.2, thread: THREAD_HOLE,
} as const;
/** The baffle's plate, for the clearance checks. */
export const BAFFLE_PLATE = BAFFLE[0];

/** Two screws from the mesh side through the tray into the bracket's tray-side tab (figs 1.3.1, 1.4.2, 5.4: the
 *  screw lines end in the tray's holes). Tray holes unprojected onto the tray plane with the fitted cameras and
 *  corrected on the cable cover's rivets: rear x 72.4…72.8, y 283.4…284.3; front x 253.3…254.2, y 283.6…283.9
 *  (±1 mm); the drawn screw heads read rear (71, 285), front (254, 284) (±1.5). Rear y 284.5: within both readings,
 *  and it leaves 1.2 mm of steel under the bracket's thread hole above the cover's strip (COVER_TOP). The tray's Ø4
 *  holes (chassis/tray.ts) and the bracket's thread holes are on these points. */
export const TRAY_SCREWS: [number, number][] = [[72.5, 284.5], [254, 284]];
/** Top edge of the cable cover's strip on the tray (chassis/tray.ts CH.flange): it has to hold the cover's top wall,
 *  whose bend reaches y 281.33 on the strip's face (root y 280.3, fig 10.1, 1 mm sheet); assumption otherwise (the
 *  strip is hidden behind the lip in fig 10.1). */
export const COVER_TOP = 281.5;
/** Tray-side tab: the plate's middle edge bent down to y 285.5 (assumption), with an ear down under each screw: the
 *  thread hole with 1.2 mm of steel below it (the rear ear 0.2 above the cover's strip, which lies in the same plane
 *  on the tray), 3.5 beside it. It ends at x 258.5, short of the plate's step at 259 (fig 1.4.3). */
export const TRAY_TAB = { x0: 40, x1: 258.5, y0: 285.5, holes: TRAY_SCREWS, hole: THREAD_HOLE, rim: 1.2 } as const;
/** Ear under a tray-tab hole. */
export const earOf = ([x, y]: [number, number]) => {
  const w = TRAY_TAB.hole / 2 + 3.5;
  return { x0: x - w, x1: Math.min(x + w, TRAY_TAB.x1), y0: y - TRAY_TAB.hole / 2 - TRAY_TAB.rim };
};

/** Rear flange: the thumb screw from the rear (manual 5.3) at z 176.7, y 252.5 (fig 1.4.1: the drawn screw axis
 *  meets the rear wall there; rear wall rectified with the fitted camera, ±1.5), Ø5 (assumption) with 3 mm of steel
 *  round it (the foot ends in an arc round the hole, as the inset of fig 5.2 draws it). */
export const REAR_HOLE = { z: 176.7, y: 252.5, d: 5, rim: 3 } as const;

/** Slot field, 4 mm wide slots. Five pieces per row, the same split in every row (fig 1.4.3, bracket pulled out,
 *  rectified at 4×, ±1 mm; the first piece starts at the end of the rear bend). */
export const SLOT_W = 4;
export const SLOT_X: [number, number][] = [[8.2, 57.3], [65.8, 105.3], [113.65, 179.65], [188, 227.65], [235.8, 294.5]];
/** Rows: three on the tray side 10 mm apart and one on the glass side; spacings as drawn (fig 1.4.3: 10, 10,
 *  105.05 from C to G, ±0.5). The drawing puts the edge of slot G ≈ 2 mm from the lip's bend (G ≈ 178.3…178.5),
 *  where no 240 radiator, 120 or 140 fan could use it (they would run 5–8 mm into the lip): a plain 120 / 140 frame
 *  needs G ≤ 174.6, i.e. ≥ 3.9 mm nearer the tray. The field is placed midway between the lip's inner face (z 181.8
 *  with the 3 mm glass) and the RAM's diffuser (top z 57.2, parts/ram.ts) under the radiator (assumption): 6 mm nearer
 *  the tray than drawn (a second rectification of fig 1.4.3 read 6.35…7.25). The 124 mm radiator clears both by 0.3,
 *  the ZB-240 as drawn (FRAME, 123.3) by 0.65. (With the glass taken 2.5 mm the rows were 0.25 nearer the glass.) */
export const ROWS = { A: 47, B: 57, C: 67, G: 172 } as const;
/** How much nearer the tray than drawn the rows are placed (the assumption above), mm. */
export const ROWS_SHIFT = 6;

/** Fan sizes and their hole spacing (per spec): 120 → 105 × 105, 140 → 124.5 × 124.5. A 240 radiator and a dual
 *  frame (ZB-240) carry the 120 pattern twice at 120 mm pitch. */
export type Size = 120 | 140;
export const PITCH: Record<Size, number> = { 120: 105, 140: 124.5 };
/** Fan centre lines (z): 120 on rows C and G, 140 on A and G (125 apart, the 124.5 holes sit 0.25 off the rows). */
export const FAN_ZC: Record<Size, number> = { 120: (ROWS.C + ROWS.G) / 2, 140: (ROWS.A + ROWS.G) / 2 };

/** Screw: Ø3.5 in the 4 mm slot (assumption, M4 / 6-32 class); its centre 2 mm clear of a slot end. */
const SCREW_R = 1.75, END = SLOT_W / 2;

/** Screw holes (x, z) of n fans of a size in a row, the first frame edge at x0, centred on zc. */
export function fanHoles(size: Size, n: number, x0: number, zc: number): [number, number][] {
  const m = (size - PITCH[size]) / 2, h = PITCH[size] / 2, r: [number, number][] = [];
  for (let i = 0; i < n; i++) for (const x of [x0 + i * size + m, x0 + (i + 1) * size - m]) r.push([x, zc - h], [x, zc + h]);
  return r;
}

/** Does a screw at (x, z) pass through a slot? */
export function onSlot(x: number, z: number): boolean {
  const row = Object.values(ROWS).some((r) => Math.abs(z - r) <= SLOT_W / 2 - SCREW_R + 1e-9);
  return row && SLOT_X.some(([a, b]) => x >= a + END - 1e-9 && x <= b - END + 1e-9);
}

/** Nothing under the plate may reach into the rear bend: x ≥ 8.2. */
export const X_MIN = BEND.x + 0.2;

/** Widest interval of x0 (first frame edge) for which every hole of 2 fans of a size sits on a slot. */
export function xRange(size: Size, xMin = X_MIN): [number, number] | null {
  let s: [number, number][] = [[xMin, Infinity]];
  for (const [o] of fanHoles(size, 2, 0, 0)) {
    const n: [number, number][] = [];
    for (const [a, b] of SLOT_X)
      for (const [p, q] of s) {
        const lo = Math.max(p, a + END - o), hi = Math.min(q, b - END - o);
        if (hi >= lo) n.push([lo, hi]);
      }
    s = n;
  }
  const w = s.map(([a, b]) => b - a);
  return s.length ? s[w.indexOf(Math.max(...w))] : null;
}

/** EK-Nucleus CR240 (Z20_PROJECT.md): 281 × 124 × 27; the fans' frames 4 mm from the plain end tank and 37 mm from
 *  the one with the fittings: assumption, as in the own layout since v47 (not measured: Z20_PROJECT.md §12, item 10;
 *  the limits the drawing sets: END_MIN). With the fittings at the rear (layout 'rear') this puts the fans' front
 *  end at x 283.6, which is why an ATX at P2 meets them; fig 5.S draws a shorter generic radiator (fans x ≈ 23…264). */
export const RAD = { len: 281, w: 124, t: 27, plainEnd: 4, fitEnd: 37 } as const;
export type Layout = 'own' | 'rear' | 'front';
/** Radiator rear end: as built x 30 (owner); stock mounts pushed back against the bracket's rear bend (manual
 *  fig 5.1): its top edge 0.2 mm off the bend's inner arc, x 6.6 (fig 5.S draws a generic radiator's end at 11.1 ±1.5).
 *  With the tubes to the front a full-thickness rear 120 then meets the ZB-240's frame (cornerOverlap). */
export const RAD_X0: Record<Layout, number> = { own: 30, rear: 6.6, front: 6.6 };
/** Radiator box: flush under the plate (0.5 mm for the fin faces), z on the 120 pattern C/G. */
export const RAD_BOX = {
  y0: PLATE.y0 - 0.5 - RAD.t, y1: PLATE.y0 - 0.5, z0: FAN_ZC[120] - RAD.w / 2, z1: FAN_ZC[120] + RAD.w / 2,
} as const;
/** Top of the fans: under the radiator (fin face 0.3 below it, 0.2 gap), or on the plate without it (0.2 gap). */
export const FAN_TOP = { aio: RAD_BOX.y0 - 0.5, air: PLATE.y0 - 0.2 } as const;
/** How far the fans rise when there is no radiator. */
export const AIR_LIFT = FAN_TOP.air - FAN_TOP.aio;

/** First frame edge (x) of the top fans: on the radiator's pattern, or without it centred on the slot range. */
export function fanX0(L: Layout | 'air', size: Size = 120): number {
  if (L !== 'air') return RAD_X0[L] + (L === 'rear' ? RAD.fitEnd : RAD.plainEnd);
  const r = xRange(size) as [number, number];
  return Math.round(((r[0] + r[1]) / 2) * 10) / 10;
}

/** AIO layout for the PSU mount: own layouts as built; the stock mounts take the tubes to the front with the SFX on
 *  the side or the vertical mount in P4, to the rear otherwise. */
export function aioLayout(s: { psu: string; pos: string }): Layout {
  if (s.psu === 'A' || s.psu === 'B') return 'own';
  return s.psu === 'SFXS' || s.pos === 'P4' ? 'front' : 'rear';
}

/** Fan frames as parts/fans.ts draws them: be quiet! Light Wings 120 × 120 × 25 (per spec); Jonsbo ZB 28 deep,
 *  ZB-240 242 × 123, ZB-120 120 × 120 (owner's parts table, Z20_PROJECT.md); rings, pads and lights PROUD of the
 *  faces, the ZB's side lights of its sides too (assumption, as fans.ts PROUD). */
export const FRAME = { lwT: 25, zbT: 28, zb240: [242, 123], proud: 0.15 } as const;
/** How deep two boxes run into each other: the smallest of their overlaps along x, y, z (as geom.ts depth), 0 if none. */
const into = (a: Box, b: Box): number =>
  Math.max(0, Math.min(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0)));

/** Top fans under the radiator (AIO), mm: 2 × 120 Light Wings or the ZB-240 frame on the 120 pattern (one frame over
 *  both rotors: assumption, parts/fanSet.ts), hung from FAN_TOP.aio; `back` mm nearer the rear wall than drawn. */
export function topFanBox(top: 'zb240' | 'lw120', L: Layout, back = 0): Box {
  const zb = top === 'zb240', x0 = fanX0(L) - back, p = FRAME.proud, s = zb ? p : 0, t = (zb ? FRAME.zbT : FRAME.lwT) + 2 * p;
  const [l, w] = zb ? FRAME.zb240 : [240, 120], x = x0 + 120 - l / 2 - s;
  return { x0: x, x1: x + l + 2 * s, y0: FAN_TOP.aio - t, y1: FAN_TOP.aio, z0: FAN_ZC[120] - w / 2 - s, z1: FAN_ZC[120] + w / 2 + s };
}

/** Rear 120 as the model places it (Z20_PROJECT.md parts table; parts/fanSet.ts): from the rear wall's inner face
 *  x 1, centre y 177, z 122.5 (not measured); with the tubes to the rear (layout 'rear') the model's slim one, 15
 *  deep (assumption, config/apply.ts). */
export const REAR_FAN = { x0: REAR_WALL, y: 177, z: 122.5, size: 120, slim: 15 } as const;
export function rearFanBox(rear: 'zb120' | 'lw120', slim = false): Box {
  const zb = rear === 'zb120', p = FRAME.proud, s = zb ? p : 0, h = REAR_FAN.size / 2 + s;
  const t = slim ? REAR_FAN.slim : zb ? FRAME.zbT : FRAME.lwT;
  return { x0: REAR_FAN.x0 - p, x1: REAR_FAN.x0 + t + p, y0: REAR_FAN.y - h, y1: REAR_FAN.y + h, z0: REAR_FAN.z - h, z1: REAR_FAN.z + h };
}

/** Top fans of the AIO against the rear 120 at the rear top corner: how deep their frames run into each other, mm (the
 *  smallest of the three axes; 0 when clear, without either fan or with a tower cooler, whose fans sit on the plate,
 *  AIR_LIFT higher). Only the 'front' layout brings them over the rear fan; that holds within the end lengths too
 *  (END_MIN: the fans start at x 6.6…26.1, the rear fan's frame ends at 26.15 / 29.15). */
export function cornerOverlap(s: Pick<State, 'cooler' | 'top' | 'rear' | 'psu' | 'pos'>): number {
  if (s.cooler !== 'aio' || (s.top !== 'zb240' && s.top !== 'lw120') || (s.rear !== 'zb120' && s.rear !== 'lw120')) return 0;
  const L = aioLayout(s);
  return into(topFanBox(s.top, L), rearFanBox(s.rear, L === 'rear'));
}

/** The CR240's 41 mm outside its fans' frames (len − 240) is fitEnd + plainEnd, not measured. Limits the drawing
 *  sets: the fittings as drawn (parts/aio.ts FIT: Ø17, centres 11 and 13 mm from that end) keep the frames 21.5 off
 *  it; the plain end ≥ 0. */
export const END_MIN = { fit: 21.5, plain: 0 } as const;
/** How much nearer the rear wall than drawn the top fans may sit within END_MIN, mm (own layout: as built). */
export const fanSlack = (L: Layout): number => (L === 'own' ? 0 : L === 'rear' ? RAD.fitEnd - END_MIN.fit : RAD.plainEnd - END_MIN.plain);
/** Overlaps up to this are not reported (check/clash.ts counts from 0.3 mm). */
export const CLASH_MIN = 0.3;

/** Top fans of the AIO against the stock PSU's solid parts (boxes, case mm): the deepest overlap of their frames as
 *  drawn (now) and the least shift toward the rear wall that clears all of them, in 0.1 mm (need; null when even
 *  fanSlack does not). */
export function fansIntoPsu(top: 'zb240' | 'lw120', L: Layout, solid: Box[]): { now: number; need: number | null } {
  const at = (b: number) => Math.max(0, ...solid.map((q) => into(topFanBox(top, L, b), q)));
  const now = at(0), max = Math.round(fanSlack(L) * 10);
  for (let i = 0; i <= max; i++) if (at(i / 10) <= CLASH_MIN + 1e-9) return { now, need: i / 10 };
  return { now, need: null };
}
/** '!' instead of ✗ for the top fans' clash with the stock PSU: the manual's table allows the position and the fans
 *  clear the PSU somewhere within the radiator's unmeasured end lengths. */
export const endsSoft = (inTable: boolean, f: { now: number; need: number | null }): boolean => inTable && f.now > CLASH_MIN && f.need !== null;
