// Fixed steel at the glass opening's bottom edge (parts/chassis/glassFrame.ts draws it): the rim (a strip from the
// floor up), the rear gusset with the boss for the glass's lower rear thumb screw and its Phillips screw, a joggle
// that takes the rim behind the baffle, and the front gusset with the boss for the lower front thumb screw. Case mm
// (x from the rear wall, y up from the floor, z from the mesh side). Pure, unit-tested (tests/unit/glassFrame.test.ts).
// Sources, case mm:
// - owner photos of his case, glass off (rear-bottom and front-bottom corner): the rim and both gussets stand in front
//   of his bottom ZB-240 (Z20_PROJECT.md §6: z ≤ 181.5) and behind the glass; the strip runs from the case's bottom
//   edge up, 12.2 tall (owner, measured); the rear gusset's screw, top edge and corner gap are read off photo 1 at the
//   scale of that 12.2 (7.25 px/mm, ±0.5). Photo 2: the baffle's foot (chassis/baffle.ts: its countersunk Phillips
//   screw and its stepped notch) lies over the rim, the front boss stands on the plate behind it, inside the notch.
// - fig 10.1 (orthographic, glass side, no baffle; ±0.3): rear edge, chamfer foot, gusset edge x 12.1, both glass
//   screw bosses on the glass screw axes (parts/shell.ts GLASS_SCREW_*), the rim's section at x 324…343 where the
//   baffle's foot screw goes in (the floor tab of chassis/baffle.ts stands there).
import type { Box } from './geom';
import { GLASS_Z } from './geom';
import { REAR_WALL, GLASS_STUD } from './wall';
import { BAFFLE_Z } from './baffle';

/** Gap between parts that do not touch, mm. */
export const GAP = 0.2;
/** Sheet thickness: assumption (1 mm, as the other sheet parts). */
export const FRAME_T = 1;
/**
 * Main sheet (rim, rear gusset): glass-side face 0.2 off the glass. The photos put it between the owner's ZB-240
 * (z ≤ 181.5) and the glass (183): a 1 mm sheet 0.2 off the glass is at z 181.8…182.8, 0.3 in front of his ZB.
 */
export const FRAME_Z1 = GLASS_Z - GAP, FRAME_Z0 = FRAME_Z1 - FRAME_T;
/** Mesh-side face of the baffle (chassis/baffle.ts BAFFLE_Z; fixA: rules/baffle.ts). */
export { BAFFLE_Z }; // rules/baffle.ts (flush with the frame, owner 21.12.2026)
/** Sheet behind the baffle (front part of the rim, front gusset): 0.2 behind it, as the other fixed plates there. */
export const DEEP_Z1 = BAFFLE_Z - GAP, DEEP_Z0 = DEEP_Z1 - FRAME_T;
/** Rim: the floor's edge turned up along the glass side. The owner's glass-side photo (glass off) shows one face from
 *  the opening's lower edge down to the case's bottom edge, without a seam, from the rear corner to x ≈ 350.5 (±1),
 *  where the front panel's 2 mm strip comes round the front corner (SHELL_END); the sheets here start on the floor's
 *  inner face (y 2) and parts/shell.ts ends the floor's edge in their plane. Top 12.2 over the case's bottom edge
 *  (owner, measured; 10.1 draws 12.1). */
export const RIM_Y = { y0: 2, y1: 12.2 } as const;
/** Where the front panel's strip ends on the bottom (the seam in the photo, scaled on the front-lower glass stud at
 *  9.63 px/mm, ±1): behind it the floor's glass-side edge lies in the rim's plane, in front of it the strip runs out
 *  to the glass like the top and the front. */
export const SHELL_END = 350.5;
/**
 * Rear gusset (photo 1, 10.1): rear edge x 4.8 (10.1), edge x 12.1 (10.1; photo 12.1) up to the top y 27 (photo 27.1;
 * 10.1 25.9, its top drawn 1.1 lower than the photo shows, and the screw head would reach 25.5); 45° chamfer from the
 * edge at y 21.7 (photo: 21.4…21.7) down to the rim's top, tangent to the boss's dimple as both figures draw it (10.1
 * reads it 1.6 lower). Corner R4 tangent to the rear and bottom edges: the photo's crescent gap to the shell's R6
 * corner closes at about (8.7, 3.6); 10.1 draws R3.6 with the bottom at y 4.
 */
