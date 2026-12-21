import { describe, it, expect } from 'vitest';
import {
  GAP, FRAME_T, FRAME_Z0, FRAME_Z1, DEEP_Z0, DEEP_Z1, BAFFLE_Z, RIM_Y, GUSSET, CHAM_X, SCREW, BOSS, JOG, TAB_GAP,
  FOOT_SCREW, FRONT, BOSS_F, MAIN, JOG_XZ, DEEP, deepOutlines, frameBoxes, FRAME_BOXES, frameHits, arc, ring, WALL_FLANGE, WALL_EDGE, POST, POST_OUT, SCREW_UP,
} from '../../src/rules/glassFrame';
import { overlap, BOT, GLASS_Z, DRIVE, supportBoxes, type Box } from '../../src/rules/geom';
import { GLASS_STUD, GLASS_T } from '../../src/rules/wall';
import { FEET } from '../../src/rules/floor';
import { U_BOXES } from '../../src/rules/hddPlate';

/** How much larger than BOT's boxes parts/fans.ts draws the bottom fans in plan: Light Wings frame bevel 0.8; ZB frame
 *  bevel 0.6 and its side light strips 0.9 out. Along y they are drawn to BOT's box (parts/fanSet.ts seat). */
const DRAWN_OUT = { lw: 0.15, zb: 0.15 }; // parts/fans.ts PROUD: lights and pads stand 0.15 out of the frames
const drawn = (k: keyof typeof BOT): Box => {
  const b = BOT[k].box!, d = BOT[k].zb ? DRAWN_OUT.zb : DRAWN_OUT.lw;
  return { ...b, x0: b.x0 - d, x1: b.x1 + d, z0: b.z0 - d, z1: b.z1 + d };
};
const FANS = ['zb240', 'lw140x2', 'lw120x2', 'lw140', 'lw120'] as const;
/** chassis/baffle.ts (fixA: rules/baffle.ts BAFFLE, FLOOR_TAB): plate z 181.8…182.8 as three boxes over its outline,
 *  the notch's edge round the lower front boss, the foot screw (shank Ø3 from 2 behind the plate), the floor tab
 *  (z 180.6…181.6, 0.2 behind the plate). */
const BZ = { z0: 181.8, z1: 182.8 };
const BAFFLE: Box[] = [
  { x0: 311.5, x1: 367.5, y0: 98.9, y1: 292.5, ...BZ },
  { x0: 332.6, x1: 367.5, y0: 17.8, y1: 98.9, ...BZ },
  { x0: 322.5, x1: 339, y0: 4, y1: 28.5, ...BZ },
];
const NOTCH: [number, number][] = [[339, 12.7], [348.8, 12.7], [354, 17.8], [367.5, 17.8]];
const FOOT_SHANK: Box = { x0: 331.9 - 1.5, x1: 331.9 + 1.5, y0: 9.8 - 1.5, y1: 9.8 + 1.5, z0: 179.8, z1: 182.8 };
const TAB = (z0: number): Box => ({ x0: 324, x1: 338, y0: 2, y1: 15, z0, z1: z0 + 1 });
const dSeg = ([px, py]: [number, number], [ax, ay]: [number, number], [bx, by]: [number, number]) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
};
/** Distance from a point to a closed outline's edges. */
const dEdge = (p: [number, number], o: [number, number][]) => Math.min(...o.map((a, i) => dSeg(p, a, o[(i + 1) % o.length])));

