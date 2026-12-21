// Stock PSU mounts: the blocks, bracket A, adapter S, their holes and screws against the bay rails (manual 3.A, 3.B,
// 1.3; ATX12V PSDG 2.2, SFX12V 2.0) and the stock cable routes.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  baffleScrews,
  psuGeom, psuTop, psuHoles, psuSockets, psuCableZone, cableNeed, psuFanFace, acInlet, inletEars, psuScrews, skipsScrew, rearUV, bracketA, adapterS,
  stockRoutes, plateBox, inPoly, polyDist, mountBoxes, inletCover, INLET_TOL, BR, S_WINDOW, SFX_S_HOLES, BAY_STEEL, WEB, WEB_BOXES, webZ,
  webProfile, BAFFLE, RAIL_GAP, FRONT_X, RAIL_Z, RAIL_T, RAIL_FACE, LOBES, LOBE_D, ENTRY_D, SLOT_NECK, P_HOLE_Y, P_HOLE_D, SFX_Y, EAR_Y,
  RAIL_COL, SHEET, IO_Z, FLOOR_Y, type FanMount, type Plate, type Pt3, type P2,
} from '../../src/rules/psuMount';
import { overlap, depth, dualBoxes, dualParts, DUAL, GLASS_Z, FLOOR, type Box } from '../../src/rules/geom';
import { OWNER, type Pos } from '../../src/config/state';
import { COL_R, COL_L, ROWS_R, ROWS_L, FOOT, TOP_PLATE, FLOOR_TAB, BAFFLE_Z } from '../../src/rules/baffle';

const POS: Pos[] = ['P1', 'P2', 'P3', 'P4'];
const LENS = [130, 140, 150, 160, 170, 180];
const FANS = ['out', 'in'] as const;

function* mounts(): Generator<FanMount> {
  for (const psuFan of FANS)
    for (const pos of POS) {
      for (const atxLen of LENS) yield { psu: 'ATX', pos, atxLen, psuFan };
      yield { psu: 'SFXV', pos, atxLen: 140, psuFan };
      yield { psu: 'SFXS', pos, atxLen: 140, psuFan };
    }
}
const vertical = () => [...mounts()].filter((m) => m.psu !== 'SFXS');
const xz = (p: Pt3): P2 => [p[0], p[2]];
const near = (a: number[], b: number[], tol = 1e-9) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
const grow = (b: Box, r: number): Box => ({ x0: b.x0 - r, x1: b.x1 + r, y0: b.y0 - r, y1: b.y1 + r, z0: b.z0 - r, z1: b.z1 + r });
const ptBox = (p: THREE.Vector3, r: number): Box => ({ x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r, z0: p.z - r, z1: p.z + r });
// ATX12V PSDG 2.2 fig 9 from the block's corner (x 277.5, z 27.5): (16, 6), (80, 6), (80, 144), (6, 120) across × along,
// and the same turned 180° on the 86 × 150 face; (x, z) in case mm, written out (not computed by the code under test).
const ATX_OUT: P2[] = [[293.5, 33.5], [357.5, 33.5], [357.5, 171.5], [283.5, 147.5]];
const ATX_IN: P2[] = [[347.5, 171.5], [283.5, 171.5], [283.5, 33.5], [357.5, 57.5]];

