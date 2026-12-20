import { describe, it, expect } from 'vitest';
import { gpuLimit, gpuChecks, cardClashes, partClashes } from '../../src/rules/gpuCheck';
import { GPUS, gpuById, type Gpu } from '../../src/rules/gpus';
import { DEFAULT, type State } from '../../src/config/state';

const S = (o: Partial<State> = {}): State => ({ ...DEFAULT, ...o });
const G = (id: string) => gpuById(id);
const card = (o: Partial<Gpu>): Gpu => ({ ...G('custom'), name: 'x', ...o });
const line = (r: ReturnType<typeof gpuChecks>, k: string) => r.lines.find((l) => l.k === k);

describe('length limit', () => {
  it('own layouts: up to the PSU on the floor', () => {
    expect(gpuLimit(S())).toEqual({ lim: 293.5, why: 'wOwn' });
    expect(gpuLimit(S({ psu: 'B' }))).toEqual({ lim: 283, why: 'wOwnB' });
  });
  it('table cells with footnotes', () => {
    expect(gpuLimit(S({ psu: 'ATX', atxLen: 150 }))).toMatchObject({ lim: 280, why: 'wTbl3', p: { slot: 1 } });
    expect(gpuLimit(S({ psu: 'ATX', atxLen: 140 }))).toMatchObject({ lim: 363, why: 'wTbl1' });
    expect(gpuLimit(S({ psu: 'ATX', atxLen: 170 }))).toMatchObject({ lim: 273, why: 'wTbl' });
    expect(gpuLimit(S({ psu: 'ATX', atxLen: 150, slot: 2 }))).toMatchObject({ lim: 363, why: 'wTbl', p: { slot: 2 } });
    expect(gpuLimit(S({ psu: 'ATX', pos: 'P1', atxLen: 160, cooler: 'air', top: 'lw120' }))).toMatchObject({ lim: 280, why: 'wTbl3', p: { row: { k: 'rowF120' } } });
    expect(gpuLimit(S({ psu: 'SFXS' }))).toMatchObject({ lim: 363, why: 'wTbl', p: { row: { k: 'rowAio' } } });
    expect(gpuLimit(S({ psu: 'SFXV', pos: 'P3' }))).toMatchObject({ lim: 363, why: 'wTbl' });
  });
  it('outside the table: the model rule', () => {
    expect(gpuLimit(S({ psu: 'ATX', pos: 'P4', atxLen: 180 }))).toEqual({ lim: 276, why: 'wHit' });
    expect(gpuLimit(S({ psu: 'ATX', pos: 'P3', atxLen: 130 }))).toEqual({ lim: 280, why: 'wGeo' });
    expect(gpuLimit(S({ psu: 'ATX', pos: 'P1', atxLen: 130 }))).toEqual({ lim: 363, why: 'wCase' });
    expect(gpuLimit(S({ psu: 'SFXV', pos: 'P1' }))).toEqual({ lim: 363, why: 'wCase' });
  });
  it('slot 2 moves the card away from a low PSU', () => {
    expect(gpuLimit(S({ psu: 'ATX', pos: 'P3', atxLen: 130, slot: 1 })).why).toBe('wGeo');
    expect(gpuLimit(S({ psu: 'ATX', pos: 'P3', atxLen: 130, slot: 2 })).why).toBe('wCase');
  });
});

describe('clearances', () => {
  it('the owner’s build fits', () => {
    const r = gpuChecks(S(), G('fe5070'));
    expect(r.verdict).toBe('yes');
    expect(line(r, 'thOk')?.p).toMatchObject({ g: 19, to: { k: 'toFans' } });
    expect(line(r, 'glOk')?.p).toMatchObject({ g: 54.1 });
    expect(line(r, 'pwrOk')).toBeTruthy();
  });
  it('5080 / 5090 FE are too long for option A; the 5090 wants a bigger PSU', () => {
    for (const id of ['fe5080', 'fe5090']) {
      const r = gpuChecks(S(), G(id));
      expect(r.verdict).toBe('no');
      expect(line(r, 'lenBad')?.p).toMatchObject({ d: 10.5 });
    }
    expect(line(gpuChecks(S(), G('fe5080')), 'pwrLow')).toBeTruthy();
    expect(line(gpuChecks(S(), G('fe5090')), 'pwrLow')?.p).toMatchObject({ tgp: 575, rec: 1000, w: 750 });
    expect(gpuChecks(S({ psu: 'SFXS' }), G('fe5090')).verdict).toBe('yes');
    expect(line(gpuChecks(S({ psu: 'SFXS' }), G('fe5090')), 'pwrRec')).toBeTruthy();
  });
  it('a thick card runs into the bottom 140s and the glass', () => {
    const r = gpuChecks(S({ bot: 'lw140x2' }), G('tuf5070ti'));
    expect(line(r, 'thBad')?.p).toMatchObject({ g: 0.5, on: { k: 'onFans' } });
    expect(r.glassBad).toBe(true);
    expect(r.verdict).toBe('no');
    expect(line(r, 'slBad')).toBeUndefined();
  });
  it('slot 2: fewer slots and closer to the fans', () => {
    expect(line(gpuChecks(S({ slot: 2 }), G('tuf5070ti')), 'slBad2')).toBeTruthy();
    expect(line(gpuChecks(S({ slot: 1 }), card({ T: 90 })), 'slBad')).toBeTruthy();
    expect(line(gpuChecks(S({ slot: 2 }), G('fe5070')), 'thBad')?.p).toMatchObject({ g: 1.3 });
  });
  it('without bottom fans the gap is to the floor', () => {
    const r = gpuChecks(S({ bot: 'none' }), G('fe5070'));
    expect(line(r, 'thOk')?.p).toMatchObject({ g: 47, to: { k: 'toFloor' } });
    expect(line(gpuChecks(S({ bot: 'none' }), card({ T: 82 })), 'thOk')).toBeTruthy();
    expect(line(gpuChecks(S({ bot: 'none' }), card({ T: 88 })), 'thBad')?.p).toMatchObject({ on: { k: 'onFloor' } });
  });
  it('touching and tight', () => {
    expect(line(gpuChecks(S(), card({ T: 58 })), 'thTouch')).toBeTruthy();
    const r = gpuChecks(S(), card({ T: 53 }));
    expect(line(r, 'thTight')).toBeTruthy();
    expect(r.verdict).toBe('tight');
  });
  it('no power line for cards without NVIDIA numbers', () => {
    const r = gpuChecks(S(), G('prime5070'));
    expect(r.lines.some((l) => l.k.startsWith('pwr'))).toBe(false);
  });
});

