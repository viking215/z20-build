// Dual-tower air cooler: its boxes, the red zones it can really cause (glass, RAM) and the ones it cannot; RAM height
// against the AIO's top fans.
import { describe, it, expect } from 'vitest';
import {
  DUAL, CPU, COOLER_IHS, COOLER_MAX, GLASS_Z, GLASS_ROOM, RAM, ramBoxes, dualBoxes, dualParts, coolTop, ramGap, raiseLeft, clrTop, partHits,
  overlap, psuBoxes, cardBox, OWN_PSU, FRONT_FAN, DRIVE, type Box,
} from '../../src/rules/geom';
import { FAN_TOP, ROWS_SHIFT, aioLayout, topFanBox } from '../../src/rules/topMount';
import { compat, rowGuess } from '../../src/rules/manual';
import { wiring } from '../../src/rules/wiring';
import { partClashes, partWarns } from '../../src/rules/gpuCheck';
import { GPUS } from '../../src/rules/gpus';
import { DEFAULT, OWNER, CHOICES, normalize, isAir, stateFromHash, type State } from '../../src/config/state';

const S = (o: Partial<State> = {}): State => ({ ...OWNER, cooler: 'air2', top: 'lw120', ...o });
const kinds = (s: State) => partHits(s, GPUS[0]).map((h) => h.k);
const keys = (s: State) => compat(s, GPUS[0]).map((l) => l.k);
const line = (s: State, k: string) => compat(s, GPUS[0]).find((l) => l.k === k);
const HS = [145, 150, 155, 160, 161.2, 161.3, 163, 164, 170, 200];
const RS = [0, 0.5, 1, 5, 8, 12, 13, 20];
const CS = [20, 35, 42, 50, 80];
const MS = [25, 31, 40, 44, 56, 70];

