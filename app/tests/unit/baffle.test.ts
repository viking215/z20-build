import { describe, it, expect } from 'vitest';
import { BAFFLE, BAFFLE_Z, BAFFLE_T, FLOOR_TAB, TOP_PLATE, BAR, BOSS, THREAD_D } from '../../src/rules/baffle';
import { overlap, psuBoxes, DRIVE, FRONT_FAN, type Box } from '../../src/rules/geom';
import { CHOICES, OWNER, type State } from '../../src/config/state';
import {
  LIP_X1, LIP_Z, STEEL, PLATE, FRONT_TAB, FIXED_TAB, RAD, RAD_X0, RAD_BOX, topFanBox, type Layout,
} from '../../src/rules/topMount';

const GAP = 0.2;
/** Box a grown by g on every side. */
const grow = (a: Box, g: number): Box => ({ x0: a.x0 - g, x1: a.x1 + g, y0: a.y0 - g, y1: a.y1 + g, z0: a.z0 - g, z1: a.z1 + g });
/** The baffle, its floor tab and the fixed steel behind it at the top, as boxes: the upper plate, the bar, the boss,
 *  the tab the bracket's front screw goes into and the 1 mm jog joining it to the plate (chassis/baffle.ts). */
const FIXED: Box[] = [
  ...BAFFLE,
  FLOOR_TAB,
  TOP_PLATE,
  BAR,
  { x0: BOSS.x - BOSS.d / 2, x1: BOSS.x + BOSS.d / 2, y0: BOSS.y - BOSS.d / 2, y1: BOSS.y + BOSS.d / 2, z0: TOP_PLATE.z1, z1: BOSS.z1 },
  FIXED_TAB,
  { x0: FIXED_TAB.x1, x1: FIXED_TAB.x1 + 1, y0: TOP_PLATE.y0, y1: FIXED_TAB.y1, z0: FIXED_TAB.z0, z1: TOP_PLATE.z0 },
];
/** Clear of all of them by at least GAP (boxes grown by just under GAP must not overlap). */
const clear = (a: Box, of: Box[] = FIXED) => of.every((b) => !overlap(grow(a, GAP - 1e-6), b));

describe('baffle boxes', () => {
  it('plate 1 mm, glass-side face flush with the frame (0.2 off the glass; owner); floor tab, upper plate and bar 0.2 behind it', () => {
    for (const b of BAFFLE) expect([b.z0, b.z1]).toEqual([BAFFLE_Z, BAFFLE_Z + BAFFLE_T]);
    expect(BAFFLE_Z + BAFFLE_T).toBeCloseTo(183 - GAP);
    for (const b of [FLOOR_TAB, TOP_PLATE, BAR]) {
      expect(b.z1).toBeCloseTo(BAFFLE_Z - GAP);
      expect(b.z1 - b.z0).toBeCloseTo(1);
    }
  });
  it('fixed upper plate: boss through the Ø12.5 hole to 0.2 off the glass; thread holes for the Ø3 screws', () => {
    expect(TOP_PLATE.x0).toBe(FIXED_TAB.x1);
    expect(BOSS.d / 2).toBeLessThanOrEqual(12.5 / 2 - GAP);
    expect(BOSS.z1).toBeCloseTo(183 - GAP);
    expect(THREAD_D).toBeCloseTo(3 + GAP);
  });
  it('bar: under the upper plate, round R2 (348.1, 274.3) and L1 (321.9, 274.3) with steel to spare', () => {
    expect(BAR.y1).toBeLessThan(TOP_PLATE.y0);
    for (const [x, y] of [[348.1, 274.3], [321.9, 274.3]]) {
      expect(x - THREAD_D / 2).toBeGreaterThan(BAR.x0 + 1);
      expect(y - THREAD_D / 2).toBeGreaterThan(BAR.y0 + 1);
      expect(y + THREAD_D / 2).toBeLessThan(BAR.y1 - 1);
    }
    expect(BAR.x1).toBeLessThanOrEqual(368 - 0.5); // front panel's inner face
  });
});

describe('what stands near the baffle keeps clear of it and of the fixed steel', () => {
  it('stock and own PSU blocks with their cable room, all positions; drives', () => {
    const st = (p: Partial<State>): State => ({ ...OWNER, ...p });
    for (const psu of CHOICES.psu as State['psu'][])
      for (const pos of CHOICES.pos as State['pos'][])
        for (const atxLen of CHOICES.atxLen as number[]) for (const b of psuBoxes(st({ psu, pos, atxLen }))) expect(clear(b), `${psu} ${pos}`).toBe(true);
    for (const d of Object.values(DRIVE)) expect(clear(d)).toBe(true);
  });
  it("the own layouts' front 140", () => {
    expect(clear(FRONT_FAN)).toBe(true);
    expect(FRONT_FAN.x1 + 1.4).toBeLessThanOrEqual(368 - 0.2); // front panel's inner face; pads 1.4 proud (parts/fans.ts)
  });
  it('radiator and the fans under it, every layout', () => {
    for (const L of ['own', 'rear', 'front'] as Layout[]) {
      const rad = { x0: RAD_X0[L], x1: RAD_X0[L] + RAD.len, ...RAD_BOX };
      expect(clear(rad), L).toBe(true);
      for (const top of ['zb240', 'lw120'] as const) expect(clear(topFanBox(top, L)), L).toBe(true);
    }
  });
  it('top bracket: the lip stops short of the plate, the front tab and its screw head stay behind it', () => {
    expect(LIP_Z - STEEL).toBeLessThan(BAFFLE_Z + BAFFLE_T); // the lip is in front of the baffle's plane …
    expect(clear({ x0: 4, x1: LIP_X1, y0: 265, y1: PLATE.y1, z0: LIP_Z - STEEL, z1: LIP_Z })).toBe(true); // … so it ends before
    const t = FRONT_TAB, f = FIXED_TAB;
    expect(clear({ x0: t.x0, x1: t.x1, y0: t.y0, y1: PLATE.y1, z0: t.z0, z1: t.z1 + t.head.h })).toBe(true);
    expect(clear({ x0: LIP_X1, x1: t.x1, y0: PLATE.y0, y1: PLATE.y1, z0: 100, z1: t.z0 })).toBe(true); // plate there
    expect(clear({ x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, z0: f.z0, z1: f.z1 }, [...BAFFLE, BAR])).toBe(true);
  });
});
