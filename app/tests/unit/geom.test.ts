import { describe, it, expect } from 'vitest';
import { overlap, depth, psuGeom, psuBoxes, psuCableZone, cardBox, supportBoxes, partHits, partHit, barHit, barBox, barCorners, barPieces, botFrame, FRAME_BEVEL, WARN_HITS, BOT, BOT_T, DRIVE, OWN_PSU, botHoles, screwHoles, underFoot, FAN_HOLE, FAN_SCREW, FLOOR, GLASS_Z, SUP, SUP_X1, type Box, type Bar } from '../../src/rules/geom';
import { slotAt, FLOOR_SLOTS, SLOT_W, FAN_ROWS, FLOOR_GRID, FLOOR_SQ, floorCol, floorRow, KEY_X, KEY_Z, FLOOR_HOLES, FEET, FOOT_D } from '../../src/rules/floor';
import { DEFAULT, CHOICES, type State } from '../../src/config/state';
import { GPUS } from '../../src/rules/gpus';
import { P_HOLE_Y, mountBoxes, bracketA, plateBox } from '../../src/rules/psuMount';
import { compat, inTable } from '../../src/rules/manual';

const B = (x0: number, x1: number, y0 = 0, y1 = 10, z0 = 0, z1 = 10) => ({ x0, x1, y0, y1, z0, z1 });

describe('overlap', () => {
  it('apart or touching boxes do not overlap', () => {
    expect(overlap(B(0, 10), B(20, 30))).toBeNull();
    expect(overlap(B(0, 10), B(10, 20))).toBeNull();
    expect(overlap(B(0, 10), B(5, 15, 10, 20))).toBeNull();
    expect(overlap(B(0, 10), B(5, 15, 0, 10, 10, 20))).toBeNull();
  });
  it('returns the intersection and its depth', () => {
    const o = overlap(B(0, 10), B(7, 20, 2, 5, -5, 3));
    expect(o).toEqual({ x0: 7, x1: 10, y0: 2, y1: 5, z0: 0, z1: 3 });
    expect(depth(o!)).toBe(3);
  });
});

describe('slanted strips (lever N, pad O)', () => {
  // 45° strip 10 long, 2 wide (hw 1), from (0, 0) towards −x / −z, y 0…1.
  const c = Math.SQRT1_2, b: Bar = { x: 0, z: 0, ux: -c, uz: -c, l0: 0, l1: 10, hw: 1, y0: 0, y1: 1 };
  it('outline and bounding box', () => {
    const q = barCorners(b);
    expect(q[0][0]).toBeCloseTo(c);
    expect(q[0][1]).toBeCloseTo(-c);
    expect(q[1][0]).toBeCloseTo(-10 * c + c);
    expect(q[2][1]).toBeCloseTo(-10 * c + c);
    const o = barBox(b);
    expect(o.x0).toBeCloseTo(-11 * c);
    expect(o.x1).toBeCloseTo(c);
    expect(o.z0).toBeCloseTo(-11 * c);
    expect(o.z1).toBeCloseTo(c);
    expect([o.y0, o.y1]).toEqual([0, 1]);
  });
  it('hits a box only where its outline goes in, not its bounding box', () => {
    // The corner x < −6, z > −2 is inside the bounding box but off the strip.
    expect(barHit(b, B(-8, -6, 0, 1, -2, 0))).toBeNull();
    const o = barHit(b, B(-3, 0, 0, 1, -3, 0))!;
    expect(o.x0).toBeCloseTo(-3);
    expect(o.z1).toBeCloseTo(0);
    expect(o.x1).toBeCloseTo(0);
    expect(o.z0).toBeCloseTo(-3);
    expect(barHit(b, B(-3, 0, 1, 2, -3, 0))).toBeNull(); // only touching in y
    expect(barHit(b, B(-30, -20, 0, 1, -30, -20))).toBeNull(); // apart in plan
    expect(barHit(b, B(-11 * c - 1, -11 * c, 0, 1, -20, 20))).toBeNull(); // touches the far end's corner only
    expect(barHit(b, B(-100, 100, -5, 5, -100, 100))).toMatchObject({ y0: 0, y1: 1 }); // all of it
  });
  it('a box part or a strip; pieces no longer than the width', () => {
    expect(partHit(B(0, 10), B(5, 15))).toEqual(overlap(B(0, 10), B(5, 15)));
    expect(partHit(b, B(-3, 0, 0, 1, -3, 0))).toEqual(barHit(b, B(-3, 0, 0, 1, -3, 0)));
    const p = barPieces(b);
    expect(p.map((v) => [v.l0, v.l1])).toEqual([[0, 2], [2, 4], [4, 6], [6, 8], [8, 10]]);
    expect(barPieces({ ...b, l1: 2.5 }).map((v) => v.l1)).toEqual([1.25, 2.5]);
  });
});

