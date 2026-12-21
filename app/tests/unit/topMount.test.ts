import { describe, it, expect } from 'vitest';
import {
  PLATE, LIP_Y, BEND, TAB_Z, LIP_Z, LIP_TAB, STEEL, SLOT_W, SLOT_X, ROWS, PITCH, FAN_ZC, fanHoles, onSlot, X_MIN, xRange,
  RAD, RAD_X0, RAD_BOX, FAN_TOP, AIR_LIFT, fanX0, type Layout, LIP_X1, PLATE_X1, LIP_BOSS, FRONT_TAB, FRONT_NECK_Z,
  FIXED_TAB, BAFFLE_PLATE, TRAY_TAB, TRAY_SCREWS, COVER_TOP, earOf, REAR_HOLE, HEAD, SHANK_D, THREAD_HOLE,
  FRAME, topFanBox, REAR_FAN, rearFanBox, cornerOverlap, END_MIN, fanSlack, CLASH_MIN, fansIntoPsu, endsSoft,
} from '../../src/rules/topMount';
import { BAFFLE_Z } from '../../src/rules/baffle';
import { OWNER, type State } from '../../src/config/state';
import type { Box } from '../../src/rules/geom';

const SHELL_TOP = 293, GLASS = 183, TRAY = 2, GAP = 0.2;
const LAYOUTS: Layout[] = ['own', 'rear', 'front'];

describe('top bracket inside the shell', () => {
  it('plate under the top, bend inside the R6 corner, tab and lip off the tray and the glass', () => {
    expect(PLATE.y1).toBeLessThanOrEqual(SHELL_TOP - GAP);
    expect(PLATE.y1 - PLATE.y0).toBe(STEEL);
    expect(BEND.y + BEND.r1).toBe(PLATE.y1);
    expect(BEND.y + BEND.r0).toBe(PLATE.y0);
    expect(6 - BEND.r1).toBeGreaterThanOrEqual(GAP); // shell corner: inner radius 6 about the same centre
    expect(TAB_Z - TRAY).toBeCloseTo(GAP);
    expect(GLASS - LIP_Z).toBeCloseTo(GAP);
    expect(LIP_Y).toBeLessThan(PLATE.y0);
    // The lip's rear corner tab: 0.5 off the shell's rear face (x 2), corner (R6) and top (owner photo), over the bend.
    expect([LIP_TAB.x0 - 2, 6 - LIP_TAB.r, SHELL_TOP - LIP_TAB.y1]).toEqual([0.5, 0.5, 0.5]);
    expect(LIP_TAB.r).toBeGreaterThanOrEqual(BEND.r1);
    expect(LIP_TAB.x1).toBeGreaterThan(BEND.x);
  });
  it('slot rows: 10 mm apart on the tray side, 105 from C to G (120 pattern), 125 from A to G (140)', () => {
    expect(ROWS.B - ROWS.A).toBe(10);
    expect(ROWS.C - ROWS.B).toBe(10);
    expect(ROWS.G - ROWS.C).toBe(PITCH[120]);
    expect(Math.abs(ROWS.G - ROWS.A - PITCH[140])).toBeLessThanOrEqual(0.5);
    expect(ROWS.A - SLOT_W / 2).toBeGreaterThan(TAB_Z + STEEL);
    expect(ROWS.G + SLOT_W / 2).toBeLessThan(LIP_Z - STEEL);
    expect(SLOT_X[0][0]).toBeGreaterThanOrEqual(BEND.x);
  });
});

describe('fan holes', () => {
  it('two 120 fans: 105 pattern twice at 120 pitch', () => {
    expect(fanHoles(120, 2, 0, 100).map(([x]) => x)).toEqual([7.5, 7.5, 112.5, 112.5, 127.5, 127.5, 232.5, 232.5]);
    expect(fanHoles(120, 1, 10, 100)).toEqual([[17.5, 47.5], [17.5, 152.5], [122.5, 47.5], [122.5, 152.5]]);
  });
  it('140: 124.5 pattern', () => {
    expect(fanHoles(140, 1, 0, 0).map(([x, z]) => [x, z])).toEqual([[7.75, -62.25], [7.75, 62.25], [132.25, -62.25], [132.25, 62.25]]);
  });
  it('onSlot: on a row and clear of the slot ends', () => {
    expect(onSlot(30, ROWS.A)).toBe(true);
    expect(onSlot(30, ROWS.G + 0.25)).toBe(true);
    expect(onSlot(30, ROWS.G + 0.5)).toBe(false);
    expect(onSlot(SLOT_X[0][0] + 1, ROWS.B)).toBe(false);
    expect(onSlot(60, ROWS.C)).toBe(false); // between two pieces
  });
});