export const GUSSET = { rear: 4.8, x: 12.1, top: 27, chamY: 21.7, r: 4 } as const;
/** Foot of the chamfer on the rim's top edge. */
export const CHAM_X = GUSSET.x + GUSSET.chamY - RIM_Y.y1;
/** Phillips screw in the rear gusset (photo 1, ±0.5): countersunk head Ø5.8 (photo 5.6…6.0) flush with the sheet; it
 *  holds the lower end of the PCI fixing strip's flange behind the gusset (chassis/rear.ts STRIP). Only the head is
 *  drawn. */
export const SCREW = { x: 8.1, y: 22.6, d: 5.8 } as const;
/** Its twin in the rear post's lower end: the PCI fixing strip (chassis/rear.ts) is held from the glass side by two
 *  screws, one through the gusset (SCREW) and one through the upper part of the wall's flange (fig 8.B.1: holes at
 *  the bottom of the upper part and in the lower part, ±3; level with the strip's upper ear screw, y 100.9). x and the
 *  head as the lower one (assumption). */
export const SCREW_UP = { x: SCREW.x, y: 100.9, d: SCREW.d } as const;
/**
 * Rear boss on the glass screw axis (parts/shell.ts GLASS_SCREW_X[0], _Y[0]): a pressed-in nut in a dimple, flush with
 * the sheet (photo 1: ring, raised nut, hole; the ZB right behind leaves no room for a boss behind the sheet). Dimple
 * Ø10.4 (10.1: ring 10.8 to the line's outer edge; photo 10.7…11.4), 0.4 deep (assumption); nut Ø5.8 (10.1 5.8,
 * photo 5.0) up to 0.2 off the glass; threaded hole Ø2.3 (10.1 1.9…2.3), blind (assumption).
 */
export const BOSS = { x: 13.0, y: 12.9, dimple: 10.4, dimZ: FRAME_Z1 - 0.4, d: GLASS_STUD.d, z1: GLASS_STUD.z1 } as const; // d, z1: the stud (rules/wall.ts GLASS_STUD)
/** Joggle (assumption: the rim has to get from in front of the fans to behind the baffle's foot, x ≥ 322.5): 45°, as
 *  long along x as the step in z (1.2 mm with the baffle flush with the frame), ending 0.2 before the foot. */
export const JOG = { x0: Math.round((322.3 - (FRAME_Z1 - DEEP_Z1)) * 10) / 10, x1: 322.3 } as const;
/**
 * Where the baffle's floor tab (chassis/baffle.ts: x 324…338, y 2…15, an assumption there) stands, the deep rim leaves
 * a gap 0.2 each side. In 10.1 and photo 2 that place is the rim itself, the baffle's foot screwed onto it: once
 * baffle.ts drops the tab, set this to null and the rim runs on with a hole for the foot screw.
 */
export const TAB_GAP: [number, number] | null = [323.8, 338.2];
/** Baffle's foot screw (chassis/baffle.ts FOOT, shank Ø3) and its hole in the rim, 0.2 round the shank (the thread is
 *  not drawn). */
export const FOOT_SCREW = { x: 331.9, y: 9.8, hole: 3.4 } as const;
/**
 * Front gusset behind the baffle: front edge 0.2 off the front wall's inner face (x 368), corner R5.8 round the shell's
 * R6 one (photo 2: its corner follows the shell's). Top: assumption, hidden behind the baffle; a 45° chamfer from the
 * rim's top at the tab gap's end up to y 20, so that the baffle's notch (x 339…367.5, up to y 12.7…17.8) shows only
 * plate (photo 2).
 */
export const FRONT = { x1: 368 - GAP, top: 20, r: 6 - GAP, cx: 362, cy: 8, chamX: 338.2 } as const;
/** Front boss: standoff on the glass screw axis (shell.ts GLASS_SCREW_X[1], _Y[0]) up to 0.2 off the glass, through the
 *  baffle's notch (photo 2: a standoff on the plate behind the baffle). Ø5.8 and the hole as the rear boss; blind hole
 *  1.5 deep (assumption); base 0.3 inside the plate (same part). It rises from a conical seat pressed out of the plate:
 *  photo 2 shows a ring about Ø9.5 (±1) round the nut, 10.1 draws a ring Ø10.3 there; Ø9.2 at the plate, coning in to
 *  the standoff 0.7 up (assumption); 0.3 inside the notch's edges in plan (tests). */