describe('block positions (straight side views 5.S, 8.A.4s; 3.B.1)', () => {
  it('the top at P2 is within 1 mm of both straight views (5.S: P hole + 8.7, 8.A.4s: + 9.1), the rest follow the P holes', () => {
    for (const read of [247.2 + 8.7, 247.2 + 9.1]) expect(Math.abs(psuTop('P2') - read)).toBeLessThanOrEqual(1);
    expect([psuTop('P1'), psuTop('P2'), psuTop('P3'), psuTop('P4')].map((v) => +v.toFixed(1))).toEqual([269.9, 256, 232.9, 206.9]);
    for (const pos of POS) expect(psuTop(pos) - P_HOLE_Y[pos]).toBeCloseTo(psuTop('P2') - P_HOLE_Y.P2, 9);
  });
  it('blocks have the standard sizes: ATX 86 × L × 150, SFX 63.5 × 100 × 125 (vertical) and 63.5 × 125 × 100 (side)', () => {
    for (const m of mounts()) {
      const g = psuGeom(m), d = [g.x1 - g.x0, g.y1 - g.y0, g.z1 - g.z0];
      if (m.psu === 'ATX') expect(near(d, [86, m.atxLen, 150], 1e-9)).toBe(true);
      else if (m.psu === 'SFXV') expect(near(d, [63.5, 100, 125], 1e-9)).toBe(true);
      else expect(near(d, [63.5, 125, 100], 1e-9)).toBe(true);
    }
  });
  const { ioWall, ioTop, ioModule, ...RAILS_ONLY } = BAY_STEEL;
  const IO = { ioWall, ioTop, ioModule };
  it('every stock block is on the glass side of the rails and clear of the rails, the web, the baffle, the glass, the front wall and the floor', () => {
    for (const m of mounts()) {
      const g = psuGeom(m), z = psuCableZone(m);
      for (const [k, b] of Object.entries({ ...RAILS_ONLY, ...WEB_BOXES, BAFFLE })) {
        expect(overlap(g, b), `${JSON.stringify(m)} ${k}`).toBeNull();
        expect(overlap(z, b), `${JSON.stringify(m)} zone ${k}`).toBeNull();
      }
      for (const [k, b] of Object.entries(IO)) expect(overlap(z, b), `${JSON.stringify(m)} zone ${k}`).toBeNull();
      expect(g.z0).toBeGreaterThanOrEqual(RAIL_FACE);
      expect(g.z1).toBeLessThan(GLASS_Z);
      expect(z.z1).toBeLessThan(GLASS_Z);
      expect(g.x1).toBeLessThan(FRONT_X);
      expect(g.y0).toBeGreaterThan(FLOOR.y1);
      expect(z.y0).toBeGreaterThanOrEqual(FLOOR.y1);
      expect(overlap(g, z)).toBeNull();
    }
  });
  it('the cable zone stops at the floor; what is cut off is the room the cables lack (ATX 180 at P4: 1.1 mm)', () => {
    expect(FLOOR_Y).toBe(FLOOR.y1);
    for (const m of mounts()) {
      const n = cableNeed(m), z = psuCableZone(m);
      expect(z).toEqual({ ...n, y0: Math.max(n.y0, FLOOR_Y) });
    }
    expect(cableNeed({ psu: 'ATX', pos: 'P4', atxLen: 180 }).y0).toBeCloseTo(0.9, 9);
    expect(cableNeed({ psu: 'ATX', pos: 'P4', atxLen: 170 }).y0).toBeGreaterThan(FLOOR_Y);
  });
  it('3.B.1 / 3.A.4: the front I/O module reaches z 30, so an ATX whose bottom comes below its top (y 89.5) runs 2.5 mm into it', () => {
    expect(IO_Z).toEqual([2, 30]);
    const hits: Record<string, number> = {};
    for (const m of mounts()) {
      const g = psuGeom(m), o = Object.values(IO).map((b) => overlap(g, b)).filter((b): b is Box => !!b);
      if (o.length) {
        hits[`${m.psu} ${m.pos} ${m.atxLen}`] = +Math.max(...o.map(depth)).toFixed(6);
        expect(g.y0).toBeLessThan(ioTop.y1);
      }
    }
    // The p. 11 table allows the ATX at P1 (all clear) and P2: 170 (bottom y 86, 2 mm into the module's top) and 180
    // (2.5 mm across z) are not clear; check/clash.ts reports it. P3 and P4 are off the table for the ATX.
    expect(Object.keys(hits).filter((h) => h.startsWith('ATX P1'))).toEqual([]);
    expect(Object.fromEntries(Object.entries(hits).filter(([h]) => h.startsWith('ATX P2')))).toEqual({ 'ATX P2 170': 2, 'ATX P2 180': 2.5 });
    expect(Object.keys(hits).every((h) => h.startsWith('ATX'))).toBe(true);
    expect(IO_Z[1] - psuGeom({ psu: 'ATX', pos: 'P2', atxLen: 180 }).z0).toBeCloseTo(2.5, 9);
  });
});

describe('bay steel round the PSU (bay.ts, fig 10.1)', () => {
  it('webZ (the collision boxes) follows the profile bay.ts draws, the rail bend taken straight (≤ 0.2 mm)', () => {
    const p = webProfile();
    expect(p.bends[0][0]).toBe(0);
    expect(p.bends[1][1]).toBe(p.S);
    for (let s = 0; s <= p.S; s += p.S / 400) {
      const [x, z, nx, nz] = p.at(s);
      expect(Math.hypot(nx, nz)).toBeCloseTo(1, 9);
      expect(Math.abs(webZ(x) - z), `s ${s}`).toBeLessThanOrEqual(0.2);
    }
    const [xa, za] = p.at(0), [xb, zb] = p.at(p.S);
    expect([xa, za]).toEqual([WEB.x0, WEB.trayZ]);
    expect(xb).toBeCloseTo(WEB.x1, 6);
    expect(zb).toBeCloseTo(RAIL_Z, 6);
  });
  it('the slanted web rises from the tray plane to the rails at 62°', () => {
    expect(webZ(250)).toBe(1);
    expect(webZ(255.3)).toBe(1);
    expect(webZ(269.4)).toBeCloseTo(RAIL_Z, 9);
    expect(webZ(280)).toBe(RAIL_Z);
    expect((webZ(266) - webZ(262)) / 4).toBeCloseTo(Math.tan((62 * Math.PI) / 180), 9);
    for (let x = 250; x < 280; x += 0.1) expect(webZ(x + 0.1)).toBeGreaterThanOrEqual(webZ(x));
    WEB_BOXES.forEach((b, i) => {
      if (i) expect(b.x0).toBeCloseTo(WEB_BOXES[i - 1].x1, 9);
      expect(b.z1).toBeGreaterThan(b.z0);
      expect(b.z1).toBeLessThanOrEqual(RAIL_FACE);
    });
    expect(WEB_BOXES[0].x0).toBe(255.3);
    expect(WEB_BOXES[WEB_BOXES.length - 1].x1).toBeCloseTo(BAY_STEEL.railInner.x0 + 1, 9);
  });
});