describe('stock PSU geometry (manual 3.A, 3.B; details in psuMount.test.ts)', () => {
  it('ATX hangs under bracket A on the glass side of the rails, its top 8.8 mm above the P hole', () => {
    const g = psuGeom({ psu: 'ATX', pos: 'P2', atxLen: 140 });
    expect(g.top).toBeCloseTo(P_HOLE_Y.P2 + 8.8);
    expect(g).toMatchObject({ x0: 277.5, x1: 363.5, z0: 27.5, z1: 177.5, down: true });
    expect(g.y1).toBeCloseTo(256);
    expect(g.y0).toBeCloseTo(116);
  });
  it('SFX vertical hangs under adapter S, 100 deep', () => {
    const g = psuGeom({ psu: 'SFXV', pos: 'P3', atxLen: 140 });
    expect(g.y1).toBeCloseTo(231.7);
    expect(g.y0).toBeCloseTo(131.7);
    expect(g).toMatchObject({ x0: 288.75, x1: 352.25, z0: 49, z1: 174 });
  });
  it('SFX on the side does not depend on the position', () => {
    expect(psuGeom({ psu: 'SFXS', pos: 'P1', atxLen: 180 })).toEqual(psuGeom({ psu: 'SFXS', pos: 'P4', atxLen: 130 }));
    expect(psuGeom({ psu: 'SFXS', pos: 'P1', atxLen: 180 }).down).toBe(false);
  });
  it('cable zone: under a vertical block round its sockets, in front of the side SFX sockets', () => {
    const z = psuCableZone({ psu: 'ATX', pos: 'P2', atxLen: 160 });
    expect(z.y0).toBeCloseTo(70);
    expect(z.y1).toBeCloseTo(92);
    const zi = psuCableZone({ psu: 'ATX', pos: 'P2', atxLen: 160, psuFan: 'in' });
    for (const [v, w] of [[z.x0, 290.9], [z.x1, 339.6], [zi.x0, 301.4], [zi.x1, 350.1]]) expect(v).toBeCloseTo(w, 9);
    expect(psuCableZone({ psu: 'SFXV', pos: 'P2', atxLen: 140 })).toMatchObject({ x0: 293, x1: 348, z0: 89.5, z1: 133.5 });
    expect(psuCableZone({ psu: 'SFXS', pos: 'P2', atxLen: 140 })).toMatchObject({ x0: 297, x1: 341, z0: 130, z1: 152 });
  });
  it('PSU boxes per layout', () => {
    expect(psuBoxes({ psu: 'A', pos: 'P2', atxLen: 140 })).toEqual([OWN_PSU.A]);
    expect(psuBoxes({ psu: 'B', pos: 'P2', atxLen: 140 })).toEqual([OWN_PSU.B]);
    expect(psuBoxes({ psu: 'ATX', pos: 'P2', atxLen: 140 })).toHaveLength(2);
    expect(psuBoxes({ psu: 'SFXS', pos: 'P2', atxLen: 140 })).toHaveLength(2);
  });
});

