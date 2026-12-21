// Internal baffle (parts/chassis/baffle.ts; manual 1.2, 11.2, 11.6) and the fixed steel behind it, as boxes for the
// rules: what else has to keep clear of it. Case mm (x from the rear wall, y up from the floor, z from the mesh side).
// Pure, unit-tested (tests/unit/baffle.test.ts).
import type { Box } from './geom';
import { GLASS_Z, GLASS_STUD } from './wall';

/** The plate's glass-side face is flush with the case's frame, like the glass-side rim and the top bracket's lip:
 *  0.2 off the glass's inner face (rules/wall.ts GLASS_Z, 183), so the glass just lies on top (owner, 21.12.2026: the baffle comes out level
 *  with the frame, the glass is not recessed). Sheet 1 mm (assumption), so its mesh-side face is 181.8. It was
 *  181.5 (assumption: "within the room behind the glass") before. */
export const BAFFLE_T = 1, BAFFLE_Z = Math.round((GLASS_Z - 0.2 - BAFFLE_T) * 10) / 10;
const z = { z0: BAFFLE_Z, z1: BAFFLE_Z + BAFFLE_T };
/** The plate's outline (chassis/baffle.ts OUTLINE, figs 1.2, 11.2, 11.6, ±1) as three boxes that cover it: the wide
 *  upper part (from the 30° step at y 98.9…111 up), the narrower middle (rear edge x 332.6) and the foot with the
 *  slanted corner above it. */
export const BAFFLE: Box[] = [
  { x0: 311.5, x1: 367.5, y0: 98.9, y1: 292.5, ...z },
  { x0: 332.6, x1: 367.5, y0: 17.8, y1: 98.9, ...z },
  { x0: 322.5, x1: 339, y0: 4, y1: 28.5, ...z },
];
/** Fixed floor tab the foot screws into, bent up from the floor, 0.2 behind the plate (size: assumption,
 *  chassis/baffle.ts). */
export const FLOOR_TAB: Box = { x0: 324, x1: 338, y0: 2, y1: 15, z0: BAFFLE_Z - 0.2 - 1, z1: BAFFLE_Z - 0.2 };

/** Fixed plate under the top at the front glass corner, behind the baffle: it carries R1's thread and the upper glass
 *  screw boss (fig 1.2, baffle pulled off; fitted camera, rear edge 324.5 ±2) and its bottom edge runs on along the
 *  bracket's lip line, round the boss (fig 10.1, straight glass-side view, 279.8 ±0.5). Glass face 0.2 off the
 *  baffle's back face; front edge and top 0.5 inside the shell (inner faces x 368, y 293) as the baffle's. */
export const TOP_PLATE = { x0: 325.1, x1: 367.5, y0: 279.8, y1: 292.5, z0: BAFFLE_Z - 0.2 - 1, z1: BAFFLE_Z - 0.2, r: 5.5 };
/** Upper glass screw boss on it: on the glass screw axis (shell.ts 357.1, 281.2), Ø11.6 (fig 10.1, ±0.5), through
 *  the baffle's Ø12.5 hole to 0.2 mm off the glass's inner face (the print decal on the glass, shell.ts, is
 *  drawn 0.1 inside that face). */
export const BOSS = { x: 357.1, y: 281.2, d: 11.6, z1: Math.round((GLASS_Z - 0.2) * 10) / 10 };
/** What stands on the plate there is the glass stud (rules/wall.ts GLASS_STUD; the owner's photo shows the plate and
 *  the stud in the baffle's hole, no wide boss): BOSS stays as the ring fig 10.1 draws, kept as the upper plate's lobe. */
export const STUD = { x: BOSS.x, y: BOSS.y, d: GLASS_STUD.d, hole: GLASS_STUD.hole, z1: GLASS_STUD.z1 };
/** No fixed bar under the upper plate (owner, 21.12.2026): without the PSU bracket the baffle holds by two screws,
 *  R1 at the top and the foot. The bar fig 1.2 drew there (figs 10.1 and 1.4.1 do not) is bracket A's glass tab at
 *  P1, the manual's position in that figure. */
/** The plate's countersunk holes in two columns (fig 11.6: drawn as double rings, outer 8.2–8.3, inner 4.5–5, ±1):
 *  front column R1…R5, rear column L1…L4 at the heights of R2…R5. R1 screws into the upper plate. The four rows under
 *  R1 are the rows of bracket A's glass tab at P1…P4 (owner, 21.12.2026: the baffle's screws below the top one hold
 *  the PSU bracket; its tab holes, rules/psuMount.ts BR.tab, sit within 0.5 of these rows and 0.9 of these columns),
 *  so the pair at the bracket's row screws into the tab (rules/psuMount.ts baffleScrews). */
export const COL_R = 348.1, COL_L = 321.9;
export const ROWS_R = [287.4, 274.3, 260.4, 237.3, 211.1], ROWS_L = [274.3, 260.4, 237.3, 211.1];
/** Foot screw (11.6, rectified at z 181–182; 1.2 / 11.2 within 0.3). */
export const FOOT: [number, number] = [331.9, 9.8];
/** Holes R1, R2, L1 and the foot screw go into: Ø3.2, the screw's Ø3 (chassis/baffle.ts) + 0.2; the thread itself is
 *  not drawn. */
export const THREAD_D = 3.2;