describe('screw holes (ATX12V PSDG 2.2 fig 9/10, SFX12V 2.0 fig 10)', () => {
  it('ATX: 4 holes 138 / 114 apart along the 150 side and 64 / 74 across, all 6 mm from the edges but one at 16', () => {
    for (const psuFan of FANS) {
      const [a, b, c, d] = psuHoles({ psu: 'ATX', pos: 'P2', atxLen: 140, psuFan });
      expect(Math.abs(c[2] - b[2])).toBeCloseTo(138);
      expect(Math.abs(d[2] - a[2])).toBeCloseTo(114);
      expect(Math.abs(b[0] - a[0])).toBeCloseTo(64);
      expect(Math.abs(c[0] - d[0])).toBeCloseTo(74);
      for (const h of [a, b, c, d]) expect(h[1]).toBeCloseTo(psuTop('P2'));
    }
  });
  it("'in' is the block turned 180° about its own axis", () => {
    const g = psuGeom({ psu: 'ATX', pos: 'P3', atxLen: 150 });
    const o = psuHoles({ psu: 'ATX', pos: 'P3', atxLen: 150, psuFan: 'out' }), i = psuHoles({ psu: 'ATX', pos: 'P3', atxLen: 150, psuFan: 'in' });
    o.forEach((p, k) => expect(near(i[k], [g.x0 + g.x1 - p[0], p[1], g.z0 + g.z1 - p[2]])).toBe(true));
    // Without a fan side the fan is to the front, as the manual draws the ATX.
    expect(psuHoles({ psu: 'ATX', pos: 'P3', atxLen: 150 })).toEqual(o);
  });
  it('SFX: the 4-corner 113 × 51.5 set, 6 mm from the edges', () => {
    for (const m of mounts()) {
      if (m.psu === 'ATX') continue;
      const g = psuGeom(m), h = psuHoles(m);
      const a = g.down ? 2 : 1; // the 125 side: z vertical, y on the side
      const lo = (i: number) => Math.min(...h.map((p) => p[i])), hi = (i: number) => Math.max(...h.map((p) => p[i]));
      expect(hi(0) - lo(0)).toBeCloseTo(51.5);
      expect(hi(a) - lo(a)).toBeCloseTo(113);
      expect(lo(0) - g.x0).toBeCloseTo(6);
    }
  });
  it('3.B.1: the side SFX hangs on the rails’ SFX and ear holes, screwed from the mesh side', () => {
    const rail: P2[] = [];
    for (const x of [RAIL_COL.inner.sfx, RAIL_COL.front.sfx]) for (const y of [SFX_Y, EAR_Y]) rail.push([x, y]);
    for (const psuFan of FANS) {
      const s = { psu: 'SFXS', pos: 'P2', atxLen: 140, psuFan } as const, g = psuGeom(s);
      expect(g.z0).toBe(RAIL_FACE);
      const h = psuHoles(s);
      for (const r of rail) expect(h.filter((p) => Math.hypot(p[0] - r[0], p[1] - r[1]) < 0.15 && p[2] === RAIL_FACE)).toHaveLength(1);
      const sc = psuScrews(s);
      expect(sc).toHaveLength(4);
      for (const k of sc) {
        expect(k).toMatchObject({ axis: 'z', dir: 1 });
        expect(k.c[2]).toBe(RAIL_Z); // head on the mesh side of the rail
        expect(k.d).toBeLessThan(4);
        expect(h.some((p) => p[0] === k.c[0] && p[1] === k.c[1])).toBe(true);
      }
    }
  });
});