export const BOSS_F = {
  x: 357.1, y: 12.9, d: GLASS_STUD.d, z0: DEEP_Z1 - 0.3, z1: GLASS_STUD.z1, seat: 9.2, seatZ: DEEP_Z1 + 0.7,
} as const;

type P2 = [number, number];
/** Arc of radius r about (cx, cy) from angle a0 to a1 (radians), n steps. */
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number): P2[] {
  return Array.from({ length: n + 1 }, (_, i): P2 => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}
/** Circle as an n-gon, the same points the drawn lathe parts use (angle φ: x = cx + r sin φ, y = cy − r cos φ), so a
 *  part set in a hole meets its wall exactly. */
export const ring = (cx: number, cy: number, r: number, n: number): P2[] =>
  Array.from({ length: n }, (_, i): P2 => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)]);

const G = GUSSET, R = RIM_Y, F = FRONT;
/** Main sheet (counter-clockwise seen from the glass): rear gusset and the rim up to the joggle. */
export const MAIN: P2[] = [
  ...arc(G.rear + G.r, R.y0 + G.r, G.r, Math.PI, 1.5 * Math.PI, 8),
  [JOG.x0, R.y0], [JOG.x0, R.y1], [CHAM_X, R.y1], [G.x, G.chamY], [G.x, G.top], [G.rear, G.top],
];
/**
 * Rear post: the rear wall's flange along the glass opening's rear edge, fixed steel in the main sheet's plane (owner's
 * photo 1: the strip over the gusset lies level with it). Fig 10.1 (±0.3; 6.95 px/mm, wall's outer face and the case's
 * bottom edge as zero) and fig 1.3.3: from the PCI fixing strip's flange (the post's bottom end y 96.5, its free corner
 * R1.2) up to the seam under the top bracket's foot (y 249.4; chassis/topBracket.ts, the part above belongs to the
 * bracket); the gusset's edge line (x 12.1) up to y 212.2, a 45° chamfer in to x 5.8 at y 218.5, 5.8 wide above. From
 * the wall's inner face (x 0.2, chassis/rear.ts SH). Plain: 1.3.3 draws no holes in it (the pegs beside it there are
 * the tray's board standoffs). A full-size rear 120 (rules/topMount.ts REAR_FAN, z not measured) is drawn 0.2…0.35 into
 * its back face.
 */
export const POST = { x0: 0.2, wide: GUSSET.x, narrow: 5.8, y0: 96.5, y1: 249.4 - GAP, chamY: 218.5, r: 1.2 } as const;
/** Rear post's outline (counter-clockwise seen from the glass). */
export const POST_OUT: P2[] = [
  [POST.x0, POST.y0], ...arc(POST.wide - POST.r, POST.y0 + POST.r, POST.r, 1.5 * Math.PI, 2 * Math.PI, 4),
  [POST.wide, POST.chamY - (POST.wide - POST.narrow)], [POST.narrow, POST.chamY], [POST.narrow, POST.y1], [POST.x0, POST.y1],
];
/** The rear wall's edge strip beside the rear gusset, in the main sheet's plane: the owner's glass-side photo of his
 *  case (9.6 px/mm at that corner, scaled on the glass studs) shows solid steel from the wall's outer face 3.3 mm in
 *  (±0.4), a slot ≈ 0.5 wide and then the gusset; the model had an open gap from the wall's inner face to the gusset
 *  there (owner, 21.12.2026: "a hole"). Taken as the wall's flange, like the post above (what it is, a flange or a
 *  folded edge: not identified). x from the wall's inner face to 3.6; y from the shell's rear corner (its strip ends
 *  at y 8) to the gusset's top. */