describe('red zones', () => {
  it('none for the owner’s build', () => {
    expect(cardClashes(S(), G('fe5070'))).toEqual([]);
  });
  it('bottom fans and the PSU', () => {
    const z = cardClashes(S({ bot: 'lw140x2' }), G('tuf5070ti'));
    expect(z).toHaveLength(2);
    expect(z.some((b) => b.y1 === 27 && b.y0 === 26.5)).toBe(true);
    expect(z.some((b) => b.x0 === 294.5)).toBe(true);
  });
  it('the cable zone of a long ATX', () => {
    const z = cardClashes(S({ psu: 'ATX', atxLen: 160 }), G('prime5070'));
    expect(z).toHaveLength(1);
    expect(z[0]).toMatchObject({ y0: 70, y1: 89 });
  });
  it('a drive in the way', () => {
    expect(cardClashes(S({ psu: 'ATX', drive: 'ssdSide', slot: 1, bot: 'none' }), card({ L: 300, T: 40 }))).toEqual([]);
    const s = S({ psu: 'SFXS', drive: 'hddAdd', bot: 'none', slot: 2 }), c = card({ L: 300, T: 60 });
    expect(cardClashes(s, c)).toHaveLength(1);
    const r = gpuChecks(s, c);
    expect(line(r, 'drvHit')?.p).toMatchObject({ g: 25.3 });
    expect(r.verdict).toBe('no');
    expect(line(gpuChecks(S({ psu: 'ATX', drive: 'hddStd', bot: 'lw140' }), G('fe5070')), 'drvHit')).toBeUndefined();
  });
});

describe('card list', () => {
  it('unique ids, FE cards have power numbers and a short name', () => {
    expect(new Set(GPUS.map((g) => g.id)).size).toBe(GPUS.length);
    for (const g of GPUS.filter((g) => g.fe)) expect(g.tgp && g.rec && g.short).toBeTruthy();
  });
  it('5080 and 5090 FE: 304 × 137, 2 slots', () => {
    for (const id of ['fe5080', 'fe5090']) expect(G(id)).toMatchObject({ L: 304, H: 137, T: 40, fe: true });
  });
  it('unknown id falls back to the first card', () => {
    expect(gpuById('nope').id).toBe('fe5070');
  });
});

describe('other parts in red', () => {
  it('nothing in the owner’s build', () => {
    expect(partClashes(S(), G('fe5070'))).toEqual([]);
  });
  it('a drive on the bottom fans and on the own PSU', () => {
    expect(partClashes(S({ psu: 'ATX', drive: 'hddStd', bot: 'lw140x2' }), G('fe5070'))).toHaveLength(1);
    expect(partClashes(S({ psu: 'ATX', drive: 'hddStd', bot: 'lw140' }), G('fe5070'))).toEqual([]);
    expect(partClashes(S({ drive: 'ssdBot', bot: 'none' }), G('fe5070'))).toHaveLength(1);
    expect(partClashes(S({ psu: 'B', drive: 'ssdSide', bot: 'none', front: 'none' }), G('fe5070'))).toEqual([]);
    // The side SSD sits on the front frame, where the own layouts' front 140 is.
    expect(partClashes(S({ psu: 'B', drive: 'ssdSide', bot: 'none' }), G('fe5070'))).toHaveLength(1);
  });
  it('the support bracket on the fans or a drive', () => {
    expect(partClashes(S({ psu: 'SFXS', gpuSup: 'std', bot: 'lw140x2' }), G('fe5070'))).toHaveLength(1);
    expect(partClashes(S({ psu: 'SFXS', gpuSup: 'low', bot: 'none', drive: 'hddAdd' }), G('fe5080'))).toHaveLength(1);
    expect(partClashes(S({ psu: 'SFXS', gpuSup: 'std', bot: 'none', drive: 'ssdSide' }), G('fe5070'))).toEqual([]);
  });
});

describe('thickness: fans only where they are under the card', () => {
  it('a card below the floor is red and says so', () => {
    const c = card({ T: 90 });
    const r = gpuChecks(S({ psu: 'SFXS', bot: 'none' }), c);
    expect(line(r, 'thBad')?.p).toMatchObject({ g: 3, on: { k: 'onFloor' } });
    expect(cardClashes(S({ psu: 'SFXS', bot: 'none' }), c)).toHaveLength(1);
  });
  it('a narrow card next to the fans is measured to the floor', () => {
    const c = card({ H: 40, T: 70 });
    const r = gpuChecks(S({ psu: 'SFXS' }), c);
    expect(line(r, 'thOk')?.p).toMatchObject({ g: 17, to: { k: 'toFloor' } });
    expect(cardClashes(S({ psu: 'SFXS' }), c)).toEqual([]);
  });
});