describe('bracket A (3.A.1, 1.3, 3.A.4, 5.S, 8.A.4s)', () => {
  it('studs: the collar sits in a holding lobe at every position, the neck slides along the slot, the head passes only the entry lobe', () => {
    const hold = LOBES.filter(([, r]) => r * 2 === LOBE_D).map(([y]) => y);
    for (const pos of POS) {
      const st = bracketA(pos).studs;
      expect(st.map((s) => s.x)).toEqual([RAIL_COL.inner.slot, RAIL_COL.front.slot]);
      for (const s of st) {
        // The collar inside its lobe, the bracket one rigid part (stud 6.1 under the locking screw).
        expect(Math.min(...hold.map((y) => Math.abs(y - s.y))) + s.collarD / 2).toBeLessThanOrEqual(LOBE_D / 2 + 1e-9);
        expect(P_HOLE_Y[pos] - s.y).toBeCloseTo(BR.studBelowP, 9);
        expect(s.collar).toEqual([RAIL_Z, RAIL_FACE]); // in the rail's sheet
        expect(s.collarD).toBeLessThan(LOBE_D);
        expect(s.collarD).toBeGreaterThan(SLOT_NECK); // holds the position
        expect(s.neckD).toBeLessThan(SLOT_NECK); // slides between the lobes
        expect(s.neck[1]).toBe(RAIL_Z);
        expect(s.neck[1] - s.neck[0]).toBeGreaterThanOrEqual(RAIL_T); // pulled out, the collar clears the rail
        expect(s.head[1]).toBe(s.neck[0]);
        expect(s.headD).toBeGreaterThan(LOBE_D);
        expect(s.headD).toBeLessThan(ENTRY_D);
      }
    }
  });
  it('its locking screws go through the rails’ P holes into the mesh flange, not into the block', () => {
    for (const pos of POS) {
      const a = bracketA(pos);
      expect(a.lockHoles.map((p) => [p[0], p[1]])).toEqual([[RAIL_COL.inner.p, P_HOLE_Y[pos]], [RAIL_COL.front.p, P_HOLE_Y[pos]]]);
      const mesh = a.plates.find((p) => p.n === 'meshFlange')!;
      expect(mesh.holes.map((h) => h.c)).toEqual(a.lockHoles.map((p) => [p[0], p[1]]));
      for (const s of a.lockScrews) {
        expect(s.d).toBeLessThan(P_HOLE_D);
        expect(s.head).toBeGreaterThan(P_HOLE_D);
        expect(s.c[2]).toBe(RAIL_Z);
        expect(s.c[2] + s.len).toBeCloseTo(RAIL_FACE + SHEET);
        expect(s.c[2] + s.len).toBeLessThan(psuGeom({ psu: 'ATX', pos, atxLen: 140 }).z0);
      }
    }
  });
  it('its 8 holes are the PSDG set and the set turned 180°; the block’s 4 are those of its fan side, the screws go through them', () => {
    for (const pos of POS) {
      const c = bracketA(pos).plates[0].holes.map((h) => h.c);
      expect(c).toHaveLength(8);
      for (const q of [...ATX_OUT, ...ATX_IN]) expect(c.filter((p) => near(p, q, 1e-9)), `${q}`).toHaveLength(1);
    }
    for (const m of vertical()) {
      if (m.psu !== 'ATX') continue;
      const T = psuTop(m.pos), h = psuHoles(m);
      expect(h.map(xz)).toEqual(m.psuFan === 'out' ? ATX_OUT : ATX_IN);
      for (const p of h) expect(p[1]).toBeCloseTo(T); // on the plate's underside
      const sc = psuScrews(m);
      expect(sc.map((s) => xz(s.c))).toEqual(h.map(xz));
      for (const s of sc) expect(s).toMatchObject({ axis: 'y', dir: -1, c: [s.c[0], T + SHEET, s.c[2]] });
      expect(psuScrews({ ...m, cooler: 'air' })).toEqual(sc);
    }
  });
  it('p. 15 / 5.S inset: with the AIO at P2 the block hangs on 3 screws, the one at the board side by the glass end left out', () => {
    // (x, z) of the screw under the radiator's end: 'out' set and turned set.
    const gone = { out: [283.5, 147.5], in: [283.5, 171.5] };
    for (const m of vertical())
      for (const cooler of ['aio', 'air'] as const) {
        const sc = psuScrews({ ...m, cooler }).filter((k) => k.hh > 0), cut = cooler === 'aio' && m.pos === 'P2';
        expect(sc, JSON.stringify(m)).toHaveLength(cut ? 3 : 4);
        // S's screws for the SFX are A's 'out' set whatever the SFX's fan side.
        const g = m.psu === 'SFXV' ? gone.out : gone[m.psuFan as 'out' | 'in'];
        expect(sc.some((k) => near(xz(k.c), g)), JSON.stringify(m)).toBe(!cut);
        for (const k of sc) expect(skipsScrew({ pos: m.pos, cooler }, k.c)).toBe(false);
      }
    // The 5.S inset's three: mesh end both sides, glass end front side.
    const three = psuScrews({ psu: 'ATX', pos: 'P2', atxLen: 140, psuFan: 'out', cooler: 'aio' }).map((k) => xz(k.c));
    expect(three).toEqual([[293.5, 33.5], [357.5, 33.5], [357.5, 171.5]]);
    expect(skipsScrew({ pos: 'P2', cooler: 'aio' }, [283.5, 0, 147.5])).toBe(true);
    expect(skipsScrew({ pos: 'P2' }, [283.5, 0, 147.5])).toBe(false);
    expect(skipsScrew({ pos: 'P3', cooler: 'aio' }, [283.5, 0, 147.5])).toBe(false);
    expect(skipsScrew({ pos: 'P2', cooler: 'aio' }, [283.5, 0, 33.5])).toBe(false); // off the radiator (z 57.75…181.75)
    expect(skipsScrew({ pos: 'P2', cooler: 'aio' }, [293.5, 0, 147.5])).toBe(false); // past its end (x 287.6)
  });
  it('3.A.1 / 1.3.3: hole pairs 24 mm apart along z and 10 mm apart across (twice each: the set and its 180° turn)', () => {
    const c = bracketA('P2').plates[0].holes.map((h) => h.c);
    const pairs = (dx: number, dz: number) => c.filter((a) => c.some((b) => near([b[0] - a[0], b[1] - a[1]], [dx, dz], 1e-6))).length;
    expect(pairs(0, 24)).toBe(2);
    expect(pairs(10, 0)).toBe(2);
  });
  it('1.3.3: the window keeps 4 mm of metal round each of the 8 holes; it goes round the two near the glass end on the board side', () => {
    const p = bracketA('P2').plates[0];
    for (const h of p.holes) expect(polyDist(h.c, BR.window) - h.d / 2, `${h.c}`).toBeGreaterThanOrEqual(4 - 1e-9);
    // The window's board-side edge (x 278.5) runs past those holes' centres (x 283.5): the edge bulges round them.
    for (const z of [147.5, 171.5]) expect(inPoly([280, z], BR.window)).toBe(false);
    expect(inPoly([280, 160], BR.window)).toBe(true);
    expect(inPoly([280, 100], BR.window)).toBe(true);
    // Diagonal cut at the mesh end, front side: open at (340, 50), closed at (300, 60).
    expect(inPoly([340, 50], BR.window)).toBe(true);
    expect(inPoly([300, 60], BR.window)).toBe(false);
  });
  it('every hole is on solid metal: inside its sheet and clear of the windows by at least 1.5 mm', () => {
    const plates: Plate[] = [...bracketA('P1').plates, ...adapterS('P1').plates];
    for (const p of plates)
      for (const h of p.holes) {
        expect(inPoly(h.c, p.outline), p.n).toBe(true);
        expect(polyDist(h.c, p.outline) - h.d / 2, p.n).toBeGreaterThanOrEqual(1.5);
        for (const cut of p.cuts) {
          expect(inPoly(h.c, cut)).toBe(false);
          expect(polyDist(h.c, cut) - h.d / 2, `${p.n} ${h.c}`).toBeGreaterThanOrEqual(1.5);
        }
      }
  });
  it('bracket A and adapter S never intersect the block, each other, the rails, the glass or the front wall', () => {
    for (const m of vertical()) {
      const g = psuGeom(m), a = bracketA(m.pos).plates, s = m.psu === 'SFXV' ? adapterS(m.pos).plates : [];
      for (const p of [...a, ...s]) {
        const b = plateBox(p);
        expect(overlap(b, g), `${JSON.stringify(m)} ${p.n}`).toBeNull();
        for (const [k, r] of Object.entries({ ...BAY_STEEL, ...WEB_BOXES, BAFFLE })) expect(overlap(b, r), `${p.n} ${k}`).toBeNull();
        expect(b.z1).toBeLessThan(GLASS_Z);
        expect(b.x1).toBeLessThan(FRONT_X);
      }
      expect(mountBoxes(m)).toEqual([...a, ...s].map(plateBox));
      for (const p of s) for (const q of a) expect(overlap(plateBox(p), plateBox(q)), `${p.n} ${q.n}`).toBeNull();
      // Pan heads above the plate, shanks into the threaded holes only.
      for (const k of psuScrews(m)) if (k.hh > 0) expect(k.c[1]).toBeCloseTo(psuTop(m.pos) + SHEET);
    }
  });
  it('5.S: the plate, the glass tab and the mesh flange end 2.8 mm past the block’s front face, 1.7 mm short of the front wall', () => {
    const b = bracketA('P2').plates.map(plateBox), g = psuGeom({ psu: 'ATX', pos: 'P2', atxLen: 140 });
    for (const i of [0, 1, 3]) expect(b[i].x1).toBeCloseTo(g.x1 + 2.8, 9);
    expect(FRONT_X - b[0].x1).toBeCloseTo(1.7, 9);
    expect(b[1].y0).toBeCloseTo(psuTop('P2') - 24, 9); // its rounded end at T − 24
    expect(mountBoxes({ psu: 'SFXS', pos: 'P2', atxLen: 140 })).toEqual([]);
  });
  it('the plate bears on the block’s rear face; the mesh flange on the rails’ face', () => {
    const a = bracketA('P3'), b = a.plates.map(plateBox);
    expect(b[0].y0).toBeCloseTo(psuGeom({ psu: 'ATX', pos: 'P3', atxLen: 130 }).y1);
    expect(b[1].z0).toBe(RAIL_FACE);
    expect(b[2].x0).toBe(BR.x0);
    expect(b[3].y0).toBeCloseTo(b[0].y1);
    expect(a.tabHoles.every((p) => p[2] === BR.z1)).toBe(true);
  });
});