describe('the sheet in z: in front of the bottom fans, behind the glass and the baffle (owner photos)', () => {
  it('main sheet 1 mm, 0.2 off the glass and in front of the drawn ZB-240 (its side lights, z 181.35)', () => {
    expect(FRAME_Z1 - FRAME_Z0).toBe(FRAME_T);
    expect(GLASS_Z - FRAME_Z1).toBeCloseTo(GAP);
    expect(FRAME_Z0 - drawn('zb240').z1).toBeCloseTo(0.45); // the ZB-240 is behind it, as photographed
  });
  it('deep sheet 1 mm, 0.2 behind the baffle; the joggle joins the two at 45°, 0.2 before the baffle foot', () => {
    expect(DEEP_Z1 - DEEP_Z0).toBe(FRAME_T);
    expect(BAFFLE_Z - DEEP_Z1).toBeCloseTo(GAP);
    expect(JOG_XZ).toEqual([[JOG.x0, FRAME_Z0], [JOG.x1, DEEP_Z0], [JOG.x1, DEEP_Z1], [JOG.x0, FRAME_Z1]]);
    expect(JOG.x1 - JOG.x0).toBeCloseTo(FRAME_Z1 - DEEP_Z1); // 45°
    expect(BAFFLE[2].x0 - JOG.x1).toBeCloseTo(GAP);
  });
});

describe('the strip from the bottom edge (owner: 12.2 tall)', () => {
  it('rim 0.2 over the floor\'s inner face (y 2, its 2 mm edge below), top 12.2 over the case\'s bottom edge', () => {
    expect(RIM_Y.y1).toBe(12.2);
    expect(RIM_Y.y0).toBe(2); // on the floor's inner face: the rim is the floor's edge turned up (owner photo: no seam)
    for (const o of [MAIN, ...DEEP]) expect(Math.min(...o.map(([, y]) => y))).toBeCloseTo(RIM_Y.y0);
  });
});

describe('outlines inside the shell', () => {
  it('on the floor; off the rear wall (x 0…1), the front wall (x 368) and the shell\'s R6 inner corners by ≥ 0.2', () => {
    for (const o of [MAIN, ...DEEP, ...deepOutlines(null)])
      for (const [x, y] of o) {
        expect(x).toBeGreaterThanOrEqual(1 + GAP);
        expect(y).toBeGreaterThanOrEqual(2 - 1e-9); // on the floor's inner face (the rim is its edge turned up)
        expect(x).toBeLessThanOrEqual(368 - GAP + 1e-9);
        if (x < 8 && y < 8) expect(6 - Math.hypot(x - 8, y - 8)).toBeGreaterThanOrEqual(GAP - 1e-9);
        if (x > 362 && y < 8) expect(6 - Math.hypot(x - 362, y - 8)).toBeGreaterThanOrEqual(GAP - 1e-9);
      }
  });
  it('rear corner R4 tangent to the rear and bottom edges: the gap to the shell\'s corner closes towards the bottom', () => {
    const c = arc(GUSSET.rear + GUSSET.r, RIM_Y.y0 + GUSSET.r, GUSSET.r, Math.PI, 1.5 * Math.PI, 8);
    expect(MAIN.slice(0, 9)).toEqual(c);
    expect(c[0][0]).toBeCloseTo(GUSSET.rear);
    expect(c[0][1]).toBeCloseTo(RIM_Y.y0 + GUSSET.r);
    expect(c[8][0]).toBeCloseTo(GUSSET.rear + GUSSET.r);
    const gap = c.filter(([x]) => x < 8).map(([x, y]) => 6 - Math.hypot(x - 8, y - 8));
    expect(gap[0]).toBeGreaterThan(2);
    expect(gap[gap.length - 1]).toBeLessThan(1);
  });
  it('arc and ring', () => {
    expect(arc(0, 0, 1, 0, Math.PI / 2, 2)[1][0]).toBeCloseTo(Math.SQRT1_2);
    const r = ring(10, 20, 2, 4);
    expect(r[0][0]).toBeCloseTo(10);
    expect(r[0][1]).toBeCloseTo(18);
    expect(r[1][0]).toBeCloseTo(12);
    expect(r[1][1]).toBeCloseTo(20);
  });
});