describe('card and support', () => {
  const fe = { L: 242, H: 112, T: 40 };
  it('slot 1 card lies as the 5070 FE, slot 2 one pitch lower', () => {
    expect(cardBox(fe, 1)).toEqual({ x0: 1, x1: 243, y0: 49, y1: 89, z0: 25.4, z1: 129.4 });
    const b2 = cardBox(fe, 2);
    expect(b2.y1).toBeCloseTo(68.68);
    expect(b2.y0).toBeCloseTo(28.68);
  });
  // Every card the model knows, plus a short and two long custom ones, in both slots and both positions.
  const cards = [...GPUS, { L: 150, H: 100, T: 20 }, { L: 323, H: 130, T: 30 }, { L: 380, H: 140, T: 20 }];
  const each = (f: (b: ReturnType<typeof supportBoxes>, g: (typeof cards)[number], slot: 1 | 2, low: boolean) => void) => {
    for (const g of cards) for (const slot of [1, 2] as const) for (const low of [false, true]) f(supportBoxes(g, slot, low), g, slot, low);
  };
  const parts = (b: ReturnType<typeof supportBoxes>) => [b.post, b.wing, b.base, b.tab, b.root, b.arm, b.pad, b.head];
  it('M is screwed through the glass-side slot row, 10.3 apart, clear of the front foot (9.A.3)', () => {
    expect(SUP_X1).toBe(308.87);
    each((b, g) => {
      expect(b.x).toBeLessThanOrEqual(SUP_X1);
      for (const [x, z] of b.holes) {
        expect(z).toBe(172.2);
        expect(slotAt(x, z, FAN_SCREW.r), `L ${g.L} x ${x}`).toBeGreaterThanOrEqual(0);
        expect(underFoot([x, z])).toBe(false);
        for (const [fx, fz] of FEET) expect(Math.hypot(x - fx, z - fz)).toBeGreaterThanOrEqual((FOOT_D + FAN_SCREW.head) / 2 + 0.2 - 1e-9);
      }
      expect(b.holes[1][0] - b.holes[0][0]).toBeCloseTo(10.3);
      expect(b.holes[0][0] - b.x).toBeCloseTo(9.3);
    });
  });
  it('the root of N at the end of a short card; a long card gets M as far forward as the foot allows', () => {
    const fe = supportBoxes({ L: 242, H: 112, T: 40 }, 1, false);
    expect(fe.x).toBe(245.2);
    expect(fe.root.x1).toBe(cardBox({ L: 242, H: 112, T: 40 }, 1).x1);
    expect(supportBoxes({ L: 380, H: 140, T: 20 }, 1, false).x).toBe(308.85);
    // At x 170 the front screw (189.6) is between the slots ending at 187.45 and starting at 197.65: M slides back
    // until it is 2 (its radius) inside the rear one.
    const b = supportBoxes({ L: 166.8, H: 100, T: 20 }, 1, false);
    expect(b.x).toBe(165.85);
    expect(b.holes[1][0]).toBeCloseTo(187.45 - FAN_SCREW.r);
  });
  it('N runs 45° from straight back towards the mesh (9.A.3), 58 from its tab, the pad on its last 11', () => {
    expect(SUP.ang).toBe(45);
    each((b) => {
      const xn = b.x - 2.2;
      expect(b.root).toMatchObject({ x0: xn - 9, x1: xn, z0: 167.7, z1: 176.7 });
      expect(b.arm).toMatchObject({ x: xn - 4.5, z: 172.2, l0: 0, l1: 53.5, hw: 4.5 });
      expect(b.arm.ux).toBeCloseTo(-Math.SQRT1_2);
      expect(b.arm.uz).toBeCloseTo(-Math.SQRT1_2);
      expect(b.pad).toMatchObject({ l0: 42.5, l1: 53.5, y0: b.arm.y1 });
      expect(b.pad.y1 - b.pad.y0).toBeCloseTo(2.8);
      expect(b.arm.y1 - b.arm.y0).toBeCloseTo(2);
      // The strip starts inside the root (no step at the bend), wholly behind the tab's front face.
      for (const [x, z] of barCorners({ ...b.arm, l1: 0 })) {
        expect(x).toBeGreaterThan(b.root.x0);
        expect(x).toBeLessThan(b.root.x1);
        expect(z).toBeGreaterThan(b.root.z0);
        expect(z).toBeLessThan(b.root.z1);
      }
      expect(barBox(b.arm).x1).toBeLessThan(xn);
    });
    // Where the pad lands: z 131.2…145.3 for every card, 31.4…45.5 behind the root's front edge.
    const fe = supportBoxes({ L: 242, H: 112, T: 40 }, 1, false), p = barBox(fe.pad);
    expect(p.z0).toBeCloseTo(131.18, 1);
    expect(p.z1).toBeCloseTo(145.32, 1);
    expect(p.x1).toBeCloseTo(243 - 31.37, 1);
    expect(p.x0).toBeCloseTo(243 - 45.5, 1);
  });
  it('M: plate 49.1 over the floor, foot 36 forward, wing 13.5 back at the glass (kit p. 3, 9.A.2, p. 26)', () => {
    const b = supportBoxes({ L: 242, H: 112, T: 40 }, 1, false);
    expect(b.post).toEqual({ x0: 243.2, x1: 245.2, y0: 2, y1: 51.1, z0: 165.15, z1: 179.25 });
    expect(b.base).toMatchObject({ x0: 245.2, x1: 281.2, y0: 2, y1: 4 });
    expect(b.wing).toMatchObject({ x0: 229.7, x1: 243.2, y0: 2.9, z0: 177.25, z1: 179.25 });
    expect(b.wingTop).toBe(40.1);
    expect(b.slot).toMatchObject({ y0: 11.5, y1: 48.1, z0: 170.2, z1: 174.2 });
    expect(b.screw).toBe(FAN_SCREW);
  });
  it('p. 26: the pad goes from 23.5 (9.A) / 8.5 (9.B) over the floor up to the slot top; the card bottom in between', () => {
    each((b, g, slot, low) => {
      const k = cardBox(g, slot), lo = 2 + (low ? 8.5 : 23.5), hi = low ? 41 : 58.1;
      expect(b.pad.y1).toBeCloseTo(Math.min(Math.max(k.y0, lo), hi));
      expect(b.pad.y1 - b.s).toBeCloseTo(low ? -5.1 : 12);
      expect(b.s - 2).toBeGreaterThanOrEqual(b.slot.y0);
      expect(b.s + 2).toBeLessThanOrEqual(b.slot.y1 + 1e-9);
    });
    const tall = { L: 242, H: 112, T: 10 };
    expect(supportBoxes(tall, 1, false).pad.y1).toBeCloseTo(58.1);
    expect(supportBoxes(tall, 1, true).pad.y1).toBeCloseTo(41);
    // 9.A: the tab hangs from the bar; 9.B: N turned over, the tab stands on it.
    const std = supportBoxes({ L: 242, H: 112, T: 40 }, 1, false), low = supportBoxes({ L: 242, H: 112, T: 40 }, 1, true);
    expect(std.tab.y1).toBeCloseTo(std.arm.y0);
    expect(std.tab.y0).toBeCloseTo(std.s - 6.8);
    expect(low.tab.y0).toBeCloseTo(low.arm.y1);
    expect(low.tab.y1).toBeCloseTo(low.s + 6.8);
  });
  it('no support part touches another part, the card, the shell, the baffle or its floor tab (parts/chassis/baffle.ts)', () => {
    // Plate: wide part x 311.5…367.5 from y 111 up, rear edge x 332.6 at y 28.5…98.9, foot x 322.5…339 at y 4…19;
    // z 181.5…182.5. Fixed floor tab x 324…338, y 2…15, z 180.5…181.5.
    const steel: Box[] = [
      { x0: 311.5, x1: 367.5, y0: 111, y1: 292.5, z0: 181.5, z1: 182.5 },
      { x0: 332.6, x1: 367.5, y0: 19, y1: 111, z0: 181.5, z1: 182.5 },
      { x0: 322.5, x1: 339, y0: 4, y1: 28.5, z0: 181.5, z1: 182.5 },
      { x0: 324, x1: 338, y0: 2, y1: 15, z0: 180.5, z1: 181.5 },
      FLOOR,
      { x0: 0, x1: 370, y0: 0, y1: 295, z0: GLASS_Z, z1: 300 },
    ];
    const grow = (o: Box, d: number): Box => ({ x0: o.x0 - d, x1: o.x1 + d, y0: o.y0 - d, y1: o.y1 + d, z0: o.z0 - d, z1: o.z1 + d });
    each((b, g, slot) => {
      for (const p of parts(b)) for (const o of steel) expect(partHit(p, o), `L ${g.L} slot ${slot}`).toBeNull();
      // N and the thumbscrew head 0.2 off M; M (with the head) clear of the card; N may only meet its bottom.
      for (const n of [b.tab, b.root, b.arm, b.pad, b.head]) for (const m of [b.post, b.wing, b.base]) expect(partHit(n, grow(m, 0.2 - 1e-9))).toBeNull();
      for (const m of [b.post, b.wing, b.base, b.head, b.tab]) expect(partHit(m, cardBox(g, slot))).toBeNull();
      if (b.pad.y1 <= cardBox(g, slot).y0) for (const n of [b.root, b.arm, b.pad]) expect(partHit(n, cardBox(g, slot))).toBeNull();
      expect(b.post.x0).toBeGreaterThan(0);
      expect(b.base.x1).toBeLessThan(370);
    });
  });
});

