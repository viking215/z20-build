// Internal baffle (parts/chassis/baffle.ts; manual 1.2, 11.2, 11.6) and the fixed steel behind it, as boxes for the
// rules: what else has to keep clear of it. Case mm (x from the rear wall, y up from the floor, z from the mesh side).
// Pure, unit-tested (tests/unit/baffle.test.ts).
import type { Box } from './geom';
import { GLASS_Z } from './wall';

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
/** Fixed bar R2 and L1 screw into, under the upper plate. Only fig 1.2 draws it (baffle pulled off; rectified at the
 *  bar's plane z 181.3 with the fitted camera, registered on the drawn R1 / R2 / L1 holes, which sit 5.1 mm off in x
 *  there; ±3): y 269.7…278.7, rear end x ≈ 296, front end at the shell. Figs 10.1 (straight glass-side view) and
 *  1.4.1 do not draw it: conflict, owner to confirm. Model: y 270…278.5 (within 1.2); rear end cut at x 311.2, 0.2 off
 *  the own layouts' radiator end (x 311), whose box reaches z 181.75 (slot rows: assumption, topMount.ts ROWS), past
 *  the bar's back face, so 1.2's 296 would run 15 mm into it; front end 0.5 inside the shell (inner face x 368), as
 *  the baffle; corners R1 (1.2 draws ≈ 1.5). Glass face 0.2 off the baffle's back face, as the upper plate's. */
export const BAR = { x0: 311.2, x1: 367.5, y0: 270, y1: 278.5, z0: BAFFLE_Z - 0.2 - 1, z1: BAFFLE_Z - 0.2, r: 1 };
/** Holes R1, R2, L1 and the foot screw go into: Ø3.2, the screw's Ø3 (chassis/baffle.ts) + 0.2; the thread itself is
 *  not drawn. */
export const THREAD_D = 3.2;