describe('adapter S (3.A.1 inset)', () => {
  it('its ATX holes are on the bracket’s (fan-to-front set), outside the SFX; its 6 SFX holes take the block’s 4 either way', () => {
    // SFX12V 2.0 fig 10, 6 / 119 along the 125 side and 6 / 31.75 / 57.5 across, from the SFX's corner (288.75, 49).
    const SFX6: P2[] = [[294.75, 55], [320.5, 55], [346.25, 55], [294.75, 168], [320.5, 168], [346.25, 168]];
    expect(SFX_S_HOLES).toHaveLength(6);
    for (const pos of POS) {
      const s = adapterS(pos), T = psuTop(pos);
      expect(s.atxHoles.map(xz)).toEqual(ATX_OUT);
      expect(s.sfxHoles.map(xz)).toEqual(SFX6);
      for (const p of [...s.atxHoles, ...s.sfxHoles]) expect(p[1]).toBeCloseTo(T - SHEET);
      for (const psuFan of FANS) {
        const m = { psu: 'SFXV', pos, atxLen: 140, psuFan } as const, g = psuGeom(m);
        const h = psuHoles(m).map(xz);
        expect(h).toHaveLength(4);
        for (const p of h) expect(SFX6.filter((q) => near(q, p, 1e-9))).toHaveLength(1);
        for (const p of s.atxHoles) expect(p[0] < g.x0 - 3.5 || p[0] > g.x1 + 3.5 || p[2] < g.z0 - 3.5 || p[2] > g.z1 + 3.5).toBe(true);
        const sc = psuScrews(m);
        expect(sc.filter((k) => k.hh > 0).map((k) => xz(k.c))).toEqual(ATX_OUT); // A → S
        expect(sc.filter((k) => k.hh === 0).map((k) => xz(k.c))).toEqual(h); // S → SFX, countersunk, the 4 corners (3.A.1)
        for (const k of sc.filter((q) => q.hh === 0)) expect(k.c[1]).toBeCloseTo(T);
      }
    }
  });
  it('3.A.1 S inset: the window spans the SFX hole rectangle and goes round all six holes', () => {
    const xs = S_WINDOW.map((p) => p[0]), zs = S_WINDOW.map((p) => p[1]);
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([294.75, 346.25, 55, 168]);
    for (const [x, z] of [[294.75, 55], [320.5, 55], [346.25, 168], [320.5, 168]] as P2[]) {
      expect(inPoly([x, z + (z < 100 ? 2 : -2)], S_WINDOW)).toBe(false);
      expect(polyDist([x, z], S_WINDOW)).toBeCloseTo(4.5, 6);
    }
    expect(inPoly([320.5, 111.5], S_WINDOW)).toBe(true);
  });
});

