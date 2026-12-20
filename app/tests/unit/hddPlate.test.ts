import { describe, it, expect } from 'vitest';
import { U_PLATE, U_FEET, U_FOOT_D, U_BOXES, F_X, HDD_HOLES } from '../../src/rules/hddPlate';
import { FLOOR_HOLES } from '../../src/rules/floor';
import { BOT, DRIVE, overlap, type Box } from '../../src/rules/geom';

const HDD = DRIVE.hddAdd;
/** Bottom fans as parts/fans.ts draws them in plan: Light Wings 0.8, ZB 0.9 (light strips) larger than BOT's boxes. */
const drawn = (k: keyof typeof BOT, d: number): Box => {
  const b = BOT[k].box!;
  return { ...b, x0: b.x0 - d, x1: b.x1 + d, z0: b.z0 - d, z1: b.z1 + d };
};

describe('plate U of the additional HDD mount (7.B)', () => {
  it('the drive (3.5″: 101.6 wide) on the plate, all four F holes (95.25 apart) over it', () => {
    expect(HDD.x1 - HDD.x0).toBeCloseTo(101.6);
    expect(F_X[1] - F_X[0]).toBeCloseTo(HDD_HOLES.across);
    for (const x of F_X) {
      expect(x - U_PLATE.x0).toBeGreaterThan(2.5);
      expect(U_PLATE.x1 - x).toBeGreaterThan(2.5);
    }
    expect(U_PLATE.x0 - HDD.x0).toBeCloseTo(0.2);
    expect(HDD.x1 - U_PLATE.x1).toBeCloseTo(0.2);
    expect(U_PLATE.z0).toBeGreaterThan(HDD.z0);
    expect(U_PLATE.z1).toBeLessThan(HDD.z1);
  });
  it('four feet on the floor holes its A screws go into (7.B.2u: x 253 / 345), inside the plate', () => {
    expect(U_FEET).toEqual([[253, 125.3], [345, 125.3], [253, 85.3], [345, 80.9]]);
    for (const [x, z] of U_FEET) expect(FLOOR_HOLES.some(([hx, hz]) => hx === x && hz === z)).toBe(true);
    for (const [, , d] of FLOOR_HOLES.slice(0, 4)) expect(U_FOOT_D).toBeGreaterThan(d + 1); // each covers its hole
    for (const [x, z] of U_FEET) {
      expect(x - U_FOOT_D / 2).toBeGreaterThanOrEqual(U_PLATE.x0 - 1e-9);
      expect(x + U_FOOT_D / 2).toBeLessThanOrEqual(U_PLATE.x1);
      expect(z - U_FOOT_D / 2).toBeGreaterThan(U_PLATE.z0);
      expect(z + U_FOOT_D / 2).toBeLessThan(U_PLATE.z1);
    }
    // The drive's centre is 1.8 forward of the floor screws' (rules/geom.ts DRIVE: within the drawings' ±2).
    expect((HDD.x0 + HDD.x1) / 2 - (253 + 345) / 2).toBeCloseTo(1.8);
    // 7.B.2 draws the feet Ø8.5 ±1.5: these are 1.4 under that (reported).
    expect(U_FOOT_D).toBeCloseTo(5.6);
  });
  it('between the floor (inner face y 2) and the drive (DRIVE.hddAdd y0), 0.2 off each', () => {
    expect(U_PLATE.y1).toBeCloseTo(HDD.y0 - 0.2);
    expect(U_PLATE.y1 - U_PLATE.y0).toBe(1);
    for (const b of U_BOXES.slice(1)) expect(b.y0).toBeCloseTo(2.2);
    expect(U_BOXES).toHaveLength(5);
  });
  it('the bottom fans the manual pairs with 7.B (pp. 17–19): clear as drawn, but the ZB-240 (reported)', () => {
    for (const k of ['lw140', 'lw120', 'lw120x2'] as const)
      for (const b of [HDD, ...U_BOXES]) expect(overlap(b, drawn(k, 0.8 + 0.2 - 1e-9)), k).toBeNull();
    expect(HDD.x0 - drawn('lw120x2', 0.8).x1).toBeCloseTo(0.2);
    // ZB-240: BOT's box ends at the drive (no clash in the rules); its frame is drawn 0.6, its light strips 0.9 into it.
    expect(overlap(HDD, BOT.zb240.box!)).toBeNull();
    expect(drawn('zb240', 0.9).x1 - HDD.x0).toBeCloseTo(0.9);
  });
});