describe('rear gusset: chamfer, screw and boss (photo 1, 10.1)', () => {
  it('45° chamfer from the edge x 12.1 down to the rim\'s top', () => {
    expect(CHAM_X - GUSSET.x).toBeCloseTo(GUSSET.chamY - RIM_Y.y1);
    expect(MAIN).toContainEqual([CHAM_X, RIM_Y.y1]);
    expect(MAIN).toContainEqual([GUSSET.x, GUSSET.chamY]);
  });
  it('the screw head and the boss\'s dimple lie on the plate, ≥ 0.2 off its edges', () => {
    expect(dEdge([SCREW.x, SCREW.y], MAIN) - SCREW.d / 2).toBeGreaterThanOrEqual(GAP);
    expect(dEdge([BOSS.x, BOSS.y], MAIN) - BOSS.dimple / 2).toBeGreaterThanOrEqual(GAP);
    expect(Math.hypot(SCREW.x - BOSS.x, SCREW.y - BOSS.y) - (SCREW.d + BOSS.dimple) / 2).toBeGreaterThanOrEqual(GAP);
  });
  it('glass stud on the glass screw axis, in its pressed ring: out of the frame\'s face by the glass thickness (owner)', () => {
    expect([BOSS.x, BOSS.y]).toEqual([GLASS_STUD.xs[0], GLASS_STUD.ys[0]]);
    expect([BOSS.x, BOSS.y]).toEqual([13.0, 12.9]);
    expect(BOSS.z1 - FRAME_Z1).toBeCloseTo(GLASS_T); // 3 mm: as thick as the glass
    expect(GLASS_Z + GLASS_T - BOSS.z1).toBeCloseTo(GAP); // 0.2 under the thumb screw's head
    expect(BOSS.dimZ).toBeLessThan(FRAME_Z1);
    expect(BOSS.dimZ).toBeGreaterThan(FRAME_Z0);
    expect(GLASS_STUD.hole).toBeLessThan(BOSS.d);
    expect(BOSS.d).toBeLessThan(BOSS.dimple);
    expect(GLASS_STUD.glassHole - GLASS_STUD.d).toBeGreaterThanOrEqual(2 * GAP); // the glass's hole clears the stud
    expect(GLASS_STUD.glassHole).toBeLessThan(10); // under the thumb screw's Ø10 head
  });
});

describe('front gusset behind the baffle (photo 2, 10.1)', () => {
  it('front glass stud on the glass screw axis (GLASS_SCREW_X[1], _Y[0]), through the notch and the glass', () => {
    expect([BOSS_F.x, BOSS_F.y]).toEqual([357.1, 12.9]);
    expect(BOSS_F.z1).toBe(GLASS_STUD.z1);
    expect(BOSS_F.z0).toBeLessThan(DEEP_Z1); // stands on the plate (same part)
    // Clear of the baffle's notch edge (the plate is at z 181.8…182.8, the boss goes through it).
    const d = Math.min(...NOTCH.slice(1).map((b, i) => dSeg([BOSS_F.x, BOSS_F.y], NOTCH[i], b)));
    expect(d - BOSS_F.d / 2).toBeGreaterThanOrEqual(GAP);
    expect(BOSS_F.y + BOSS_F.d / 2).toBeLessThan(17.8);
    // On the plate: inside the front gusset, ≥ 0.2 off its edges (the seat too).
    expect(dEdge([BOSS_F.x, BOSS_F.y], DEEP[DEEP.length - 1]) - BOSS_F.seat / 2).toBeGreaterThanOrEqual(GAP);
    // Seat (photo 2 ring ~Ø9.5, 10.1 Ø10.3): starts on the plate under the baffle's back face, cones in to the standoff;
    // ≥ 0.2 off the notch's nearest edge on the baffle's back face, in the (r, z) plane and in plan.
    expect(BOSS_F.seat).toBeGreaterThan(BOSS_F.d);
    expect(BAFFLE_Z - DEEP_Z1).toBeGreaterThanOrEqual(GAP - 1e-9);
    expect(BOSS_F.seatZ).toBeGreaterThan(DEEP_Z1);
    expect(BOSS_F.seatZ).toBeLessThan(BOSS_F.z1);
    expect(dSeg([d, BAFFLE_Z], [BOSS_F.seat / 2, DEEP_Z1], [BOSS_F.d / 2, BOSS_F.seatZ])).toBeGreaterThanOrEqual(GAP);
    expect(d - BOSS_F.seat / 2).toBeGreaterThanOrEqual(GAP); // in plan too: the seat fits the notch
  });
  it('the plate fills the notch: its top over the notch edge everywhere along it', () => {
    const top = (x: number) => Math.min(FRONT.top, RIM_Y.y1 + Math.max(0, x - FRONT.chamX));
    for (let x = NOTCH[0][0]; x <= NOTCH[3][0]; x += 0.5) {
      const edge = x < 348.8 ? 12.7 : x < 354 ? 12.7 + ((x - 348.8) * 5.1) / 5.2 : 17.8;
      expect(top(x), String(x)).toBeGreaterThan(edge);
    }
  });
  it('tab gap: the rim stops 0.2 each side of the baffle\'s floor tab; without it, one deep piece with the foot screw\'s hole', () => {
    expect(TAB_GAP).toEqual([323.8, 338.2]);
    expect(DEEP).toHaveLength(2);
    expect(DEEP[1][0]).toEqual([TAB_GAP![1], RIM_Y.y0]);
    const one = deepOutlines(null), b = frameBoxes(null);
    expect(one).toHaveLength(1);
    expect(one[0][0]).toEqual([JOG.x1, RIM_Y.y0]);
    expect(b.deep.x1).toBe(FRONT.chamX);
    expect(b.front.x0).toBe(FRONT.chamX);
    // The hole: inside the rim ≥ 0.2, round the baffle's foot screw shank (Ø3) with 0.2.
    expect(FOOT_SCREW.y - FOOT_SCREW.hole / 2 - RIM_Y.y0).toBeGreaterThanOrEqual(GAP);
    expect(RIM_Y.y1 - FOOT_SCREW.y - FOOT_SCREW.hole / 2).toBeGreaterThanOrEqual(GAP);
    expect((FOOT_SCREW.hole - 3) / 2).toBeCloseTo(GAP);
    // Without the gap the deep rim is where baffle.ts's floor tab is: that tab has to go first.
    expect(overlap(b.deep, TAB(180.6))).not.toBeNull();
  });
});