describe('free x range for two fans', () => {
  it('120 and 140 from the end of the bend', () => {
    const r = xRange(120)!, q = xRange(140)!;
    expect(r[0]).toBe(X_MIN);
    expect(r[1]).toBeCloseTo(47.8);
    expect(q[0]).toBe(X_MIN);
    expect(q[1]).toBeCloseTo(20.25);
  });
  it('one interval with the drawn field (the rear bend cuts it), null when nothing fits', () => {
    expect(xRange(120, -200)![0]).toBeCloseTo(5.3);
    expect(xRange(140, 100)).toBeNull();
  });
});

describe('radiator and fans on the bracket', () => {
  it('every screw of the radiator / the fans under it goes through a slot, in every layout', () => {
    for (const L of LAYOUTS) for (const [x, z] of fanHoles(120, 2, fanX0(L), FAN_ZC[120])) expect(onSlot(x, z), `${L} ${x} ${z}`).toBe(true);
  });
  it('without the radiator: 2×120 / ZB-240 and 2×140', () => {
    expect(fanX0('air')).toBe(28);
    expect(fanX0('air', 140)).toBe(14.2);
    for (const [x, z] of fanHoles(120, 2, fanX0('air'), FAN_ZC[120])) expect(onSlot(x, z)).toBe(true);
    for (const [x, z] of fanHoles(140, 2, fanX0('air', 140), FAN_ZC[140])) expect(onSlot(x, z)).toBe(true);
  });
  it('radiator: flush under the plate, clear of the lip, the rear bend and the flange', () => {
    expect(RAD_BOX.y1).toBeLessThanOrEqual(PLATE.y0 - 0.5); // fin face 0.3 above, 0.2 gap
    expect(RAD_BOX.y1 - RAD_BOX.y0).toBe(RAD.t);
    expect(RAD_BOX.z1 - RAD_BOX.z0).toBe(RAD.w);
    expect(RAD_BOX.z1).toBeLessThanOrEqual(LIP_Z - STEEL - GAP);
    expect(RAD_BOX.z0).toBeGreaterThan(TAB_Z + STEEL);
    for (const L of LAYOUTS) {
      const x0 = RAD_X0[L];
      // top rear edge of the box inside the bend's inner arc (the fin faces stop 25 mm short of the ends)
      expect(Math.hypot(BEND.x - Math.min(x0, BEND.x), RAD_BOX.y1 - BEND.y)).toBeLessThanOrEqual(BEND.r0 - GAP);
      expect(x0).toBeGreaterThanOrEqual(BEND.x - BEND.r0 + GAP);
    }
  });
  it('fans: under the radiator or 0.2 under the plate, inside the lip', () => {
    expect(FAN_TOP.air).toBeCloseTo(PLATE.y0 - GAP);
    expect(AIR_LIFT).toBeCloseTo(RAD.t + 0.8);
    expect(FAN_ZC[120] + 60).toBeLessThanOrEqual(LIP_Z - STEEL - GAP);
    // The rows are placed midway between the lip's inner face and the RAM diffuser's top z 57.2: the 124 mm radiator
    // 0.3 off each, the ZB-240 as drawn (123.3) 0.65.
    expect(FAN_ZC[120] + 62).toBeCloseTo(LIP_Z - STEEL - 0.3);
    expect(FAN_ZC[120] - 62).toBeCloseTo(57.2 + 0.3);
    const zb = topFanBox('zb240', 'own');
    expect(LIP_Z - STEEL - zb.z1).toBeCloseTo(0.65);
    expect(zb.z0 - 57.2).toBeCloseTo(0.65);
    expect(FAN_ZC[140] + 70).toBeLessThanOrEqual(LIP_Z - STEEL - GAP);
    expect(FAN_ZC[140] - 70).toBeGreaterThan(TAB_Z + STEEL);
    expect(fanX0('air', 140)).toBeGreaterThanOrEqual(X_MIN);
  });
});

