// Plate U of the additional 3.5″ HDD mount (manual 7.B): the drive is screwed onto it through its bottom holes (F,
// 7.B.1), and it is screwed to the floor from below (A, 7.B.2) through the four round holes at x 253 / 345 (rules/floor.ts
// FLOOR_HOLES, 7.B.2u). parts/drives.ts draws it under DRIVE.hddAdd. Case mm. Pure, unit-tested
// (tests/unit/hddPlate.test.ts).
import { DRIVE, type Box } from './geom';
import { FLOOR_HOLES } from './floor';

const HDD = DRIVE.hddAdd;
/** 3.5″ drive's bottom holes (SFF-8301): 95.25 apart across the width, 3.175 in from each side; F screws go into the
 *  four of two rows (7.B.1). */
export const HDD_HOLES = { across: 95.25, inset: 3.175 } as const;
/** x of the F screws: the drive's bottom holes. */
export const F_X: [number, number] = [HDD.x0 + HDD_HOLES.inset, HDD.x1 - HDD_HOLES.inset];
/** A screws: the four floor holes under the plate (7.B.2u). */
export const U_FEET: [number, number][] = FLOOR_HOLES.slice(0, 4).map(([x, z]): [number, number] => [x, z]);
/**
 * Plate, 1 mm (assumption), 0.2 mm under the drive (DRIVE.hddAdd y0 8) and 0.2 inside its footprint along x, so the
 * drive sits on it with all four F holes over it (7.B.1: U under the drive). Across: z 62…146, 7.B.1 draws it about 87
 * wide with the floor screws ~21 inside its long edges (±8).
 */
export const U_PLATE: Box = { x0: HDD.x0 + 0.2, x1: HDD.x1 - 0.2, y0: 6.8, y1: 7.8, z0: 62, z1: 146 };
/** Feet the A screws go into, from 0.2 over the floor's inner face (y 2) up into the plate: round, on the floor holes,
 *  as large as the plate's rear edge allows (Ø5.6). 7.B.2 draws round feet Ø8.5 ±1.5 and 7.B.1 joggled tabs inside
 *  the F holes; Ø7 or more would stand out behind the drive into the 2×120 frames (reported). */
export const U_FOOT_D = 2 * (Math.min(...U_FEET.map(([x]) => x)) - U_PLATE.x0);
/** Plate and feet as boxes. */
export const U_BOXES: Box[] = [
  U_PLATE,
  ...U_FEET.map(([x, z]): Box => ({ x0: x - U_FOOT_D / 2, x1: x + U_FOOT_D / 2, y0: 2.2, y1: U_PLATE.y0, z0: z - U_FOOT_D / 2, z1: z + U_FOOT_D / 2 })),
];