describe('clear of everything next to it by ≥ 0.2 (box bounds of the parts)', () => {
  it('every bottom fan option, as drawn (lights and pads 0.15 out of BOT\'s boxes)', () => {
    for (const k of FANS) expect(frameHits(drawn(k), GAP), k).toEqual([]);
    // Light Wings 1.6 behind the main sheet; nothing of the fans reaches the deep sheet's x.
    for (const k of FANS) expect(drawn(k).x1, k).toBeLessThan(JOG.x0);
  });
  it('the baffle, its foot screw and its floor tab', () => {
    for (const b of [...BAFFLE, FOOT_SHANK, TAB(180.6)]) expect(frameHits(b, GAP)).toEqual([]);
  });
  it('the feet and the floor: everything over the floor\'s inner face', () => {
    for (const b of Object.values(FRAME_BOXES)) expect(b.y0).toBeGreaterThanOrEqual(2 - 1e-9); // on it: the floor's own edge
    expect(FEET.length).toBe(4); // the feet stand under the floor (y < 0)
  });
  it('the GPU support (bracket M, lever N, pad, thumbscrew) at every card length, both heights', () => {
    for (let L = 160; L <= 400; L += 5)
      for (const low of [false, true])
        for (const slot of [1, 2] as const) {
          const s = supportBoxes({ L, H: 120, T: 50 }, slot, low);
          for (const b of [s.post, s.wing, s.base, s.tab, s.arm, s.pad, s.head]) expect(frameHits(b, GAP), `${L} ${low}`).toEqual([]);
        }
  });
  it('the drives and the 7.B plate', () => {
    for (const b of [...Object.values(DRIVE), ...U_BOXES]) expect(frameHits(b, GAP)).toEqual([]);
  });
  it('frameHits: which part a box runs into, or comes nearer than the gap', () => {
    expect(frameHits({ x0: 100, x1: 110, y0: 0, y1: 30, z0: 170, z1: 181.6 })).toEqual([]);
    expect(frameHits({ x0: 100, x1: 110, y0: 0, y1: 30, z0: 170, z1: 181.7 }, GAP).map((h) => h.part)).toEqual(['rim']);
    expect(frameHits({ x0: 14, x1: 16, y0: 11, y1: 16, z0: 182.5, z1: 184 }).map((h) => h.part)).toEqual(['rim', 'gusset']);
    expect(frameHits({ x0: 321, x1: 330, y0: 5, y1: 6, z0: 181.5, z1: 181.6 }).map((h) => h.part)).toEqual(['jog', 'deep']);
    expect(frameHits({ x0: 355, x1: 356, y0: 12, y1: 13, z0: 182.5, z1: 183 }).map((h) => h.part)).toEqual(['bossF']);
    expect(frameHits({ x0: 350, x1: 351, y0: 18, y1: 19, z0: 181, z1: 182 }).map((h) => h.part)).toEqual(['front']);
  });
});