describe('front end behind the baffle', () => {
  it('the lip ends 0.5 short of the baffle, the front tab and its screw head stay 0.2 behind its back face', () => {
    expect(BAFFLE_PLATE.x0 - LIP_X1).toBeCloseTo(0.5);
    expect(FRONT_TAB.x0).toBeGreaterThan(LIP_X1);
    expect(FRONT_TAB.x1).toBeGreaterThan(PLATE_X1);
    expect(FRONT_TAB.z1 + FRONT_TAB.head.h + FRONT_TAB.head.mark).toBeCloseTo(BAFFLE_Z - 0.2);
    expect(FRONT_TAB.z1 - FRONT_TAB.z0).toBe(STEEL);
    expect(FRONT_TAB.y0).toBe(LIP_Y);
    expect(FRONT_NECK_Z).toBeLessThan(FRONT_TAB.z0);
  });
  it('the screw sits on the tab with steel round its head and hole', () => {
    const [x, y] = FRONT_TAB.screw, r = FRONT_TAB.head.d / 2;
    expect(x - r).toBeGreaterThanOrEqual(FRONT_TAB.x0);
    expect(x + r).toBeLessThanOrEqual(FRONT_TAB.x1);
    expect(y - FRONT_TAB.hole / 2).toBeGreaterThan(FRONT_TAB.y0 + 1);
    expect(y + r).toBeLessThan(PLATE.y0);
  });
  it("the case's fixed tab: 0.2 behind the bracket's, under its plate, clear of the own radiator end", () => {
    expect(FIXED_TAB.z1).toBeCloseTo(FRONT_TAB.z0 - GAP);
    expect(FIXED_TAB.z1 - FIXED_TAB.z0).toBe(STEEL);
    expect(FIXED_TAB.y1).toBeCloseTo(PLATE.y0 - GAP);
    expect(FIXED_TAB.x0).toBeCloseTo(RAD_X0.own + RAD.len + GAP);
    expect(FIXED_TAB.x0).toBeLessThan(FRONT_TAB.x0);
    expect(FIXED_TAB.x1).toBeGreaterThan(FRONT_TAB.x1);
    expect(FIXED_TAB.thread).toBeCloseTo(SHANK_D + GAP);
    expect(FRONT_TAB.hole).toBeGreaterThan(SHANK_D);
    expect(FRONT_TAB.head).toBe(HEAD);
  });
  it('the radiator stays behind the lip end in every layout, under the tab', () => {
    for (const L of LAYOUTS) expect(RAD_X0[L] + RAD.len).toBeLessThanOrEqual(LIP_X1);
  });
  it("the rear-top glass stud stands on the lip in its pressed ring, out by the glass thickness (owner)", () => {
    expect(LIP_BOSS.z1 - LIP_Z).toBeCloseTo(3);
    expect(LIP_BOSS.dimDepth).toBeLessThan(STEEL);
    expect(LIP_BOSS.d).toBeLessThan(LIP_BOSS.dimple);
    const r = LIP_BOSS.dimple / 2;
    expect(LIP_BOSS.x - r).toBeGreaterThanOrEqual(BEND.x - BEND.r0 + 3);
    expect(LIP_BOSS.y + r).toBeLessThanOrEqual(PLATE.y0 - 3); // 3 mm of steel up to the plate
    // above the rear chamfer (x 4, y 265.3) → (26.4, LIP_Y)
    const yc = 265.3 + ((LIP_BOSS.x - 4) * (LIP_Y - 265.3)) / 22.4;
    expect(LIP_BOSS.y - r - yc).toBeGreaterThan(3);
  });
});

