// Verdict of the model check (check/clash.ts): which overlaps of the stock-mount PSU, its bracket and their screws
// with the cooling and the fixed steel are within the model's own error. Pure, unit-tested.

/** What check/clash.ts checks the PSU against (i18n keys of the list). */
export type ClashKey = 'cRad' | 'cFit' | 'cFans' | 'cTopFans' | 'cTubes' | 'cRear' | 'cBot' | 'cIo';
/** Deepest overlap per item, mm (only those over 0.3). */
export type Hits = Partial<Record<ClashKey, number>>;

/** Overlaps within the model's own error, mm: the PSU top ±1 (5.S, 8.A.4s) against the top bracket ±1
 *  (topBracket.ts); the block's mesh-side face ±2 against the I/O module's glass-side face ±1 (psuMount.ts IO_Z). */
export const SOFT: Hits = { cFans: 2, cTopFans: 2, cIo: 3 };

export type Verdict = 'ok' | 'soft' | 'softIo' | 'screw' | 'bad';

function grade(h: Hits, inTable: boolean): Verdict {
  const e = Object.entries(h) as [ClashKey, number][];
  if (!e.length) return 'ok';
  if (!e.every(([k, d]) => d <= (SOFT[k] ?? 0))) return 'bad';
  if (inTable) return 'soft';
  return e.every(([k]) => k === 'cIo') ? 'softIo' : 'bad';
}

/**
 * all: the overlaps of everything; bare: the same without the screws through bracket A.
 * 'soft': every overlap within SOFT in a position the manual's table allows (the table is the evidence they are not
 * real). 'softIo': only the I/O module, within SOFT, off the table: z does not change with the position and the table
 * allows a 180 mm ATX at P2, its bottom below the module's top, so that overlap is the model's error anywhere.
 * 'screw': only a screw through A makes it a clash (without the screws soft or none): that screw can be left out, as
 * the manual does at P2 with a radiator (p. 15). 'bad': the rest; 'ok': nothing.
 */
export function clashVerdict(all: Hits, bare: Hits, inTable: boolean): Verdict {
  const v = grade(all, inTable);
  return v === 'bad' && grade(bare, inTable) !== 'bad' ? 'screw' : v;
}