describe('bottom fans and drives', () => {
  it('every fan option has a footprint, none means the floor', () => {
    for (const [k, b] of Object.entries(BOT)) {
      if (k === 'none') expect(b).toMatchObject({ n: 0, h: 2, box: null });
      else {
        expect(b.box).not.toBeNull();
        expect(b.box!.y1).toBe(b.h);
      }
    }
  });
  it('frames as drawn: the spec footprint plus the bevel in plan (Light Wings 0.8, ZB 0.6)', () => {
    expect(botFrame(BOT.none)).toBeNull();
    expect(botFrame(BOT.lw140x2)).toEqual({ x0: 10.2, x1: 291.8, y0: 2, y1: 27, z0: 38.9, z1: 180.5 });
    expect(botFrame(BOT.zb240)).toEqual({ x0: 7.4, x1: 250.6, y0: 2, y1: 30, z0: 57.6, z1: 181.8 });
    expect(FRAME_BEVEL).toEqual({ lw: 0.8, zb: 0.6 });
  });
  it('fans sit on the floor between their two slot rows, as thick as the spec (25, ZB 28)', () => {
    for (const [k, b] of Object.entries(BOT)) {
      if (!b.size) continue;
      expect(b.box!.y0, k).toBe(FLOOR.y1);
      expect(b.h - FLOOR.y1, k).toBe(b.zb ? BOT_T.zb : BOT_T.lw);
      expect(b.z, k).toBeCloseTo((FAN_ROWS[b.size][0] + FAN_ROWS[b.size][1]) / 2, 6);
      expect(b.xs, k).toHaveLength(b.n);
    }
    expect(BOT_T).toEqual({ lw: 25, zb: 28 });
  });
  it('drives sit inside the case', () => {
    for (const d of Object.values(DRIVE)) {
      expect(d.x0).toBeGreaterThanOrEqual(1);
      expect(d.x1).toBeLessThanOrEqual(369);
      expect(d.z1).toBeLessThanOrEqual(183.5);
    }
  });
});