describe('rear post up the glass opening (figs 10.1, 1.3.3)', () => {
  it('the wall\'s edge strip closes the gap beside the rear gusset (owner photo): from the wall to a slot before the gusset', () => {
    expect(WALL_FLANGE.x0).toBe(1); // the rear wall's inner face (rules/wall.ts)
    expect(GUSSET.rear - WALL_FLANGE.x1).toBeGreaterThanOrEqual(GAP);
    expect(GUSSET.rear - WALL_FLANGE.x1).toBeLessThanOrEqual(1.5);
    expect([WALL_FLANGE.y0, WALL_FLANGE.y1]).toEqual([8, GUSSET.top]);
    expect([WALL_FLANGE.z0, WALL_FLANGE.z1]).toEqual([FRAME_Z0, FRAME_Z1]);
    expect(frameHits(WALL_FLANGE, GAP - 1e-6)).toEqual([]);
  });
  it('above the post the rear edge is as thick as the shell (owner photo): the wall plus 1 mm, up to the top corner', () => {
    expect([WALL_EDGE.x0, WALL_EDGE.x1]).toEqual([1, 2]);
    expect(WALL_EDGE.y0 - POST.y1).toBeCloseTo(GAP);
    expect(WALL_EDGE.y1).toBe(295 - 8); // where the shell's R8 corner strip ends
    expect([WALL_EDGE.z0, WALL_EDGE.z1]).toEqual([FRAME_Z0, FRAME_Z1]);
    expect(frameHits(WALL_EDGE, GAP - 1e-6)).toEqual([]);
  });
  it('its wide edge is the gusset edge line, a 45° chamfer takes it in to the narrow part', () => {
    expect(POST.wide).toBe(GUSSET.x);
    const xs = POST_OUT.map((p) => p[0]), ys = POST_OUT.map((p) => p[1]);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([POST.x0, POST.wide]);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([POST.y0, POST.y1]);
    const i = POST_OUT.findIndex((p) => p[0] === POST.narrow && p[1] === POST.chamY), a = POST_OUT[i - 1];
    expect(a[0]).toBe(POST.wide);
    expect(POST.chamY - a[1]).toBeCloseTo(POST.wide - POST.narrow);
    expect(a[1]).toBeCloseTo(212.2);
  });
  it('stands over the gusset and stops 0.2 under the top bracket foot’s seam (y 249.4)', () => {
    expect(POST.y0).toBeGreaterThan(GUSSET.top);
    expect(249.4 - POST.y1).toBeCloseTo(GAP);
    // The PCI strip's upper glass-side screw: its head inside the post's wide part, clear of its edges.
    expect(SCREW_UP.x).toBe(SCREW.x);
    expect(SCREW_UP.y - SCREW_UP.d / 2).toBeGreaterThan(POST.y0 + 1);
    expect(SCREW_UP.x + SCREW_UP.d / 2).toBeLessThan(POST.wide - 1);
    expect(SCREW_UP.x - SCREW_UP.d / 2).toBeGreaterThan(POST.x0 + 1);
    // The free bottom corner is rounded: no outline point in the corner's square but on the arc.
    for (const [x, y] of POST_OUT) if (x > POST.wide - POST.r && y < POST.y0 + POST.r) expect(Math.hypot(x - (POST.wide - POST.r), y - (POST.y0 + POST.r))).toBeCloseTo(POST.r);
  });
});
