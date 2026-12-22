import { describe, it, expect } from 'vitest';
import { TABLE, LENS, tableLim, topRow, rowGuess, inTable, okPos, botAllowed, compat, COOLER_MAX } from '../../src/rules/manual';
import { partHits } from '../../src/rules/geom';
import { OWNER, type State, type Drive, type BotFan } from '../../src/config/state';

const S = (o: Partial<State> = {}): State => ({ ...OWNER, ...o });
const keys = (s: State, card = { L: 242, H: 112, T: 40 }) => compat(s, card).map((l) => l.k);

describe('p. 11 table', () => {
  it('240 AIO, slot 1 is the table used up to v48', () => {
    const old: Record<number, [number, string]> = { 130: [363, ''], 140: [363, '1'], 150: [280, '3'], 160: [280, '3'], 170: [273, ''], 180: [273, ''] };
    for (const l of LENS) expect(tableLim('aio', l, 1)).toEqual(old[l]);
  });
  it('slot 2 is one column more generous', () => {
    expect(TABLE.aio.slot2.map((c) => c[0])).toEqual([363, 363, 363, 363, 280, 280]);
    expect(tableLim('aio', 160, 2)).toEqual([363, '1']);
    expect(tableLim('f140', 170, 2)).toEqual([280, '3']);
  });
  it('2×120 row: ATX at P1, longer cards', () => {
    expect(TABLE.f120.atx).toBe('P1');
    expect(TABLE.f120.slot1.map((c) => c[0])).toEqual([363, 363, 363, 280, 280, 273]);
    expect(tableLim('f120', 150, 1)).toEqual([363, '1']);
    expect(tableLim('f120', 180, 2)).toEqual([280, '3']);
  });
  it('2×140 row equals the AIO row', () => {
    expect(TABLE.f140).toEqual(TABLE.aio);
  });
  it('rejects a length outside the table', () => {
    expect(() => tableLim('aio', 145, 1)).toThrow();
  });
});

describe('rows and positions', () => {
  it('row by cooling', () => {
    expect(topRow({ cooler: 'aio', top: 'zb240' })).toBe('aio');
    expect(topRow({ cooler: 'air', top: 'lw140' })).toBe('f140');
    expect(topRow({ cooler: 'air', top: 'lw120' })).toBe('f120');
    expect(topRow({ cooler: 'air', top: 'none' })).toBe('f120');
    expect(rowGuess({ cooler: 'air', top: 'none' })).toBe(true);
    expect(rowGuess({ cooler: 'aio', top: 'none' })).toBe(false);
  });
  it('positions in the table', () => {
    expect(inTable(S({ psu: 'ATX', pos: 'P2' }))).toBe(true);
    expect(inTable(S({ psu: 'ATX', pos: 'P1' }))).toBe(false);
    expect(inTable(S({ psu: 'ATX', pos: 'P1', cooler: 'air', top: 'lw120' }))).toBe(true);
    expect(inTable(S({ psu: 'SFXV', pos: 'P1', cooler: 'air', top: 'zb240' }))).toBe(true);
    expect(inTable(S({ psu: 'SFXV', pos: 'P1' }))).toBe(false);
    expect(inTable(S({ psu: 'SFXV', pos: 'P3' }))).toBe(true);
    expect(inTable(S({ psu: 'SFXS', pos: 'P4' }))).toBe(true);
    expect(inTable(S({ psu: 'A' }))).toBe(false);
  });
  it('allowed positions as text', () => {
    expect(okPos(S({ psu: 'ATX' }))).toBe('P2');
    expect(okPos(S({ psu: 'SFXV' }))).toBe('P2/P3');
    expect(okPos(S({ psu: 'SFXV', cooler: 'air', top: 'lw120' }))).toBe('P1/P2/P3');
  });
});

describe('drives and the bottom (pp. 17–19)', () => {
  const ALL: BotFan[] = ['zb240', 'lw140x2', 'lw120x2', 'lw140', 'lw120', 'none'];
  const ok: Record<Drive, BotFan[]> = {
    none: ALL,
    ssdSide: ALL,
    ssdBot: ['zb240', 'lw120x2', 'lw140', 'lw120', 'none'],
    hddAdd: ['zb240', 'lw120x2', 'lw140', 'lw120', 'none'],
    hddStd: ['lw140', 'lw120', 'none'],
  };
  for (const d of Object.keys(ok) as Drive[])
    it(d, () => {
      for (const b of ALL) expect(botAllowed(d, b), `${d} + ${b}`).toBe(ok[d].includes(b));
    });
});