describe('faces: AC inlet, fan, sockets', () => {
  it('the AC inlet is reachable within the model’s error (inlet ±5, windows ±2): in the windows of A and S, or in the rail gap', () => {
    for (const m of mounts()) {
      const i = acInlet(m), g = psuGeom(m), c = inletCover(m);
      expect(c).toBe(inletCover({ ...m, pos: 'P3', atxLen: 170 })); // the same for every position
      if (g.down) expect(i.y1).toBeCloseTo(g.y1);
      else {
        expect(i.z0).toBe(RAIL_FACE);
        expect(i.x0).toBeGreaterThanOrEqual(RAIL_GAP[0]);
        expect(i.x1).toBeLessThanOrEqual(RAIL_GAP[1]);
        expect(c).toBe(0);
      }
      // The ATX turned with its fan to the board puts the inlet at the mesh end, front side: under the diagonal cut.
      if (m.psu === 'ATX' && m.psuFan === 'in') expect(c, JSON.stringify(m)).toBeGreaterThan(INLET_TOL);
      else expect(c, JSON.stringify(m)).toBeLessThanOrEqual(INLET_TOL);
    }
    expect(inletCover({ psu: 'ATX', pos: 'P2', atxLen: 140 })).toBe(0); // as 3.A.1 draws it
    expect(inletCover({ psu: 'SFXV', pos: 'P2', atxLen: 140, psuFan: 'in' })).toBe(0);
    expect(inletCover({ psu: 'SFXV', pos: 'P2', atxLen: 140 })).toBeGreaterThan(0); // its board-mesh corner, 5.2
    expect(inletCover({ psu: 'A', pos: 'P2', atxLen: 140 })).toBe(0);
  });
  it('3.B.1 inset: with the fan to the front the side SFX inlet is low and toward the front (x ≈ 304…335, y ≈ 107…139)', () => {
    const i = acInlet({ psu: 'SFXS', pos: 'P1', atxLen: 140, psuFan: 'out' });
    expect(Math.abs((i.x0 + i.x1) / 2 - 320)).toBeLessThan(5);
    expect(Math.abs((i.y0 + i.y1) / 2 - 124)).toBeLessThan(5);
  });
  it('3.A.1 S inset: with the fan to the front the vertical SFX inlet is at the mesh end, on the front side', () => {
    const m = { psu: 'SFXV', pos: 'P2', atxLen: 140, psuFan: 'out' } as const, i = acInlet(m), g = psuGeom(m);
    expect((i.z0 + i.z1) / 2).toBeLessThan((g.z0 + g.z1) / 2);
    expect((i.x0 + i.x1) / 2).toBeGreaterThan((g.x0 + g.x1) / 2);
  });
  it('3.B.2 / 3.A.3 / 3.A.1: the ATX inlet with the fan to the front lies across the face at the glass end, ears 40 apart along x', () => {
    const m = { psu: 'ATX', pos: 'P1', atxLen: 140 } as const, i = acInlet(m), e = inletEars(m);
    // Centres read off the manual (x, z): 3.B.2 (312.2, 151.3), the same from A's screws (320.6, 157.9), 3.A.3 ears'
    // middle (318.2, 152.8), the same from A's screws (320.5, 157.9), 3.A.1 from A's screws (317, 155).
    for (const [x, z] of [[312.2, 151.3], [320.6, 157.9], [318.2, 152.8], [320.5, 157.9], [317, 155]]) {
      expect(Math.abs((i.x0 + i.x1) / 2 - x)).toBeLessThanOrEqual(6);
      expect(Math.abs((i.z0 + i.z1) / 2 - z)).toBeLessThanOrEqual(5);
    }
    expect(i.x1 - i.x0).toBeGreaterThan(i.z1 - i.z0); // the long side along x (3.B.2: ears at x 291.9 / 332.5)
    expect(e[1][0] - e[0][0]).toBe(40); // a C14 screw flange (the manual: 40.6)
    expect(e.map((p) => p[0])).toEqual([297, 337]);
    expect(e[0][2]).toBe(e[1][2]);
    for (const p of e) {
      expect(p[1]).toBe(i.y1);
      expect(inPoly(xz(p), BR.window)).toBe(true); // in sight, as drawn
      expect(p[2]).toBeGreaterThan(i.z0);
      expect(p[2]).toBeLessThan(i.z1);
    }
    expect(inletEars({ ...m, psuFan: 'in' }).map(xz)).toEqual([[344, 51.5], [304, 51.5]]);
    expect(inletEars({ psu: 'SFXV', pos: 'P1', atxLen: 140 })).toEqual([]);
  });
  it('fan on the long side: to the front wall (out) or to the board (in)', () => {
    for (const m of mounts()) {
      const f = psuFanFace(m), g = psuGeom(m);
      expect(f.x).toBe(m.psuFan === 'out' ? g.x1 : g.x0);
      expect(f.dir).toBe(m.psuFan === 'out' ? 1 : -1);
      expect(f.r * 2).toBeLessThan(Math.min(g.y1 - g.y0, g.z1 - g.z0));
    }
    expect(psuFanFace({ psu: 'ATX', pos: 'P2', atxLen: 160 }).r).toBe(67);
    expect(psuFanFace({ psu: 'SFXV', pos: 'P2', atxLen: 160 }).r).toBe(46);
  });
  it('sockets on the face opposite the rear one (8.A.4s for the ATX), inside the cable zone', () => {
    for (const m of mounts()) {
      const g = psuGeom(m), k = psuSockets(m), z = psuCableZone(m);
      expect(k).toHaveLength(3);
      for (const b of k) {
        if (g.down) {
          expect(b.y1).toBe(g.y0);
          expect(b.x0).toBeGreaterThanOrEqual(g.x0);
          expect(b.x1).toBeLessThanOrEqual(g.x1);
          expect(b.x0).toBeGreaterThan(z.x0);
          expect(b.x1).toBeLessThan(z.x1);
        } else {
          expect(b.z0).toBe(g.z1);
          expect(b.y0).toBeGreaterThan(z.y0);
          expect(b.y1).toBeLessThan(z.y1);
        }
      }
    }
    // 8.A.4s registered to 5.S: centres x ≈ 297.9 / 315 / 332.6, 10 wide.
    const atx = psuSockets({ psu: 'ATX', pos: 'P2', atxLen: 140 });
    atx.forEach((b, k) => {
      expect(Math.abs((b.x0 + b.x1) / 2 - [297.9, 315, 332.6][k])).toBeLessThanOrEqual(0.5);
      expect(b.x1 - b.x0).toBeCloseTo(10, 9);
    });
  });
  it('rearUV maps (0, 0) to the corner away from the fan', () => {
    expect(rearUV({ psu: 'SFXS', pos: 'P1', atxLen: 140, psuFan: 'out' }, 0, 0)).toEqual([287.25, psuGeom({ psu: 'SFXS', pos: 'P1', atxLen: 140 }).y0, RAIL_FACE]);
  });
});