describe('tray-side tab and rear flange', () => {
  it("the tab's thread holes are the tray's screw points, with an ear of steel round each", () => {
    expect(TRAY_TAB.holes).toBe(TRAY_SCREWS);
    expect(TRAY_TAB.hole).toBe(THREAD_HOLE);
    for (const h of TRAY_TAB.holes) {
      const e = earOf(h), r = TRAY_TAB.hole / 2;
      expect(h[1] - r - e.y0).toBeCloseTo(TRAY_TAB.rim);
      expect(TRAY_TAB.rim).toBeGreaterThanOrEqual(1.2);
      expect(h[0] - r - e.x0).toBeGreaterThanOrEqual(TRAY_TAB.rim);
      expect(e.x1 - h[0] - r).toBeGreaterThanOrEqual(TRAY_TAB.rim);
      expect(e.x0).toBeGreaterThan(TRAY_TAB.x0);
      expect(e.x1).toBeLessThanOrEqual(TRAY_TAB.x1);
      expect(e.y0).toBeLessThan(TRAY_TAB.y0); // the ear reaches below the tab's edge
      expect(h[1] + HEAD.d / 2).toBeLessThan(PLATE.y0); // the head under the plate
    }
    expect(TRAY_TAB.x1).toBeLessThanOrEqual(259 - 0.5); // short of the plate's step it bends from
  });
  it("the rear ear stays 0.2 above the cover's strip (same plane on the tray); the strip holds the cover's bend", () => {
    const rear = earOf(TRAY_SCREWS[0]);
    expect(TRAY_SCREWS[0][0]).toBeLessThan(242.8); // over the strip (x 48.2…242.8, chassis/tray.ts)
    expect(TRAY_SCREWS[0][0]).toBeGreaterThan(48.2);
    expect(rear.y0 - COVER_TOP).toBeCloseTo(GAP);
    // cover's top wall: root y 280.3 on the strip's face z 7.3, 1 mm sheet sloping from (276.1, z 25): its outer face
    // crosses z 7.3 at y ≈ 281.33
    const dy = 280.3 - 276.1, dz = 7.3 - 25, L = Math.hypot(dy, dz), ty = dy / L, tz = dz / L, ny = -tz, nz = ty;
    const v = (7.3 - 25 - nz) / tz, top = 276.1 + ty * v + ny;
    expect(top).toBeCloseTo(281.33, 1);
    expect(COVER_TOP).toBeGreaterThan(top);
    expect(TRAY_SCREWS[1][0]).toBeGreaterThan(242.8); // the front one is past the strip's end
  });
  it("thumb-screw hole: 3 mm of steel, the foot clear of the rear fan and inside the lip's z", () => {
    expect(REAR_HOLE.rim).toBeGreaterThanOrEqual(3);
    for (const r of ['zb120', 'lw120'] as const) expect(REAR_HOLE.y - REAR_HOLE.d / 2 - REAR_HOLE.rim).toBeGreaterThan(rearFanBox(r).y1 + 0.2);
    expect(REAR_HOLE.z + REAR_HOLE.d / 2 + REAR_HOLE.rim).toBeLessThanOrEqual(LIP_Z);
  });
});