describe('dual tower boxes (PA120 SE blueprint)', () => {
  it('stacks, covers or pipe ends, middle and front fan in a row along x over the socket', () => {
    const d = dualBoxes(S());
    expect([d.rear.x0, d.rear.x1, d.front.x0, d.front.x1]).toEqual([79, 119, 149, 189]);
    expect([d.mid.x0, d.mid.x1, d.fan?.x0, d.fan?.x1]).toEqual([121.5, 146.5, 189, 214]);
    expect([d.rear.y0, d.rear.y1, d.mid.y0, d.mid.y1]).toEqual([CPU.y - 62.5, CPU.y + 62.5, CPU.y - 60, CPU.y + 60]);
    // Fins from 38 to 8 under the top; the pipe ends (or the covers over them) make the 155.
    expect(d.rear.z0).toBeCloseTo(COOLER_IHS + 38);
    expect(d.rear.z1).toBeCloseTo(COOLER_IHS + 155 - 8);
    // Covers by default: over each stack's footprint, from the top fin to the top.
    expect(d.caps).toEqual([{ ...d.rear, z0: d.rear.z1, z1: COOLER_IHS + 155 }, { ...d.front, z0: d.front.z1, z1: COOLER_IHS + 155 }]);
    const n = dualBoxes(S({ coolCap: false }));
    expect(n.caps.map((c) => [c.x0, c.x1])).toEqual([[96, 102], [166, 172]]);
    expect([n.caps[0].y0, n.caps[0].y1, n.caps[0].z1]).toEqual([CPU.y - 48, CPU.y + 48, COOLER_IHS + 155]);
    expect([d.h, d.top, d.clr]).toEqual([155, 155, 35]);
    expect(dualParts(d)).toHaveLength(6);
  });
  it('the clearance is the tallest RAM: the front fan\'s bottom that far over the modules\' bottom edge', () => {
    const d = dualBoxes(S());
    expect(d.fan!.z0).toBeCloseTo(RAM.z0 + 35);
    expect(d.mid.z0).toBeCloseTo(RAM.z0 + 35);
    // DeepCool AK620 (160 high, 43 clearance per spec) over 43 mm RAM: touching, not on it.
    expect(ramGap(S({ coolerH2: 160, coolClr: 43, ramH: 43 }))).toBe(0);
    expect(line(S({ coolerH2: 160, coolClr: 43, ramH: 43 }), 'cCoolRamOk')?.p).toEqual({ ram: 43, c: 43, g: 0 });
    expect(line(S({ ramH: 35 }), 'cCoolRamOk')?.p).toMatchObject({ g: 0 });
    // A low clearance: the middle fan stops on the spring screw, the front one goes lower.
    const lo = dualBoxes(S({ coolClr: 20 }));
    expect([lo.mid.z0, lo.fan!.z0]).toEqual([COOLER_IHS + DUAL.screw, RAM.z0 + 20]);
  });
  it('the fans stay within the cooler\'s height: the clearance is capped by it', () => {
    expect([clrTop(155), clrTop(145), clrTop(163), clrTop(100)]).toEqual([39.6, 29.6, 47.6, 29.6]);
    const hi = dualBoxes(S({ coolClr: 50 }));
    expect([hi.clr, hi.top, hi.fan!.z1, hi.mid.z1]).toEqual([39.6, 155, COOLER_IHS + 155, COOLER_IHS + 155]);
    expect(line(S({ coolClr: 50 }), 'cCoolClrTop')).toEqual({ lvl: 'info', k: 'cCoolClrTop', p: { c: 50, h: 155, max: 39.6 } });
    expect(keys(S({ coolClr: 39.6 }))).not.toContain('cCoolClrTop');
    // The lowest dual tower: the middle fan under the top rather than on the spring screw.
    const lo = dualBoxes(S({ coolerH2: DUAL.hMin, coolFans: 1 }));
    expect([lo.clr, lo.top, lo.mid.z1]).toEqual([29.6, DUAL.hMin, COOLER_IHS + DUAL.hMin]);
    expect(keys(S({ coolerH2: DUAL.hMin }))).not.toContain('cCoolUp');
    expect(line(S({ coolerH2: DUAL.hMin }), 'cCoolOk')?.p).toEqual({ h: DUAL.hMin, max: COOLER_MAX.amd, cpu: 'AMD' });
  });
  it('one fan: no front fan, the raise is ignored', () => {
    const d = dualBoxes(S({ coolFans: 1, coolRaise: 10 }));
    expect(d.fan).toBeNull();
    expect(d.top).toBe(155);
    expect(dualParts(d)).toHaveLength(5);
  });
  it('rear fan on intake: the second fan on the rear stack\'s rear face, level with the middle one; no raise, no RAM line', () => {
    const s = S({ airflow: 'rearIn', coolRaise: 8, ramH: 70 }), d = dualBoxes(s);
    expect(d.back).toBe(true);
    expect([d.fan?.x0, d.fan?.x1]).toEqual([54, 79]); // 25 in front of the rear case fan (to x 29)
    expect([d.fan?.z0, d.fan?.z1]).toEqual([d.mid.z0, d.mid.z1]);
    expect(d.fan!.z0).toBeGreaterThanOrEqual(COOLER_IHS + DUAL.screw);
    expect(d.top).toBe(d.h);
    expect(ramGap(s)).toBeNull();
    expect(kinds(s)).not.toContain('coolRam');
    expect(keys(s).filter((k) => k.startsWith('cCoolRam'))).toEqual([]);
    const one = dualBoxes(S({ airflow: 'rearIn', coolFans: 1 }));
    expect([one.back, one.fan]).toEqual([false, null]);
    expect(dualBoxes(S()).back).toBe(false);
  });
  it('the front fan rises on its clips within its range (over the cooler\'s top); the height is at least DUAL.hMin', () => {
    expect(dualBoxes(S({ coolRaise: 8 })).fan!.z0).toBeCloseTo(RAM.z0 + 35 + 8);
    expect(dualBoxes(S({ coolRaise: 8 })).top).toBe(158.4);
    expect(line(S({ coolRaise: 8 }), 'cCoolUp')).toEqual({ lvl: 'info', k: 'cCoolUp', p: { h: 158.4, h0: 155 } });
    expect(keys(S({ coolRaise: 4 }))).not.toContain('cCoolUp');
    expect(dualBoxes(S({ coolRaise: 50 })).fan!.z0).toBeCloseTo(RAM.z0 + 35 + DUAL.raiseMax);
    expect(dualBoxes(S({ coolRaise: -5 })).fan!.z0).toBeCloseTo(RAM.z0 + 35);
    expect(dualBoxes(S({ coolerH2: 60 })).h).toBe(DUAL.hMin);
  });
  it('overall height: the single tower its field, the dual tower its top', () => {
    expect(coolTop(S({ cooler: 'air', coolerH: 120 }))).toBe(120);
    expect(coolTop(S({ coolRaise: 8 }))).toBe(158.4);
  });
  it('RAM boxes follow the drawn modules (A2 / B2), their height from the panel', () => {
    expect(ramBoxes(RAM.h).map((b) => [b.x0, b.x1])).toEqual([[194.22, 202.08], [212.42, 220.28]]);
    expect(ramBoxes(RAM.h)[0].z1).toBeCloseTo(57.2);
    expect(ramBoxes(44)[1].z1).toBeCloseTo(61.2);
  });
});