describe('plate helpers', () => {
  it('plate boxes for each normal axis', () => {
    const o: P2[] = [[0, 0], [10, 0], [10, 5], [0, 5]];
    const p = (axis: Plate['axis']): Plate => ({ n: 't', axis, at: 1, t: 2, outline: o, cuts: [], holes: [] });
    expect(plateBox(p('y'))).toEqual({ x0: 0, x1: 10, y0: 1, y1: 3, z0: 0, z1: 5 });
    expect(plateBox(p('z'))).toEqual({ x0: 0, x1: 10, y0: 0, y1: 5, z0: 1, z1: 3 });
    expect(plateBox(p('x'))).toEqual({ x0: 1, x1: 3, y0: 0, y1: 5, z0: 0, z1: 10 });
    expect(inPoly([5, 2], o)).toBe(true);
    expect(inPoly([11, 2], o)).toBe(false);
    expect(polyDist([5, 2], o)).toBeCloseTo(2);
    expect(polyDist([13, 9], o)).toBeCloseTo(5);
  });
});

describe('stock cable routes', () => {
  // The drawn curves (cables.ts: CatmullRomCurve3, centripetal; the case-mm → scene map is a uniform scale and shift).
  const samples = (pts: Pt3[]) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoints(300);
  const RAILS = [...Object.values(BAY_STEEL), ...WEB_BOXES, BAFFLE];
  const SOCKS: Pt3[] = [[149, 69, 131.2], [183, 48.68, 152]];
  // AC extension from the case's rear inlet to the tray's cable cover, as parts/cables.ts AC_IN.
  const AC: Pt3[] = [[36, 271.5, 28.5], [48, 272, 17], [70, 272, 13], [220, 272, 13]];
  it('keep out of the rails, the slanted web, the I/O module, the baffle and the glass, and never run through the block', () => {
    const bad: string[] = [];
    for (const m of mounts())
      for (const sock of SOCKS) {
        const inner = grow(psuGeom(m), -0.5);
        for (const [k, r] of Object.entries(stockRoutes(m, sock, AC)))
          for (const p of samples(r.pts)) {
            const c = ptBox(p, r.r);
            const hit = RAILS.some((b) => overlap(c, b)) || p.z + r.r >= GLASS_Z || p.y - r.r <= 2 || !!overlap(ptBox(p, 0.01), inner);
            if (hit && bad.length < 5) bad.push(`${JSON.stringify(m)} ${k} ${p.toArray().map((v) => v.toFixed(1))}`);
          }
      }
    expect(bad).toEqual([]);
  });
  it('12V-2x6 runs under the dual tower: clear of its stacks and fans, the front one raised or not', () => {
    const bad: string[] = [];
    for (const m of mounts())
      for (const sock of SOCKS)
        for (const coolRaise of [0, DUAL.raiseMax]) {
          const d = dualBoxes({ ...OWNER, cooler: 'air2', coolRaise }), r = stockRoutes(m, sock, AC).v12;
          for (const p of samples(r.pts))
            if (dualParts(d).some((b) => overlap(ptBox(p, r.r), b)) && bad.length < 5) bad.push(`${JSON.stringify(m)} ${p.toArray().map((v) => v.toFixed(1))}`);
        }
    expect(bad).toEqual([]);
  });
  it('vertical mounts: over bracket A only through its window (and S’s), clear of the screw heads; never through its flanges', () => {
    const bad: string[] = [];
    for (const m of vertical()) {
      const T = psuTop(m.pos), flanges = bracketA(m.pos).plates.slice(1).map(plateBox), r = stockRoutes(m, SOCKS[0], AC);
      // Where the inlet is under A's metal (the turned ATX, manual.ts warns cInlet) the plug's last drop goes onto it.
      const i = acInlet(m), shut = inletCover(m) > INLET_TOL;
      expect(shut).toBe(m.psu === 'ATX' && m.psuFan === 'in');
      for (const [k, q] of Object.entries(r))
        for (const p of samples(q.pts)) {
          const c = ptBox(p, q.r), w: P2 = [p.x, p.z];
          if (shut && k === 'ac' && overlap(c, { ...i, y1: T + 20 })) continue;
          let hit = flanges.some((f) => overlap(c, f));
          const over = p.x > BR.x0 - q.r && p.x < BR.x1 + q.r && p.z > BR.z0 - q.r && p.z < BR.z1 + q.r;
          if (over && p.y - q.r < T + SHEET + 2.2 && p.y + q.r > T - SHEET)
            hit ||= !inPoly(w, BR.window) || polyDist(w, BR.window) < q.r || (m.psu === 'SFXV' && !inPoly(w, S_WINDOW));
          if (hit && bad.length < 5) bad.push(`${JSON.stringify(m)} ${k} ${p.toArray().map((v) => v.toFixed(1))}`);
        }
      // The AC plug drops into the inlet from above.
      expect(r.ac.pts[r.ac.pts.length - 1][1]).toBeCloseTo(acInlet(m).y1);
    }
    expect(bad).toEqual([]);
  });
  it('the side SFX: AC into the inlet on the mesh side, the rest from the sockets facing the glass', () => {
    for (const psuFan of FANS) {
      const m = { psu: 'SFXS', pos: 'P2', atxLen: 140, psuFan } as const, r = stockRoutes(m, SOCKS[0], AC), g = psuGeom(m);
      expect(r.ac.pts[r.ac.pts.length - 1][2]).toBe(g.z0);
      for (const k of ['p24', 'cpu', 'v12'] as const) expect(r[k].pts[0][2]).toBeGreaterThan(g.z1);
    }
  });
});

