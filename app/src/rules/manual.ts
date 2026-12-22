// Jonsbo Z20 manual (jonsbo.com, "Z20 Installation Manual.pdf", 32 pp.) as rules. Pure, unit-tested.
// p. 11 compatibility table · p. 13 cooling support · pp. 14–15 AIO · pp. 16–19 drives ·
// pp. 20–24 graphics card (8.B for cards over 345 mm) · pp. 25–26 support bracket · p. 28 cable Velcro.
import type { State, Pos, BotFan, Drive } from '../config/state';
import type { Key } from '../i18n/ru';
import { BOT, SUP_MIN, FLOOR, COOLER_MAX, GLASS_ROOM, DUAL, RAM, cardBox, depth, partHits, coolTop, dualBoxes, ramGap, raiseLeft, type CardDims, type Hit } from './geom';
import { topFanBox, aioLayout, ROWS_SHIFT } from './topMount';
import { inletCover, INLET_TOL } from './psuMount';

export { COOLER_MAX };
/** Platform name in the cooler lines (the same in both languages). */
export const CPU_NAME = { amd: 'AMD', intel: 'Intel' } as const;

/** A line of a check: level, text key, placeholders (a {k} value is a key to translate). */
export type Lvl = 'ok' | 'warn' | 'bad' | 'info';
export type Param = number | string | { k: Key };
export interface Line { lvl: Lvl; k: Key; p?: Record<string, Param> }

/** Rows of the p. 11 table by the top cooling configuration. */
export type Row = 'f120' | 'f140' | 'aio';
/** Footnote of a table cell: [1] custom-length cables, [3] ±20 mm depending on the PSU's cable exits. */
export type Fn = '' | '1' | '3';
export type Lim = [number, Fn];

export const LENS = [130, 140, 150, 160, 170, 180] as const;

const cells = (s: string): Lim[] =>
  s.split(' ').map((v) => {
    const [n, f = ''] = v.split('/');
    return [+n, f as Fn];
  });

/**
 * p. 11. ATX position, SFX vertical positions, card length limits (slot 1 / slot 2) for ATX
 * ≤13, 14, 15, 16, 17, 18 cm. SFX on the side: 363 in every row. Limits exclude the bent part of the
 * card bracket (~12.5 mm), footnote [2].
 */
export const TABLE: Record<Row, { atx: Pos; sfxV: Pos[]; slot1: Lim[]; slot2: Lim[] }> = {
  f120: { atx: 'P1', sfxV: ['P1', 'P2', 'P3'], slot1: cells('363 363 363/1 280/3 280/3 273'), slot2: cells('363 363 363 363 363/1 280/3') },
  f140: { atx: 'P2', sfxV: ['P2', 'P3'], slot1: cells('363 363/1 280/3 280/3 273 273'), slot2: cells('363 363 363 363/1 280/3 280/3') },
  aio: { atx: 'P2', sfxV: ['P2', 'P3'], slot1: cells('363 363/1 280/3 280/3 273 273'), slot2: cells('363 363 363 363/1 280/3 280/3') },
};
/** Row thickness limits (p. 11): 12 cm fans ≤ 38, 14 cm fans ≤ 30, radiator ≤ 30. All fans in the list are 25–30 mm. */

/** Table row for the configuration. Air cooler without top fans is not in the table: the 12 cm row is the closest. */
export function topRow(s: Pick<State, 'cooler' | 'top'>): Row {
  if (s.cooler === 'aio') return 'aio';
  return s.top === 'lw140' ? 'f140' : 'f120';
}
export const rowGuess = (s: Pick<State, 'cooler' | 'top'>) => s.cooler !== 'aio' && s.top === 'none';
export const ROW_KEY: Record<Row, Key> = { f120: 'rowF120', f140: 'rowF140', aio: 'rowAio' };

export function tableLim(row: Row, atxLen: number, slot: 1 | 2): Lim {
  const i = LENS.indexOf(atxLen as (typeof LENS)[number]);
  if (i < 0) throw new Error('ATX length out of the table: ' + atxLen);
  return TABLE[row][slot === 2 ? 'slot2' : 'slot1'][i];
}