export const WALL_FLANGE: Box = { x0: REAR_WALL, x1: 3.6, y0: 8, y1: GUSSET.top, z0: FRAME_Z0, z1: FRAME_Z1 };
/** The rear edge between the post's seam and the shell's top corner (y 249.4…287), in the main sheet's plane: the
 *  same photo shows the rear edge there as thick as the top panel's (both read 1.75 at 9.55 px/mm, the panel is 2),
 *  then a groove 0.5 wide and the top bracket's lip. The wall itself is 1 mm (rules/wall.ts), so one more millimetre
 *  of steel lies inside it at this edge: what it is (the wall's folded edge or the shell's strip running on down)
 *  is not identified; drawn in the frame's plane only. */
export const WALL_EDGE: Box = { x0: REAR_WALL, x1: 2, y0: 249.4, y1: 287, z0: FRAME_Z0, z1: FRAME_Z1 };
/** Joggle in plan (x, z), counter-clockwise seen from above: the main sheet's end down to the deep sheet's. */
export const JOG_XZ: P2[] = [[JOG.x0, FRAME_Z0], [JOG.x1, DEEP_Z0], [JOG.x1, DEEP_Z1], [JOG.x0, FRAME_Z1]];
const front = (x0: number): P2[] => [
  [x0, R.y0], ...arc(F.cx, F.cy, F.r, 1.5 * Math.PI, 2 * Math.PI, 8), [F.x1, F.top],
  [F.chamX + F.top - R.y1, F.top], [F.chamX, R.y1], ...(x0 < F.chamX ? [[x0, R.y1] as P2] : []),
];
/** Deep sheet behind the baffle: with the tab gap, a stub up to it and the front gusset after it; without, one piece. */
export function deepOutlines(gap: [number, number] | null): P2[][] {
  if (!gap) return [front(JOG.x1)];
  return [[[JOG.x1, R.y0], [gap[0], R.y0], [gap[0], R.y1], [JOG.x1, R.y1]], front(gap[1])];
}
export const DEEP = deepOutlines(TAB_GAP);

const zm = { z0: FRAME_Z0, z1: FRAME_Z1 }, zd = { z0: DEEP_Z0, z1: DEEP_Z1 };
/** The parts as boxes (outlines' bounds; the boss boxes reach from their sheet to their end face). */
export function frameBoxes(gap: [number, number] | null): Record<'rim' | 'gusset' | 'jog' | 'deep' | 'front' | 'bossF', Box> {
  return {
    rim: { x0: G.rear, x1: JOG.x0, y0: R.y0, y1: R.y1, ...zm },
    gusset: { x0: G.rear, x1: CHAM_X, y0: R.y1, y1: G.top, ...zm },
    jog: { x0: JOG.x0, x1: JOG.x1, y0: R.y0, y1: R.y1, z0: DEEP_Z0, z1: FRAME_Z1 },
    deep: { x0: JOG.x1, x1: gap ? gap[0] : F.chamX, y0: R.y0, y1: R.y1, ...zd },
    front: { x0: gap ? gap[1] : F.chamX, x1: F.x1, y0: R.y0, y1: F.top, ...zd },
    bossF: { x0: BOSS_F.x - BOSS_F.d / 2, x1: BOSS_F.x + BOSS_F.d / 2, y0: BOSS_F.y - BOSS_F.d / 2, y1: BOSS_F.y + BOSS_F.d / 2, z0: DEEP_Z1, z1: BOSS_F.z1 }, // seat: tested apart
  };
}
export const FRAME_BOXES = frameBoxes(TAB_GAP);

/** Overlap of a box, grown by `gap` each side, with each part: what it runs into or comes closer than `gap` to. */
export function frameHits(b: Box, gap = 0): { part: keyof typeof FRAME_BOXES; o: Box }[] {
  const out: { part: keyof typeof FRAME_BOXES; o: Box }[] = [];
  for (const [part, f] of Object.entries(FRAME_BOXES) as [keyof typeof FRAME_BOXES, Box][]) {
    const o = {
      x0: Math.max(b.x0 - gap, f.x0), x1: Math.min(b.x1 + gap, f.x1), y0: Math.max(b.y0 - gap, f.y0),
      y1: Math.min(b.y1 + gap, f.y1), z0: Math.max(b.z0 - gap, f.z0), z1: Math.min(b.z1 + gap, f.z1),
    };
    if (o.x1 > o.x0 + 1e-9 && o.y1 > o.y0 + 1e-9 && o.z1 > o.z0 + 1e-9) out.push({ part, o });
  }
  return out;
}