describe('dual tower red zones', () => {
  it('PA120 SE with 35 mm clearance sits 5 mm on the 40 mm RAM; a raise of 5 clears it', () => {
    expect(ramGap(S())).toBe(-5);
    expect(kinds(S())).toEqual(['coolRam', 'coolRam']);
    expect(line(S(), 'cCoolRam')).toEqual({ lvl: 'bad', k: 'cCoolRam', p: { ram: 40, c: 35, g: 5 } });
    expect(kinds(S({ coolRaise: 5 }))).toEqual([]);
    expect(line(S({ coolRaise: 5 }), 'cCoolRamOk')?.p).toEqual({ ram: 40, c: 35, g: 0 });
    expect(line(S({ coolRaise: 6 }), 'cCoolRamOk')?.p).toMatchObject({ g: 1 });
    // The clearance used is the one the height allows (42 under a 155 cooler: 39.6).
    expect(line(S({ coolClr: 42 }), 'cCoolRam')?.p).toEqual({ ram: 40, c: 39.6, g: 0.4 });
    expect(line(S({ ramH: 31 }), 'cCoolRamOk')?.p).toMatchObject({ g: 4 });
    expect(ramGap(S({ coolFans: 1 }))).toBeNull();
    expect(kinds(S({ coolFans: 1 }))).toEqual([]);
    expect(keys(S({ coolFans: 1 }))).not.toContain('cCoolRamOk');
  });
  it('when the clips or the glass cannot give the raise, the line says so', () => {
    // 56 mm RAM: 21 mm needed, the glass leaves 11.3.
    expect(line(S({ ramH: 56 }), 'cCoolRamNo')).toEqual({ lvl: 'bad', k: 'cCoolRamNo', p: { ram: 56, c: 35, g: 21, max: DUAL.raiseMax } });
    // Already raised 5: 16 more.
    expect(line(S({ ramH: 56, coolRaise: 5 }), 'cCoolRamNo')?.p).toMatchObject({ g: 16 });
    // 10.4 needed, the clips would give it, but the fan would go into the glass first.
    const s = S({ coolClr: 39.6, ramH: 50 });
    expect(raiseLeft(s)).toBeCloseTo(GLASS_Z - (RAM.z0 + 39.6 + 120));
    expect(raiseLeft(s)).toBeLessThan(DUAL.raiseMax);
    expect(keys(s)).toContain('cCoolRamNo');
    // Clips used up; with the full raise the default fan already goes 2.2 into the glass (163.4 over the lid).
    expect(raiseLeft(S({ coolClr: 30, coolRaise: 20 }))).toBe(0);
    expect(raiseLeft(S({ coolRaise: 20 }))).toBe(-2.2);
  });
  it('the glass: red over the manual limit, orange (a ! line) within it past the model room, where a part is drawn past it', () => {
    expect(kinds(S({ coolRaise: 5 }))).toEqual([]);
    expect(kinds(S({ coolerH2: GLASS_ROOM, coolRaise: 5 }))).toEqual([]);
    // Covers (or pipe ends) first.
    expect(kinds(S({ coolerH2: 161.3, coolRaise: 5 }))).toEqual(['coolModel', 'coolModel']);
    expect(kinds(S({ coolerH2: 161.3, coolRaise: 5, coolCap: false }))).toEqual(['coolModel', 'coolModel']);
    expect(line(S({ coolerH2: 163, coolRaise: 5 }), 'cCoolModel')).toEqual({ lvl: 'warn', k: 'cCoolModel', p: { h: 163, max: COOLER_MAX.amd, cpu: 'AMD', room: GLASS_ROOM, g: 1.8 } });
    expect(partClashes(S({ coolerH2: 163, coolRaise: 5 }), GPUS[0])).toEqual([]);
    expect(partWarns(S({ coolerH2: 163, coolRaise: 5 }), GPUS[0])).toHaveLength(2);
    expect(compat(S({ coolerH2: 163, coolRaise: 5 }), GPUS[0]).some((l) => l.lvl === 'bad')).toBe(false);
    expect(kinds(S({ coolerH2: 164, coolRaise: 5 }))).toEqual(['coolGlass', 'coolGlass']);
    expect(keys(S({ coolerH2: 164, coolRaise: 5 }))).toContain('cCoolBad');
    expect(keys(S({ coolerH2: 164, coolRaise: 5 }))).not.toContain('cCoolModel');
    // Taller: the fins too.
    expect(kinds(S({ coolerH2: 175, coolRaise: 5 })).filter((k) => k === 'coolGlass')).toHaveLength(4);
    // Highest clearance and raise: the front fan over the manual's limit, the rest inside.
    expect(kinds(S({ coolClr: 39.6, coolRaise: 13 }))).toEqual(['coolGlass']);
    expect(keys(S({ coolClr: 39.6, coolRaise: 13 }))).toContain('cCoolBad');
    expect(line(S({ coolClr: 39.6, coolRaise: 13 }), 'cCoolUp')?.p).toEqual({ h: 168, h0: 155 });
    expect(keys(S())).toContain('cCool2Src');
    expect(line(S({ coolRaise: 5 }), 'cCoolOk')?.p).toEqual({ h: 155.4, max: COOLER_MAX.amd, cpu: 'AMD' });
  });
  it('a red zone exactly when there is a ✗ line, orange exactly with a ! line; fans within the height unless raised; advice that works', () => {
    for (const coolerH2 of HS) for (const coolRaise of RS) for (const coolFans of [1, 2] as const) for (const coolClr of CS) for (const ramH of MS) for (const coolCap of [true, false]) {
      const s = normalize(S({ coolerH2, coolRaise, coolFans, coolClr, ramH, coolCap })), k = kinds(s), L = compat(s, GPUS[0]), id = JSON.stringify(s);
      const d = dualBoxes(s), past = dualParts(d).some((b) => b.z1 > GLASS_Z);
      expect(k.includes('coolRam'), id).toBe(L.some((l) => l.k === 'cCoolRam' || l.k === 'cCoolRamNo'));
      expect(k.includes('coolGlass'), id).toBe(L.some((l) => l.k === 'cCoolBad'));
      expect(k.includes('coolModel'), id).toBe(L.some((l) => l.k === 'cCoolModel' && l.lvl === 'warn'));
      expect(k.includes('coolGlass') || k.includes('coolModel'), id).toBe(past);
      expect(partClashes(s, GPUS[0]).length > 0, id).toBe(L.some((l) => l.lvl === 'bad'));
      expect(partWarns(s, GPUS[0]).length > 0, id).toBe(L.some((l) => l.lvl === 'warn'));
      // The field's clearance as far as the height takes it (else a line says so); only a raised front fan goes over the height.
      expect(d.clr, id).toBe(Math.min(s.coolClr, clrTop(d.h)));
      expect(d.clr < s.coolClr, id).toBe(L.some((l) => l.k === 'cCoolClrTop'));
      for (const b of [d.rear, d.front, ...d.caps, d.mid]) expect(b.z1, id).toBeLessThanOrEqual(COOLER_IHS + d.h + 1e-9);
      if (d.fan) expect(d.fan.z1 - s.coolRaise, id).toBeLessThanOrEqual(COOLER_IHS + d.h + 1e-9);
      expect(d.top > d.h, id).toBe(L.some((l) => l.k === 'cCoolUp'));
      const adv = L.find((l) => l.k === 'cCoolRam');
      if (adv) {
        const t = { ...s, coolRaise: s.coolRaise + (adv.p!.g as number) };
        expect(kinds(t), id).not.toContain('coolRam');
        expect(dualBoxes(t).fan!.z1, id).toBeLessThanOrEqual(GLASS_Z);
        expect(t.coolRaise, id).toBeLessThanOrEqual(DUAL.raiseMax);
      }
    }
  });
  it('clears the rear fan, the top fans, the card in slot 1, the board, the front bay and every PSU', () => {
    // Rear fan options at the rear wall (parts/fanSet.ts: 120 x 1…26, ZB x 1…29, 92 x 1…26), never slim with a cooler.
    const rear: Box = { x0: 0, x1: 30, y0: 0, y1: 295, z0: 0, z1: 186 };
    // Top fans lifted onto the bracket (rules/topMount.ts FAN_TOP.air; ZB 28.3 thick with its lights, FRAME).
    const topFans: Box = { x0: 0, x1: 370, y0: FAN_TOP.air - 31, y1: 295, z0: 0, z1: 186 };
    // Board parts around the socket (parts/board.ts): I/O shroud, VRM heatsinks, EPS, 24-pin, DIMM slots.
    const board: Box[] = [
      { x0: 3, x1: 39, y0: 95.5, y1: 251.5, z0: 14.2, z1: 54.2 },
      { x0: 37, x1: 73, y0: 102.5, y1: 234.5, z0: 14.2, z1: 46.2 },
      { x0: 57, x1: 168, y0: 225.5, y1: 252.5, z0: 14.2, z1: 46.2 },
      { x0: 236, x1: 247, y0: 130.5, y1: 183.5, z0: 14.2, z1: 27.2 },
      { x0: 185.85, x1: 219.55, y0: 106.9, y1: 249.2, z0: 14.2, z1: 19.2 },
    ];
    // Front bay web (parts/chassis/bay.ts WEB x 255.3…269.4).
    const bay: Box = { x0: 255.3, x1: 370, y0: 0, y1: 295, z0: 0, z1: 186 };
    const psus: Box[] = [OWN_PSU.A, OWN_PSU.B, FRONT_FAN, ...Object.values(DRIVE)];
    const C = CHOICES as Record<keyof State, (string | number)[]>;
    for (const psu of ['ATX', 'SFXV', 'SFXS'] as const) for (const pos of C.pos) for (const atxLen of C.atxLen)
      psus.push(...psuBoxes({ psu, pos: pos as State['pos'], atxLen: atxLen as number }));
    const cards = GPUS.map((g) => cardBox(g, 1));
    for (const coolerH2 of HS) for (const coolRaise of RS) for (const coolClr of CS) for (const coolCap of [true, false]) {
      const d = dualBoxes(S({ coolerH2, coolRaise, coolClr, coolCap }));
      for (const b of dualParts(d))
        for (const o of [rear, topFans, bay, ...board, ...psus, ...cards]) expect(overlap(b, o), JSON.stringify({ coolerH2, coolRaise, coolClr, b, o })).toBeNull();
    }
  });
});