describe('baffle screws into bracket A (owner, 21.12.2026: the screws under the top one hold the PSU bracket, P1…P4)', () => {
  const POS: Pos[] = ['P1', 'P2', 'P3', 'P4'];
  it('the baffle\'s rows under R1 are the tab\'s rows at P1…P4, its columns the tab\'s holes', () => {
    POS.forEach((pos, i) => {
      const h = bracketA(pos).tabHoles;
      for (const p of h) expect(Math.abs(p[1] - ROWS_L[i])).toBeLessThanOrEqual(0.5);
      expect(Math.abs(h[0][0] - COL_L)).toBeLessThanOrEqual(0.9);
      expect(Math.abs(h[1][0] - COL_R)).toBeLessThanOrEqual(0.9);
      expect(ROWS_R[i + 1]).toBe(ROWS_L[i]);
    });
  });
  it('R1 and the foot always (owner: two screws without the bracket); the pair at the bracket\'s row into its tab', () => {
    const tab = (pos: Pos) => bracketA(pos).plates[3].at - 0.5;
    const fixed = [[COL_R, ROWS_R[0], TOP_PLATE.z0 - 0.5], [FOOT[0], FOOT[1], FLOOR_TAB.z0 - 0.5]];
    for (const psu of ['A', 'B', 'SFXS'] as const) expect(baffleScrews({ psu, pos: 'P2' })).toEqual(fixed);
    for (const psu of ['ATX', 'SFXV'] as const)
      POS.forEach((pos, i) => {
        const s = baffleScrews({ psu, pos });
        expect(s).toEqual([fixed[0], [COL_R, ROWS_L[i], tab(pos)], [COL_L, ROWS_L[i], tab(pos)], fixed[1]]);
        expect(tab(pos)).toBeLessThan(BAFFLE_Z); // through the plate into the tab behind it
      });
  });
});