describe('compatibility lines', () => {
  it('the owner’s build is clean apart from nothing', () => {
    expect(keys(S())).toEqual([]);
  });
  it('AIO with 140 fans on top', () => {
    expect(keys(S({ top: 'lw140' }))).toContain('cTop140Aio');
    expect(keys(S({ cooler: 'air', top: 'lw140' }))).not.toContain('cTop140Aio');
  });
  it('air cooler height and the row guess', () => {
    expect(keys(S({ cooler: 'air', coolerH: 161.2 }))).toContain('cCoolOk');
    // Within the manual's limit but past the model's room to the glass (161.2): a warning with the reason, no ✗.
    const L = compat(S({ cooler: 'air', coolerH: COOLER_MAX.amd }), { L: 242, H: 112, T: 40 });
    expect(L.find((l) => l.k === 'cCoolModel')).toEqual({ lvl: 'warn', k: 'cCoolModel', p: { h: 163, max: 163, cpu: 'AMD', room: 161.2, g: 1.8 } });
    expect(L.some((l) => l.lvl === 'bad')).toBe(false);
    expect(keys(S({ cooler: 'air', coolerH: COOLER_MAX.amd + 1 }))).toContain('cCoolBad');
    expect(keys(S({ cooler: 'air', coolerH: COOLER_MAX.amd + 1 }))).not.toContain('cCoolModel');
    expect(keys(S({ cooler: 'air', top: 'none' }))).toContain('cRowGuess');
  });
  it('the cooler limit follows the platform: AMD 163, Intel 164 (manual p. 2)', () => {
    const line = (o: Partial<State>) => compat(S({ cooler: 'air', ...o }), { L: 242, H: 112, T: 40 }).find((l) => l.k.startsWith('cCool'));
    expect(line({ coolerH: 164 })).toMatchObject({ lvl: 'bad', k: 'cCoolBad', p: { max: 163, cpu: 'AMD' } });
    expect(line({ coolerH: 164, cpu: 'intel' })).toMatchObject({ lvl: 'warn', k: 'cCoolModel', p: { max: 164, cpu: 'Intel' } });
    expect(line({ coolerH: 165, cpu: 'intel' })).toMatchObject({ lvl: 'bad', k: 'cCoolBad', p: { max: 164, cpu: 'Intel' } });
    expect(line({ coolerH: 155, cpu: 'intel' })).toEqual({ lvl: 'ok', k: 'cCoolOk', p: { h: 155, max: 164, cpu: 'Intel' } });
    // The same for the dual tower, and the red zone agrees.
    expect(line({ cooler: 'air2', coolerH2: 164, cpu: 'intel' })?.k).toBe('cCoolModel');
    expect(partHits(S({ cooler: 'air', coolerH: 164, cpu: 'intel' }), { L: 242, H: 112, T: 40 }).some((h) => h.k === 'coolGlass')).toBe(false);
    expect(partHits(S({ cooler: 'air', coolerH: 164 }), { L: 242, H: 112, T: 40 }).some((h) => h.k === 'coolGlass')).toBe(true);
  });
  it('rear filter', () => {
    expect(keys(S({ rear: 'none' }))).toContain('cRearNone');
  });
  it('drives', () => {
    expect(keys(S({ psu: 'ATX', drive: 'hddStd' }))).toContain('cDriveBot');
    expect(keys(S({ psu: 'ATX', drive: 'hddStd', bot: 'lw140' }))).not.toContain('cDriveBot');
    expect(keys(S({ psu: 'SFXS', drive: 'ssdSide' }))).toEqual(expect.arrayContaining(['cSsdSfx', 'cSsdVelcro', 'cSfxsCpu']));
    expect(keys(S({ drive: 'ssdBot', bot: 'lw140' }))).toContain('cDriveOwn');
    expect(keys(S({ drive: 'ssdSide' }))).not.toContain('cDriveOwn');
    expect(keys(S({ drive: 'ssdSide' }))).toContain('cSsdFront');
    expect(keys(S({ drive: 'ssdSide', front: 'none' }))).not.toContain('cSsdFront');
    expect(compat(S({ psu: 'ATX', pos: 'P4', atxLen: 180, drive: 'hddStd', bot: 'lw140' }), { L: 242, H: 112, T: 40 }).find((l) => l.k === 'cDrivePsu')?.p).toEqual({ g: 17.9 });
  });
  it('PSU against the bottom fans', () => {
    expect(compat(S({ psu: 'B', bot: 'lw140x2' }), { L: 242, H: 112, T: 40 }).find((l) => l.k === 'cOwnFan')?.p).toEqual({ g: 7 });
    expect(keys(S({ bot: 'lw140x2' }))).not.toContain('cOwnFan');
    // Its cable room (2 mm round the sockets, 8.A.4s) just reaches over the rear 140's frame.
    expect(compat(S({ psu: 'ATX', pos: 'P4', atxLen: 160, bot: 'lw140x2' }), { L: 242, H: 112, T: 40 }).find((l) => l.k === 'cCabFan')?.p).toEqual({ g: 0.1 });
    expect(keys(S({ psu: 'ATX', pos: 'P2', bot: 'lw140x2' }))).not.toContain('cCabFan');
    // A 180 mm ATX at P4 (off the table): its bottom 0.1 mm into the 2×140 fans, its cables 1.1 mm short of room.
    const low = compat(S({ psu: 'ATX', pos: 'P4', atxLen: 180, psuFan: 'in', bot: 'lw140x2' }), { L: 242, H: 112, T: 40 });
    expect(low.find((l) => l.k === 'cBlkFan')).toEqual({ lvl: 'bad', k: 'cBlkFan', p: { g: 0.1 } });
    expect(low.find((l) => l.k === 'cCabFloor')).toEqual({ lvl: 'bad', k: 'cCabFloor', p: { g: 1.1 } });
    expect(keys(S({ psu: 'ATX', pos: 'P4', atxLen: 170, bot: 'lw140x2' }))).not.toContain('cCabFloor');
    expect(keys(S({ psu: 'ATX', pos: 'P4', atxLen: 170, bot: 'lw140x2' }))).not.toContain('cBlkFan');
  });
  it('the ATX turned with its fan to the board: the AC inlet under bracket A (a warning)', () => {
    const L = compat(S({ psu: 'ATX', pos: 'P2', psuFan: 'in' }), { L: 242, H: 112, T: 40 }).find((l) => l.k === 'cInlet');
    expect(L?.lvl).toBe('warn');
    expect(L?.p?.g as number).toBeGreaterThan(5.4);
    expect(keys(S({ psu: 'ATX', pos: 'P2' }))).not.toContain('cInlet');
    expect(keys(S({ psu: 'SFXV', pos: 'P2' }))).not.toContain('cInlet');
  });
  it('support bracket', () => {
    expect(keys(S({ psu: 'ATX', drive: 'hddAdd', bot: 'lw140', gpuSup: 'std' }))).toContain('cHddSup');
    expect(keys(S({ gpuSup: 'std', bot: 'lw140x2' }))).toContain('cSupFan');
    expect(keys(S({ gpuSup: 'low', bot: 'none' }))).not.toContain('cSupFan');
    // p. 26: the pad goes down to 23.5 mm (standard) or 8.5 mm (low) above the base.
    const thick = { L: 320, H: 120, T: 50 };
    expect(compat(S({ gpuSup: 'std', bot: 'none', slot: 2 }), thick).find((l) => l.k === 'cSupStd')?.p).toEqual({ g: 16.7 });
    expect(keys(S({ gpuSup: 'low', bot: 'none', slot: 2 }), thick)).not.toContain('cSupLow');
    expect(compat(S({ gpuSup: 'low', bot: 'none', slot: 2 }), { L: 320, H: 120, T: 62.5 }).find((l) => l.k === 'cSupLow')?.p).toEqual({ g: 4.2 });
    expect(keys(S({ gpuSup: 'std', bot: 'none' }))).not.toContain('cSupStd');
    // Chapter 9: a long ATX low down comes onto the support at the glass (M's post x 305.2…307.2 up to y 51.1; its
    // thumbscrew head 4 wide goes all into a 170 mm block at P4).
    const fe = { L: 304, H: 137, T: 40 };
    expect(compat(S({ psu: 'ATX', pos: 'P4', atxLen: 170, gpuSup: 'low', bot: 'none' }), fe).find((l) => l.k === 'cSupPsu')).toEqual({ lvl: 'bad', k: 'cSupPsu', p: { g: 4 } });
    expect(keys(S({ psu: 'ATX', pos: 'P2', atxLen: 180, gpuSup: 'low', bot: 'none' }), fe)).not.toContain('cSupPsu');
  });
  it('tips', () => {
    expect(keys(S(), { L: 350, H: 120, T: 50 })).toContain('cLong');
    expect(keys(S({ psu: 'ATX' }), { L: 304, H: 120, T: 50 })).toEqual(expect.arrayContaining(['cAtxCables', 'cP2Screws']));
    expect(keys(S({ psu: 'ATX', pos: 'P3' }))).not.toContain('cP2Screws');
    expect(keys(S({ bot: 'lw140x2' }))).toContain('cUsb');
  });
  it('levels', () => {
    const L = compat(S({ cooler: 'air', coolerH: 170, bot: 'lw140x2' }), { L: 242, H: 112, T: 40 });
    expect(L.find((l) => l.k === 'cCoolBad')?.lvl).toBe('bad');
    expect(L.find((l) => l.k === 'cUsb')?.lvl).toBe('warn');
    expect(compat(S({ cooler: 'air', top: 'none' }), { L: 242, H: 112, T: 40 }).find((l) => l.k === 'cRowGuess')?.lvl).toBe('warn');
  });
});