describe('RAM height against the AIO top fans', () => {
  it('a warning (orange) past the room under the fans, which follows the assumed slot field; how far it goes in along its height', () => {
    const A = (o: Partial<State>) => ({ ...OWNER, ...o }) as State;
    const warn = (s: State) => compat(s, GPUS[0]).find((x) => x.k === 'cRamTop');
    expect(kinds(A({}))).toEqual([]);
    expect(kinds(A({ ramH: 40.1 }))).toEqual([]);
    expect(kinds(A({ ramH: 41 }))).toEqual(['ramTop', 'ramTop']);
    expect(partClashes(A({ ramH: 41 }), GPUS[0])).toEqual([]);
    expect(partWarns(A({ ramH: 41 }), GPUS[0])).toHaveLength(2);
    // ZB-240 (123.3 wide with its side lights): room 40.65 in the model, 46.65 with the field as drawn.
    expect(warn(A({ ramH: 41 }))).toEqual({ lvl: 'warn', k: 'cRamTop', p: { ram: 41, g: 0.4, max: 40.6, off: ROWS_SHIFT, maxD: 46.6 } });
    expect(warn(A({ ramH: 70 }))?.p).toMatchObject({ g: 29.4 });
    // Light Wings 120: 1.6 mm more room; the depth grows with the RAM, not capped by the module's thickness.
    expect(kinds(A({ top: 'lw120', ramH: 42.2 }))).toEqual([]);
    expect(warn(A({ top: 'lw120', ramH: 56 }))?.p).toEqual({ ram: 56, g: 13.7, max: 42.3, off: ROWS_SHIFT, maxD: 48.3 });
    expect(warn(A({ top: 'lw120', ramH: 70 }))?.p).toMatchObject({ g: 27.7 });
    for (const o of [{ psu: 'ATX', pos: 'P2' }, { psu: 'SFXS' }, { psu: 'SFXV', pos: 'P4' }] as Partial<State>[]) expect(kinds(A({ ...o, ramH: 50 })), JSON.stringify(o)).toContain('ramTop');
    // No AIO fans over the RAM: a tower cooler lifts them onto the plate; no top fans.
    expect(kinds(A({ cooler: 'air', ramH: 70 }))).toEqual([]);
    expect(kinds(A({ top: 'none', ramH: 70 }))).toEqual([]);
  });
  it('layouts and fan boxes', () => {
    expect([aioLayout({ psu: 'A', pos: 'P4' }), aioLayout({ psu: 'ATX', pos: 'P2' }), aioLayout({ psu: 'ATX', pos: 'P4' }), aioLayout({ psu: 'SFXS', pos: 'P2' })]).toEqual(['own', 'rear', 'front', 'front']);
    const z = topFanBox('zb240', 'own'), w = topFanBox('lw120', 'own');
    const r = (b: Box) => [b.x1 - b.x0, b.z1 - b.z0, b.y1 - b.y0].map((v) => Math.round(v * 10) / 10);
    expect(r(z)).toEqual([242.3, 123.3, 28.3]);
    expect([...r(w), w.y1]).toEqual([240, 120, 25.3, FAN_TOP.aio]);
  });
});