/** Is the PSU mount a combination the table lists? */
export function inTable(s: Pick<State, 'psu' | 'pos' | 'cooler' | 'top'>): boolean {
  const r = TABLE[topRow(s)];
  if (s.psu === 'SFXS') return true;
  if (s.psu === 'ATX') return s.pos === r.atx;
  if (s.psu === 'SFXV') return r.sfxV.includes(s.pos);
  return false;
}
/** Positions the table allows for the vertical mount, as text (P1, P2, P1/P2/P3…). */
export function okPos(s: Pick<State, 'psu' | 'cooler' | 'top'>): string {
  const r = TABLE[topRow(s)];
  return s.psu === 'ATX' ? r.atx : r.sfxV.join('/');
}

/** pp. 17–19: what the bottom takes together with a drive there. */
export function botAllowed(drive: Drive, bot: BotFan): boolean {
  const b = BOT[bot];
  if (b.n === 0) return true;
  if (drive === 'ssdBot' || drive === 'hddAdd') return b.size === 140 ? b.n <= 1 : b.n <= 2;
  if (drive === 'hddStd') return b.n <= 1;
  return true;
}
const BOT_MAX: Partial<Record<Drive, Key>> = { ssdBot: 'max140or2x120', hddAdd: 'max140or2x120', hddStd: 'max140or120' };

