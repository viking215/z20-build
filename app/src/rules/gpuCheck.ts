// Graphics card clearances: length (manual table or the model's rule), thickness down to the bottom
// fans or the floor, slots, height to the glass, power; and the boxes where the card runs into
// something (drawn red). Pure, unit-tested.
import type { State } from '../config/state';
import type { Key } from '../i18n/ru';
import { type Gpu, OWN_PSU_W } from './gpus';
import { BOT, DRIVE, OWN_PSU, SLOT, CARD_TOP, FLOOR, cardBox, overlap, depth, psuBoxes, psuGeom, partHits, WARN_HITS, GLASS_Z, type Box } from './geom';
import { topRow, inTable, tableLim, ROW_KEY, type Line, type Param } from './manual';

export interface Limit { lim: number; why: Key; p?: Record<string, Param> }

/** Card length limit for the PSU layout and why. */
export function gpuLimit(s: State): Limit {
  const { psu, slot } = s;
  if (psu === 'A' || psu === 'B') return { lim: OWN_PSU[psu].x0 - 1, why: psu === 'A' ? 'wOwn' : 'wOwnB' };
  const row = topRow(s), p = { row: { k: ROW_KEY[row] }, slot };
  if (inTable(s)) {
    if (psu !== 'ATX') return { lim: 363, why: 'wTbl', p };
    const [lim, fn] = tableLim(row, s.atxLen, slot);
    return { lim, why: fn ? (('wTbl' + fn) as Key) : 'wTbl', p };
  }
  // Outside the table: the model's rule (block below the card top → its front face; cable zone → 280).
  const g = psuGeom(s), gap = g.y0 - (CARD_TOP - SLOT * (slot - 1));
  if (gap < 0) return { lim: Math.floor(g.x0 - 1), why: 'wHit' };
  if (gap < 25) return { lim: 280, why: 'wGeo' };
  return { lim: 363, why: 'wCase' };
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export interface GpuResult { lines: Line[]; verdict: 'yes' | 'tight' | 'no'; glassBad: boolean }

export function gpuChecks(s: State, c: Gpu): GpuResult {
  const L: Line[] = [];
  let bad = false, tight = false;
  L.push({ lvl: 'info', k: 'head', p: { name: c.name, L: c.L, H: c.H, T: c.T, src: { k: c.src } } });
  // Length.
  const lim = gpuLimit(s), dl = lim.lim - c.L, why = { k: lim.why } as Param;
  const wp = lim.p ?? {};
  if (dl >= 0) L.push({ lvl: 'ok', k: 'lenOk', p: { L: c.L, lim: lim.lim, why, d: r1(dl), ...wp } });
  else {
    bad = true;
    L.push({ lvl: 'bad', k: 'lenBad', p: { L: c.L, lim: lim.lim, why, d: r1(-dl), ...wp } });
  }
  // Slots of 20.32 mm, 4 in the case; slot 2 leaves 3.
  const sl = Math.ceil(c.T / SLOT - 0.05), free = s.slot === 2 ? 3 : 4;
  if (sl > free) {
    bad = true;
    L.push({ lvl: 'bad', k: s.slot === 2 ? 'slBad2' : 'slBad', p: { sl } });
  }
  // Thickness: down to the top of the bottom fans (ZB 30, Light Wings 27) where they are under the card,
  // otherwise to the floor (inner face at y 2).
  const k = cardBox(c, s.slot), fb = BOT[s.bot].box;
  const over = !!fb && k.x0 < fb.x1 && fb.x0 < k.x1 && k.z0 < fb.z1 && fb.z0 < k.z1;
  const gt = r1(k.y0 - (over ? BOT[s.bot].h : FLOOR.y1)), to = { k: over ? 'toFans' : 'toFloor' } as Param;
  const tp = { T: c.T, sl, slot: s.slot, to };
  if (gt < 0) { bad = true; L.push({ lvl: 'bad', k: 'thBad', p: { ...tp, g: -gt, on: { k: over ? 'onFans' : 'onFloor' } } }); }
  else if (gt < 2) { bad = true; L.push({ lvl: 'bad', k: 'thTouch', p: { ...tp, g: gt } }); }
  else if (gt < 8 && over) { tight = true; L.push({ lvl: 'warn', k: 'thTight', p: { ...tp, g: gt } }); }
  else L.push({ lvl: 'ok', k: 'thOk', p: { ...tp, g: gt } });
  // A drive in the card's way.
  if (s.drive !== 'none') {
    const o = overlap(cardBox(c, s.slot), DRIVE[s.drive]);
    if (o) {
      bad = true;
      L.push({ lvl: 'bad', k: 'drvHit', p: { g: r1(depth(o)) } });
    }
  }
  // Glass's inner face at GLASS_Z, card edge at 17.4 + H.
  const gg = r1(GLASS_Z - 17.4 - c.H), glassBad = gg < c.need;
  if (glassBad) { bad = true; L.push({ lvl: 'bad', k: 'glBad', p: { H: c.H, g: gg, need: c.need } }); }
  else L.push({ lvl: 'ok', k: 'glOk', p: { H: c.H, g: gg, need: c.need } });
  // Power (NVIDIA spec): own layouts have the 750 W SFX.
  if (c.tgp && c.rec) {
    const own = s.psu === 'A' || s.psu === 'B';
    if (own && c.rec > OWN_PSU_W) L.push({ lvl: 'warn', k: 'pwrLow', p: { tgp: c.tgp, rec: c.rec, w: OWN_PSU_W } });
    else L.push({ lvl: 'info', k: own ? 'pwrOk' : 'pwrRec', p: { tgp: c.tgp, rec: c.rec, w: OWN_PSU_W } });
  }
  return { lines: L, verdict: bad ? 'no' : tight ? 'tight' : 'yes', glassBad };
}

/** Where the card box runs into the bottom fans, the PSU (with its cable zone), a drive or the floor. */
export function cardClashes(s: State, c: Gpu): Box[] {
  const k = cardBox(c, s.slot), out: Box[] = [];
  const obst: Box[] = [...psuBoxes(s), FLOOR];
  const fb = BOT[s.bot].box;
  if (fb) obst.push(fb);
  if (s.drive !== 'none') obst.push(DRIVE[s.drive]);
  for (const o of obst) {
    const x = overlap(k, o);
    if (x) out.push(x);
  }
  return out;
}

/** Other parts running into each other (see partHits): the red zones. */
export const partClashes = (s: State, c: Gpu): Box[] => partHits(s, c).filter((h) => !WARN_HITS.includes(h.k)).map((h) => h.o);
/** Overlaps from the model's own unmeasured sizes (WARN_HITS): the orange zones, each with a ! line. */
export const partWarns = (s: State, c: Gpu): Box[] => partHits(s, c).filter((h) => WARN_HITS.includes(h.k)).map((h) => h.o);