describe('dual tower in the state, wiring and manual rows', () => {
  it('normalize: dual tower no lower than DUAL.hMin (own height field), raise within the clips, panel ranges', () => {
    expect(normalize(S({ coolerH2: 100 })).coolerH2).toBe(DUAL.hMin);
    expect(normalize(S({ cooler: 'air', coolerH: 100 })).coolerH).toBe(100);
    expect(normalize(S({ coolRaise: 40 })).coolRaise).toBe(DUAL.raiseMax);
    expect(normalize(S({ coolRaise: -3 })).coolRaise).toBe(0);
    expect(normalize(S({ coolRaise: 7 })).coolRaise).toBe(7);
    // Clearance: the panel range; one the height cannot take is kept (the model uses clrTop and says so).
    expect([normalize(S({ coolClr: 5 })).coolClr, normalize(S({ coolClr: 100 })).coolClr]).toEqual([DUAL.clrMin, DUAL.clrMax]);
    expect(normalize(S({ coolerH2: 100, coolClr: 35 })).coolClr).toBe(35);
    expect([normalize(S({ ramH: 10 })).ramH, normalize(S({ ramH: 99 })).ramH, normalize(S({ ramH: 44 })).ramH]).toEqual([RAM.hMin, RAM.hMax, 44]);
    expect([DEFAULT.coolerH2, DEFAULT.coolClr, DEFAULT.ramH, DEFAULT.coolCap]).toEqual([155, DUAL.clr, RAM.h, true]);
  });
  it('the address takes the new fields', () => {
    const h = (o: unknown) => '#s=' + encodeURIComponent(JSON.stringify(o));
    expect(stateFromHash(h({ cooler: 'air2', coolFans: 1, coolRaise: 6, coolerH2: 160, coolClr: 42, ramH: 44 }))).toEqual({ cooler: 'air2', coolFans: 1, coolRaise: 6, coolerH2: 160, coolClr: 42, ramH: 44 });
    expect(stateFromHash(h({ cooler: 'air3', coolFans: 3 }))).toEqual({});
    expect(stateFromHash(h({ coolCap: false }))).toEqual({ coolCap: false });
    expect(stateFromHash(h({ coolCap: 'no' }))).toEqual({});
    expect(stateFromHash(h({ cpu: 'intel' }))).toEqual({ cpu: 'intel' });
    expect(stateFromHash(h({ cpu: 'arm' }))).toEqual({});
  });
  it('air modes', () => {
    expect([isAir({ cooler: 'aio' }), isAir({ cooler: 'air' }), isAir({ cooler: 'air2' })]).toEqual([false, true, true]);
    expect(rowGuess({ cooler: 'air2', top: 'none' })).toBe(true);
  });
  it('two cooler fans go to CPU_FAN1 through a Y-splitter, one directly; the top fans to the pump header', () => {
    const w = wiring(S());
    expect(w.map((x) => x.k).slice(0, 3)).toEqual(['wHead', 'wCooler2', 'wTopLW']);
    expect(w[2].p).toEqual({ s: 120, h: 'PUMP_SYS1' });
    expect(wiring(S({ coolFans: 1 }))[1].k).toBe('wCooler');
    expect(wiring(S({ top: 'zb240', rear: 'zb120', bot: 'zb240', front: 'lw140' }))[1].k).toBe('wCooler2');
  });
});