describe('fan frames: top fans of the AIO and the rear 120', () => {
  const sz = (b: Box) => [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0].map((v) => Math.round(v * 100) / 100);
  it('as parts/fans.ts draws them: spec sizes, lights and pads 0.15 proud', () => {
    expect(FRAME).toEqual({ lwT: 25, zbT: 28, zb240: [242, 123], proud: 0.15 });
    expect(sz(topFanBox('lw120', 'own'))).toEqual([240, 25.3, 120]);
    expect(sz(topFanBox('zb240', 'own'))).toEqual([242.3, 28.3, 123.3]);
    expect(topFanBox('lw120', 'rear').y1).toBe(FAN_TOP.aio);
    // On the 120 pattern: the ZB-240's frame centred on the two Light Wings' span.
    const a = topFanBox('lw120', 'front'), b = topFanBox('zb240', 'front');
    expect(a.x0).toBeCloseTo(fanX0('front'));
    expect((b.x0 + b.x1) / 2).toBeCloseTo((a.x0 + a.x1) / 2);
    expect(topFanBox('lw120', 'rear', 5).x0).toBeCloseTo(fanX0('rear') - 5);
    expect(sz(rearFanBox('lw120'))).toEqual([25.3, 120, 120]);
    expect(sz(rearFanBox('zb120'))).toEqual([28.3, 120.3, 120.3]);
    expect(rearFanBox('zb120', true).x1).toBeCloseTo(REAR_FAN.x0 + REAR_FAN.slim + FRAME.proud);
    expect([rearFanBox('lw120').y1, rearFanBox('zb120').y1]).toEqual([237, 237.15]);
  });
  it('rear top corner: only the ZB-240 meets a full-thickness rear fan, with the tubes to the front; not with a tower cooler', () => {
    const S = (o: Partial<State>) => ({ ...OWNER, cooler: 'aio', psu: 'SFXS', pos: 'P2', ...o }) as State;
    const c = (top: State['top'], rear: State['rear'], o: Partial<State> = {}) => cornerOverlap(S({ top, rear, ...o }));
    // 'front' layout: the frames from x 10.6 (ZB 9.45); in y the ZB-240 (bottom 234.7) runs into ZB-120 (top 237.15)
    // and Light Wings (237); the Light Wings 120 (bottom 237.7) clear both. Hiding a group changes nothing (no meshes).
    expect(c('zb240', 'zb120')).toBeCloseTo(2.45);
    expect(c('zb240', 'lw120')).toBeCloseTo(2.3);
    expect(c('lw120', 'zb120')).toBe(0);
    expect(c('lw120', 'lw120')).toBe(0);
    expect(c('zb240', 'zb120', { psu: 'ATX', pos: 'P4' })).toBeCloseTo(2.45);
    // Tubes to the rear (fans from x 43.6, slim rear fan) and the own layout (from 34): clear.
    expect(c('zb240', 'zb120', { psu: 'ATX', pos: 'P2' })).toBe(0);
    expect(c('zb240', 'zb120', { psu: 'A' })).toBe(0);
    expect(c('zb240', 'zb120', { cooler: 'air' })).toBe(0);
    expect(c('zb240', 'f92')).toBe(0);
    expect(c('none', 'zb120')).toBe(0);
    expect(c('lw140', 'zb120')).toBe(0);
    // Within the unmeasured end lengths the ZB-240 starts at most at x 26.1 − 1.15: still over both rear fans.
    const x0 = RAD_X0.front + RAD.len - 240 - END_MIN.fit - FRAME.proud - 1;
    expect(x0).toBeLessThan(rearFanBox('lw120').x1 - CLASH_MIN);
  });
});

describe("the radiator's unmeasured end lengths", () => {
  it('41 mm outside the frames; the drawn fittings keep them 21.5 off that end; how far the fans may move back', () => {
    expect(RAD.fitEnd + RAD.plainEnd + 240).toBe(RAD.len);
    expect(END_MIN).toEqual({ fit: 21.5, plain: 0 });
    expect(281 - (298 - 30) + 17 / 2).toBe(END_MIN.fit); // parts/aio.ts FIT: x 298 (Ø17) on the own radiator x 30…311
    expect([fanSlack('own'), fanSlack('rear'), fanSlack('front')]).toEqual([0, 15.5, 4]);
  });
  // ATX at P2 as drawn (parts/psu.ts): block from x 277.5 under its top y 256, bracket A x 272…366 on it, 2 mm.
  const block: Box = { x0: 277.5, x1: 363.5, y0: 116, y1: 256, z0: 10, z1: 160 };
  const bracket: Box = { x0: 272, x1: 366, y0: 256, y1: 258, z0: 4, z1: 166 };
  it('top fans into the PSU: as drawn, and the least shift back that clears every part', () => {
    const r = (o: { now: number; need: number | null }) => [Math.round(o.now * 100) / 100, o.need];
    // Light Wings: 6.1 into the block; off the bracket once their front end is at 272.3 (272 + CLASH_MIN).
    expect(r(fansIntoPsu('lw120', 'rear', [block, bracket]))).toEqual([6.1, 11.3]);
    expect(r(fansIntoPsu('zb240', 'rear', [block, bracket]))).toEqual([7.25, 12.5]);
    expect(r(fansIntoPsu('lw120', 'rear', []))).toEqual([0, 0]);
    // A part the fans cannot get off within the slack (4 mm in the 'front' layout).
    expect(r(fansIntoPsu('lw120', 'front', [{ ...block, x0: 245 }]))).toEqual([5.6, null]);
  });
  it("'!' instead of ✗ only where the table allows the position, the fans clash and the end lengths can clear them", () => {
    const f = { now: 6.1, need: 11.3 };
    expect(endsSoft(true, f)).toBe(true);
    expect(endsSoft(false, f)).toBe(false);
    expect(endsSoft(true, { now: 6.1, need: null })).toBe(false);
    expect(endsSoft(true, { now: CLASH_MIN, need: 0 })).toBe(false);
  });
});