describe('bottom fans screwed through the floor slots (manual pp. 13, 17–19; floor: rules/floor.ts)', () => {
  const fans = Object.entries(BOT).filter(([, b]) => b.n > 0);
  /** Fixed steel the fans must keep off, case mm: glass inner face; tray plate (parts/chassis/tray.ts TRAY);
   *  front bay (parts/chassis/bay.ts): the 62° web from the tray plane (x 255.3) up to the inner rail (x 269.4,
   *  RAIL_Z 25 + 1), its tie tabs inside that box, y BAY_Y0 9.4…271.5; inner and front rail plates, I/O module
   *  bracket; the baffle (parts/chassis/baffle.ts, removable) and its fixed floor tab. */
  const FIXED: Record<string, Box> = {
    glass: { x0: 0, x1: 370, y0: 0, y1: 295, z0: GLASS_Z, z1: 186 },
    tray: { x0: 1, x1: 258, y0: 2, y1: 293, z0: 5.1, z1: 6.1 },
    bayWeb: { x0: 255.3, x1: 269.4, y0: 9.4, y1: 271.5, z0: 5.1, z1: 26 },
    railInner: { x0: 269.4, x1: 297, y0: 9.4, y1: 271.5, z0: 25, z1: 26 },
    railFront: { x0: 341, x1: 363, y0: 99.3, y1: 271.5, z0: 25, z1: 26 },
    ioBracket: { x0: 341.9, x1: 366.5, y0: 14, y1: 89.5, z0: 6, z1: 30 },
    baffle: { x0: 311.5, x1: 367.5, y0: 4, y1: 292.5, z0: 181.5, z1: 182.5 },
    baffleTab: { x0: 324, x1: 338, y0: 2, y1: 15, z0: 180.5, z1: 181.5 },
  };
  it('four holes per fan on the spec pattern (105 / 124.5), two fans on a pitch of one fan', () => {
    for (const [k, b] of fans) {
      const h = botHoles(b), s = FAN_HOLE[b.size as 120 | 140];
      expect(h, k).toHaveLength(4 * b.n);
      b.xs.forEach((x, i) => {
        const own = h.slice(4 * i, 4 * i + 4);
        expect(Math.max(...own.map((p) => p[0])) - Math.min(...own.map((p) => p[0])), k).toBeCloseTo(s, 6);
        expect(Math.max(...own.map((p) => p[1])) - Math.min(...own.map((p) => p[1])), k).toBeCloseTo(s, 6);
        expect(own.reduce((a, p) => a + p[0], 0) / 4, k).toBeCloseTo(x, 6);
      });
      if (b.n === 2) expect(b.xs[1] - b.xs[0], k).toBe(b.size);
    }
    expect(botHoles(BOT.none)).toEqual([]);
  });
  it('every screw of every fan goes through a floor slot (⌀4 thread wholly inside the 5 mm slot)', () => {
    for (const [k, b] of fans)
      for (const [x, z] of botHoles(b)) expect(slotAt(x, z, FAN_SCREW.r), `${k}: hole at x ${x}, z ${z}`).toBeGreaterThanOrEqual(0);
  });
  it('no screw head under a foot: only the rear glass-side hole of a pair goes without a screw', () => {
    // The listed exceptions: the pairs keep the rear fan where the owner / p. 13 have it (rules/geom.ts PAIR_X).
    const skip: Record<string, [number, number][]> = {
      zb240: [[16.5, 172.2]], lw120x2: [[16.5, 172.2]], lw140x2: [[18.75, 171.95]], lw140: [], lw120: [],
    };
    const R = (FOOT_D + FAN_SCREW.head) / 2;
    for (const [k, b] of fans) {
      const all = botHoles(b), got = screwHoles(b);
      expect(all.filter(underFoot), k).toEqual(skip[k]);
      expect(got, k).toHaveLength(all.length - skip[k].length);
      for (const [x, z] of got) for (const [fx, fz] of FEET) expect(Math.hypot(x - fx, z - fz), `${k}: ${x}, ${z}`).toBeGreaterThanOrEqual(R);
    }
    expect(underFoot([FEET[1][0] + R - 0.01, FEET[1][1]])).toBe(true);
    expect(underFoot([FEET[1][0] + R, FEET[1][1]])).toBe(false);
  });
  it('slotAt: centre line ± (SLOT_W / 2 − r) with round ends, −1 off the slots', () => {
    const [x, z, len] = FLOOR_SLOTS[0], end = x - len / 2 + SLOT_W / 2;
    expect(slotAt(x, z, FAN_SCREW.r)).toBe(0);
    expect(slotAt(end, z, SLOT_W / 2)).toBe(0); // a 5 mm screw fits only on the centre line
    expect(slotAt(end - 0.6, z, FAN_SCREW.r)).toBe(-1); // past the round end
    expect(slotAt(x, z + 0.6, FAN_SCREW.r)).toBe(-1); // off the centre line by more than 0.5
    expect(slotAt(x, z + 0.4, FAN_SCREW.r)).toBe(0);
    expect(slotAt(100, 100, 0)).toBe(-1);
  });
  it('fans stay inside the case and off the glass, the tray, the front bay steel and its I/O bracket', () => {
    for (const [k, b] of fans) {
      const f = b.box!;
      expect(f.x0, k).toBeGreaterThanOrEqual(1); // rear wall 1 mm (parts/chassis/rear.ts)
      expect(f.x1, k).toBeLessThanOrEqual(368); // front wall inner face (parts/shell.ts)
      expect(f.y0, k).toBe(FLOOR.y1);
      for (const [n, o] of Object.entries(FIXED)) expect(overlap(f, o), `${k} / ${n}`).toBeNull();
    }
  });
  it('the drive mounts the manual pairs with a bottom stay uncovered (6.B, 7.A, 7.B)', () => {
    type R = [number, number, number, number]; // x0, x1, z0, z1 of a mount hole
    const keyZ: R[] = KEY_Z.map(([x, z]) => [x - 4.4, x + 4.4, z - 8.35, z + 8.35]);
    const keyX: R[] = KEY_X.filter(([x]) => x > 200).map(([x, z]) => [x - 8.35, x + 8.35, z - 4.4, z + 4.4]);
    const plate: R[] = FLOOR_HOLES.slice(0, 4).map(([x, z, d]) => [x - d / 2, x + d / 2, z - d / 2, z + d / 2]);
    const free = (o: keyof typeof BOT, m: R[]) => { const f = BOT[o].box!; return m.every(([a, b, c, d]) => b <= f.x0 || a >= f.x1 || d <= f.z0 || c >= f.z1); };
    // 6.B SSD on the floor: 14 cm ×1 or 12 cm ×2; 7.A HDD: 14 cm ×1 or 12 cm ×1; 7.B HDD plate: 14 cm ×1 or 12 cm ×2.
    for (const o of ['zb240', 'lw120x2', 'lw140', 'lw120'] as const) expect(free(o, keyZ), `6.B ${o}`).toBe(true);
    for (const o of ['lw140', 'lw120'] as const) expect(free(o, keyX), `7.A ${o}`).toBe(true);
    for (const o of ['zb240', 'lw120x2', 'lw140', 'lw120'] as const) expect(free(o, plate), `7.B ${o}`).toBe(true);
    expect(free('lw140x2', keyZ)).toBe(false);
    expect(free('lw140x2', plate)).toBe(false);
  });
  it('the floor squares keep clear of the fan slots', () => {
    FLOOR_GRID.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '#') continue;
        const x = floorCol(i), z = floorRow(j);
        for (const [sx, sz, len] of FLOOR_SLOTS)
          expect(Math.abs(x - sx) >= (FLOOR_SQ + len) / 2 || Math.abs(z - sz) >= (FLOOR_SQ + SLOT_W) / 2, `square ${i},${j} / slot ${sx},${sz}`).toBe(true);
      }
    });
  });
});