/** Cards longer than this need the special mode 8.B (p. 23). */
export const LONG_CARD = 345;

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Manual compatibility of the whole configuration (not the card clearances, see gpuChecks). */
export function compat(s: State, card: CardDims): Line[] {
  const L: Line[] = [];
  const own = s.psu === 'A' || s.psu === 'B';
  // Top (p. 13): the 240 AIO takes 120 fans only.
  if (s.cooler === 'aio' && s.top === 'lw140') L.push({ lvl: 'bad', k: 'cTop140Aio' });
  if (rowGuess(s)) L.push({ lvl: 'warn', k: 'cRowGuess' });
  // Parts running into each other in the model (the red zones other than the card's).
  const hit: Partial<Record<Hit, number>> = {};
  for (const h of partHits(s, card)) hit[h.k] = Math.max(hit[h.k] ?? 0, r1(depth(h.o)));
  if (s.cooler !== 'aio') {
    // Overall top (a raised front fan included): over the manual's limit, or within it but drawn into the glass (the
    // model's room is 1.3 short of the manual's: a warning, not a fault).
    const max = COOLER_MAX[s.cpu], h = coolTop(s), p = { h, max, cpu: CPU_NAME[s.cpu] };
    if (h > max) L.push({ lvl: 'bad', k: 'cCoolBad', p });
    else if (hit.coolModel) L.push({ lvl: 'warn', k: 'cCoolModel', p: { ...p, room: GLASS_ROOM, g: hit.coolModel } });
    else L.push({ lvl: 'ok', k: 'cCoolOk', p });
  }
  if (s.cooler === 'air2') {
    const d = dualBoxes(s);
    L.push({ lvl: 'info', k: 'cCool2Src' });
    if (d.top > d.h) L.push({ lvl: 'info', k: 'cCoolUp', p: { h: d.top, h0: d.h } });
    if (d.clr < s.coolClr) L.push({ lvl: 'info', k: 'cCoolClrTop', p: { c: s.coolClr, h: d.h, max: d.clr } });
    const g = ramGap(s), p = { ram: s.ramH, c: d.clr };
    // Gap rounded down, overlap (the raise it needs) rounded up; a raise past the clips or into the glass does not help.
    if (g !== null) {
      const need = Math.ceil(-g * 10 - 1e-6) / 10;
      if (g >= 0) L.push({ lvl: 'ok', k: 'cCoolRamOk', p: { ...p, g: Math.floor(g * 10 + 1e-6) / 10 } });
      else if (-g <= raiseLeft(s) + 1e-9) L.push({ lvl: 'bad', k: 'cCoolRam', p: { ...p, g: need } });
      else L.push({ lvl: 'bad', k: 'cCoolRamNo', p: { ...p, g: need, max: DUAL.raiseMax } });
    }
  }
  // Tall RAM under the AIO's top fans: how far it goes in (along its height) and the tallest module that fits, in the
  // model and with the slot field as drawn (its place is an assumption).
  if (hit.ramTop) {
    const room = topFanBox(s.top as 'zb240' | 'lw120', aioLayout(s)).z0 - RAM.z0, dn = (v: number) => Math.floor(v * 10 + 1e-6) / 10;
    L.push({ lvl: 'warn', k: 'cRamTop', p: { ram: s.ramH, g: Math.ceil((s.ramH - room) * 10 - 1e-6) / 10, max: dn(room), off: ROWS_SHIFT, maxD: dn(room + ROWS_SHIFT) } });
  }
  if (s.rear === 'none') L.push({ lvl: 'info', k: 'cRearNone' });
  // Own PSU and the stock PSU cables against the bottom fans.
  if (hit.ownFan) L.push({ lvl: 'bad', k: 'cOwnFan', p: { g: hit.ownFan } });
  if (hit.cabFan) L.push({ lvl: 'bad', k: 'cCabFan', p: { g: hit.cabFan } });
  if (hit.blkFan) L.push({ lvl: 'bad', k: 'cBlkFan', p: { g: hit.blkFan } });
  if (hit.cabFloor) L.push({ lvl: 'bad', k: 'cCabFloor', p: { g: hit.cabFloor } });
  // The AC inlet under bracket A's metal beyond the model's error (the ATX turned with its fan to the board).
  const ic = inletCover(s);
  if (ic > INLET_TOL) L.push({ lvl: 'warn', k: 'cInlet', p: { g: r1(ic) } });
  // Drives (pp. 16–19). A drive on the bottom fans, on the own PSU or on the support bracket is covered
  // by the manual's rules (cDriveBot, cDriveOwn, cHddSup); a unit test checks every red zone has a ✗ line.
  if (s.drive !== 'none') {
    if (!botAllowed(s.drive, s.bot)) L.push({ lvl: 'bad', k: 'cDriveBot', p: { max: { k: BOT_MAX[s.drive] as Key } } });
    if (s.drive === 'ssdSide' && s.psu === 'SFXS') L.push({ lvl: 'bad', k: 'cSsdSfx' });
    if (s.drive === 'ssdSide') L.push({ lvl: 'info', k: 'cSsdVelcro' });
    if (s.drive !== 'ssdSide' && own) L.push({ lvl: 'bad', k: 'cDriveOwn' });
    if (hit.drvFront) L.push({ lvl: 'bad', k: 'cSsdFront' });
    if (hit.drvPsu) L.push({ lvl: 'bad', k: 'cDrivePsu', p: { g: hit.drvPsu } });
  }
  // Support bracket (pp. 19, 25–26).
  if (s.gpuSup !== 'none') {
    if (s.drive === 'hddAdd') L.push({ lvl: 'bad', k: 'cHddSup' });
    else if (hit.supDrv) L.push({ lvl: 'bad', k: 'cSupDrv', p: { g: hit.supDrv } });
    if (hit.supFan) L.push({ lvl: 'bad', k: 'cSupFan' });
    if (hit.supPsu) L.push({ lvl: 'bad', k: 'cSupPsu', p: { g: hit.supPsu } });
    // The pad goes no lower than 23.5 mm (standard) / 8.5 mm (low) above the base on the floor.
    const g = r1(cardBox(card, s.slot).y0 - FLOOR.y1);
    if (g < SUP_MIN[s.gpuSup]) L.push({ lvl: 'bad', k: s.gpuSup === 'std' ? 'cSupStd' : 'cSupLow', p: { g } });
  }
  // Card length special mode (p. 23).
  if (card.L > LONG_CARD) L.push({ lvl: 'info', k: 'cLong', p: { L: card.L } });
  // Tips for the stock mounts.
  if (s.psu === 'SFXS') L.push({ lvl: 'info', k: 'cSfxsCpu' });
  if (s.psu === 'ATX' && card.L > 280) L.push({ lvl: 'info', k: 'cAtxCables' });
  if (s.cooler === 'aio' && (s.psu === 'ATX' || s.psu === 'SFXV') && s.pos === 'P2') L.push({ lvl: 'info', k: 'cP2Screws' });
  // Owner's finding: with 2×140 at the bottom the USB 3.0 header cannot be reached without a 90° adapter.
  if (s.bot === 'lw140x2') L.push({ lvl: 'warn', k: 'cUsb' });
  return L;
}