describe('parts against each other (manual pp. 16–19, 25)', () => {
  const S = (o: Partial<State> = {}): State => ({ ...DEFAULT, ...o });
  const kinds = (s: State, c = { L: 242, H: 112, T: 40 }) => partHits(s, c).map((h) => h.k);
  it('7.A: the standard HDD leaves room for M; N runs into it only under a card that sits on the HDD or nearly', () => {
    for (const g of GPUS) for (const sup of ['std', 'low'] as const) for (const slot of [1, 2] as const) {
      const s = S({ psu: 'SFXS', drive: 'hddStd', bot: 'none', gpuSup: sup, slot }), b = supportBoxes(g, slot, sup === 'low');
      for (const m of [b.post, b.wing, b.base, b.head]) expect(overlap(m, DRIVE.hddStd)).toBeNull();
      expect(kinds(s, g).includes('supDrv'), `${g.id} ${slot} ${sup}`).toBe(!!overlap(cardBox(g, slot), DRIVE.hddStd));
    }
    // A custom card 55 thick in slot 1 clears the HDD (bottom 34, its top 31); N's bar, 2.8…4.8 under the card, goes
    // 1.8 into it: a red zone with its own ✗ line.
    const c55 = { L: 280, H: 120, T: 55 }, s = S({ psu: 'SFXS', drive: 'hddStd', bot: 'none', gpuSup: 'std' });
    expect(overlap(cardBox(c55, 1), DRIVE.hddStd)).toBeNull();
    const h = partHits(s, c55).filter((x) => x.k === 'supDrv');
    expect(h.length).toBeGreaterThan(0);
    for (const x of h) expect(x.o.y1).toBe(31);
    expect(compat(s, c55)).toContainEqual({ lvl: 'bad', k: 'cSupDrv', p: { g: 1.8 } });
    expect(compat(s, { ...c55, T: 53 }).map((l) => l.k)).not.toContain('cSupDrv');
  });
  it('7.B: the additional HDD is where the bracket stands for long cards (and ✗ cHddSup always)', () => {
    const s = S({ psu: 'SFXS', drive: 'hddAdd', bot: 'none', gpuSup: 'std' });
    expect(kinds(s, { L: 304, H: 137, T: 40 })).toContain('supDrv');
    expect(compat(s, { L: 304, H: 137, T: 40 }).map((l) => l.k)).toEqual(expect.arrayContaining(['cHddSup']));
    expect(compat(s, { L: 304, H: 137, T: 40 }).map((l) => l.k)).not.toContain('cSupDrv');
  });
  it('the bottoms the manual allows with a drive do not touch it', () => {
    const ok: [State['drive'], State['bot'][]][] = [['ssdBot', ['zb240', 'lw120x2', 'lw140', 'lw120']], ['hddStd', ['lw140', 'lw120']], ['hddAdd', ['zb240', 'lw120x2', 'lw140', 'lw120']]];
    for (const [drive, bots] of ok) for (const bot of bots) expect(kinds(S({ psu: 'SFXS', drive, bot }))).not.toContain('drvFan');
    expect(kinds(S({ psu: 'SFXS', drive: 'ssdBot', bot: 'lw140x2' }))).toContain('drvFan');
  });
  it('6.A: the side SSD is in front of every vertical PSU and only touches the SFX on the side', () => {
    // (A 180 mm ATX at P4 hangs too low for its cables: cabFloor, not the drive.)
    for (const psu of ['ATX', 'SFXV'] as const) for (const pos of CHOICES.pos as State['pos'][]) for (const atxLen of CHOICES.atxLen as number[])
      expect(kinds(S({ psu, pos, atxLen, drive: 'ssdSide', bot: 'none' }))).toEqual(psu === 'ATX' && pos === 'P4' && atxLen === 180 ? ['cabFloor'] : []);
    expect(kinds(S({ psu: 'SFXS', drive: 'ssdSide', bot: 'none' }))).toEqual([]);
    expect(kinds(S({ psu: 'A', drive: 'ssdSide', bot: 'none' }))).toEqual(['drvFront']);
  });
  it('6.A, not reported: the side SSD box (an estimate) overlaps bracket A only in its rear 2.3 mm — flange P2–P4, plate P3 / P4', () => {
    const hit: string[] = [];
    for (const pos of CHOICES.pos as State['pos'][]) {
      const a = bracketA(pos).plates;
      for (const b of mountBoxes({ psu: 'SFXV', pos, atxLen: 140 })) {
        const o = overlap(DRIVE.ssdSide, b);
        if (!o) continue;
        hit.push(`${pos} ${a.find((p) => plateBox(p).x0 === b.x0 && plateBox(p).y0 === b.y0)?.n}`);
        expect([o.x0, o.x1]).toEqual([DRIVE.ssdSide.x0, 366.3]);
      }
    }
    expect(hit).toEqual(['P2 meshFlange', 'P3 plate', 'P3 meshFlange', 'P4 plate', 'P4 meshFlange']);
  });
  it('own PSU B on 2×140, stock PSU cables on the fans, a drive under a long ATX', () => {
    expect(kinds(S({ psu: 'B', bot: 'lw140x2' }))).toEqual(['ownFan']);
    expect(kinds(S({ psu: 'A', bot: 'lw140x2' }))).toEqual([]);
    expect(kinds(S({ psu: 'ATX', pos: 'P4', atxLen: 160, bot: 'lw140x2' }))).toEqual(['cabFan']);
    expect(kinds(S({ psu: 'ATX', pos: 'P4', atxLen: 180, bot: 'none', drive: 'hddStd' }))).toEqual(['cabFloor', 'drvPsu', 'drvPsu']);
  });
  it('chapter 9: the support at the glass meets a stock PSU only off the p. 11 table (a long ATX at P4)', () => {
    const hits: string[] = [];
    for (const psu of ['ATX', 'SFXV', 'SFXS'] as const) for (const pos of CHOICES.pos as State['pos'][]) for (const atxLen of (psu === 'ATX' ? CHOICES.atxLen : [140]) as number[])
      for (const gpuSup of ['std', 'low'] as const) for (const slot of [1, 2] as const) for (const g of GPUS)
        for (const top of ['lw120', 'lw140', 'zb240'] as const) {
          const s = S({ psu, pos, atxLen, gpuSup, slot, bot: 'none', top, cooler: top === 'zb240' ? 'aio' : 'air' });
          if (kinds(s, g).includes('supPsu')) {
            hits.push(`${psu} ${pos}`);
            expect(inTable(s), JSON.stringify(s)).toBe(false);
          }
        }
    // Support M (p. 25): post x 305.2…307.2 up to y 51.1. At P3 even a 180 mm block ends 1.8 mm over it (bottom y 52.9).
    expect([...new Set(hits)].sort()).toEqual(['ATX P4']);
    // A 170 mm block at P4 (bottom y 36.9) comes down over M; deepest: the thumbscrew head (x 307.4…311.4), all 4 mm.
    const sup = partHits(S({ psu: 'ATX', pos: 'P4', atxLen: 170, gpuSup: 'low', bot: 'none' }), { L: 304, H: 137, T: 40 }).filter((h) => h.k === 'supPsu');
    expect(Math.max(...sup.map((h) => depth(h.o)))).toBeCloseTo(4, 9);
  });
  it('p. 26: a pad that cannot go low enough pushes N into the card', () => {
    const tuf = { L: 329, H: 140, T: 62.5 };
    const k = kinds(S({ psu: 'SFXS', bot: 'none', slot: 2, gpuSup: 'low' }), tuf);
    expect(k.length).toBeGreaterThan(1);
    expect(new Set(k)).toEqual(new Set(['supCard']));
    expect(kinds(S({ psu: 'SFXS', bot: 'none', slot: 2, gpuSup: 'low' }))).toEqual([]);
    const p = supportBoxes(tuf, 2, true).pad;
    expect(p.y1).toBe(2 + 8.5);
    // The pushed-in pad takes the bar under the card with it: zones along N, not only at the pad.
    expect(partHits(S({ psu: 'SFXS', bot: 'none', slot: 2, gpuSup: 'low' }), tuf).some((x) => x.o.z1 > barBox(p).z1)).toBe(true);
    // A narrow card: N lands beside it (z from 131.2), nothing is pushed in, the ✗ line stays.
    const narrow = { L: 280, H: 100, T: 70 }, s = S({ psu: 'SFXS', bot: 'none', slot: 1, gpuSup: 'std' });
    expect(cardBox(narrow, 1).z1).toBeLessThan(barBox(supportBoxes(narrow, 1, false).arm).z0);
    expect(partHits(s, narrow)).toEqual([]);
    expect(compat(s, narrow).map((l) => l.k)).toContain('cSupStd');
  });
  it('the support on a bottom fan: short cards over the pairs, a 280 card and every card from 304 over 2×140 only', () => {
    const at = (bot: State['bot'], g: { L: number; H: number; T: number }, gpuSup: State['gpuSup'] = 'std', slot: 1 | 2 = 1) =>
      kinds(S({ psu: 'SFXS', bot, drive: 'none', gpuSup, slot }), g).includes('supFan');
    const fe = { L: 242, H: 112, T: 40 }, custom = { L: 280, H: 120, T: 50 };
    for (const bot of ['zb240', 'lw120x2', 'lw140x2'] as const) expect(at(bot, fe)).toBe(true);
    for (const bot of ['lw140', 'lw120', 'none'] as const) expect(at(bot, fe)).toBe(false);
    expect(at('lw140x2', custom)).toBe(true);
    expect(at('lw120x2', custom)).toBe(false);
    for (const g of GPUS.filter((x) => x.L >= 304)) for (const bot of CHOICES.bot as State['bot'][]) for (const sup of ['std', 'low'] as const)
      for (const slot of [1, 2] as const) expect(at(bot, g, sup, slot), `${g.id} ${bot}`).toBe(bot === 'lw140x2');
    // One zone round M's overlaps with the frame as drawn: the plate, the wing and the foot (x 229.7…249.8, y 2…27).
    const h = partHits(S({ psu: 'SFXS', bot: 'lw120x2', drive: 'none', gpuSup: 'std' }), fe).filter((x) => x.k === 'supFan').map((x) => x.o);
    expect(h).toEqual([{ x0: 229.7, x1: botFrame(BOT.lw120x2)!.x1, y0: 2, y1: 27, z0: 165.15, z1: 179.25 }]);
    const c = partHits(S({ psu: 'SFXS', bot: 'lw140x2', drive: 'none', gpuSup: 'std' }), custom).filter((x) => x.k === 'supFan').map((x) => x.o);
    // ... and N's tab (hanging 6.8 under the screw, 9.A) behind the plate, x 279…281 down to y 20.2.
    expect(c).toEqual([
      { x0: 267.7, x1: 291.8, y0: 2, y1: 27, z0: 165.15, z1: 179.25 },
      { x0: 279, x1: 281, y0: 20.2, y1: 27, z0: 167.7, z1: 176.7 },
    ]);
    // A 304 card: only M's wing, 0.1 into the drawn bevel (0.7 clear of the spec frame); N passes over the frame.
    const f8 = partHits(S({ psu: 'SFXS', bot: 'lw140x2', drive: 'none', gpuSup: 'std' }), { L: 304, H: 137, T: 40 }).filter((x) => x.k === 'supFan');
    expect(f8.map((x) => x.o)).toEqual([{ x0: 291.7, x1: 291.8, y0: 2.9, y1: 27, z0: 177.25, z1: 179.25 }]);
  });
  it('TUF 5070 Ti and Pulse 9070 XT over 2×140 (fan set N): M clear, N under the card runs into the frames', () => {
    for (const id of ['tuf5070ti', 'pulse9070xt']) for (const gpuSup of ['std', 'low'] as const) {
      const g = GPUS.find((x) => x.id === id)!, b = supportBoxes(g, 1, gpuSup === 'low'), fr = botFrame(BOT.lw140x2)!;
      for (const m of [b.post, b.wing, b.base, b.head]) expect(overlap(m, fr)).toBeNull();
      expect(b.wing.x0 - fr.x1).toBeCloseTo(1.55);
      // The bar 4.8 under the card's bottom (26.5 / 27.4) is under the frames' top (27) and over them in plan.
      expect(b.arm.y0).toBeLessThan(fr.y1);
      const z = partHits(S({ psu: 'SFXS', bot: 'lw140x2', drive: 'none', gpuSup }), g).filter((x) => x.k === 'supFan');
      expect(z.length).toBeGreaterThan(0);
      for (const x of z) expect(x.o.x1).toBeLessThanOrEqual(fr.x1);
      // Straight across (90°) N would stay over x 297.65…306.65, clear: the old verdict.
      expect(barHit({ ...b.arm, ux: 0, uz: -1, x: b.root.x0 + 4.5 }, fr)).toBeNull();
      // Straight back (0°, the kit drawings) it runs into the frames too.
      expect(barHit({ ...b.arm, ux: -1, uz: 0 }, fr)).not.toBeNull();
    }
  });
  it('supFan fires exactly when some support part runs into the bottom fan frames as drawn', () => {
    for (const g of [...GPUS, { L: 150, H: 100, T: 20 }, { L: 289, H: 120, T: 50 }, { L: 380, H: 140, T: 20 }])
      for (const slot of [1, 2] as const) for (const gpuSup of ['std', 'low'] as const) for (const bot of CHOICES.bot as State['bot'][]) {
        const b = supportBoxes(g, slot, gpuSup === 'low'), fan = botFrame(BOT[bot]);
        const real = !!fan && [b.post, b.wing, b.base, b.tab, b.root, b.arm, b.pad, b.head].some((p) => partHit(p, fan));
        expect(kinds(S({ psu: 'SFXS', bot, drive: 'none', gpuSup, slot }), g).includes('supFan'), `L ${g.L} ${bot}`).toBe(real);
      }
  });
  it('a tower cooler drawn past the glass: red over the manual limit (163), orange within it past the model room (161.7)', () => {
    expect(kinds(S({ cooler: 'air', top: 'lw120', coolerH: 170 }))).toEqual(['coolGlass']);
    expect(kinds(S({ cooler: 'air', top: 'lw120', coolerH: 163 }))).toEqual(['coolModel']);
    expect(kinds(S({ cooler: 'air', top: 'lw120', coolerH: 161.7 }))).toEqual([]);
    expect(WARN_HITS).toEqual(['coolModel', 'ramTop']);
  });
});
