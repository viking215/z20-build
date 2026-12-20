// The motherboard's place in the case and its mounting holes (no imports: rules/geom.ts and rules/psuMount.ts both
// use it).
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Board in the case: rear edge x, top edge y, 243.84 square (microATX, per spec). Position from the straight
 *  glass-side view, fig 10.1, which has a board drawn in (hi-res, ±0.5: screws at x 13.45 / 36.3 / 168.3 / 240.4,
 *  y 241.6 / 84.5 / 38.8, the board's top edge 6.3 above the top row) and from the I/O cutout (parts/chassis/rear.ts
 *  IO, y 92…251 on the owner's photo: the spec's aperture runs from 7.52 below hole C to 8.79 above hole F, i.e.
 *  y 92.04…250.79 here). The spec puts the rear hole row 12.27 from the chassis back panel; 13.16 here. */
export const BOARD = { x0: 3, top: 248.35, size: 243.84 } as const;
const hole = (fromRear: number, fromA: number): [number, number] => [r2(BOARD.x0 + (0.4 + fromRear) * 25.4), r2(BOARD.top - (11.35 - fromA) * 25.4)];
/** Mounting holes, case mm [x, y]. Pattern per the ATX 2.2 specification, fig. 3 (inches; datum = hole A, which a
 *  microATX board does not reach): the rear row is 0.400 from the board's rear edge, F 0.900 further, the middle
 *  row 6.100 and the front row 8.950 from the rear row; along the rear edge B 3.100, C / H / L 4.900 and F / J / M
 *  11.100 from the datum, the last 0.250 short of the board's top edge. microATX adds R and S on the middle row
 *  (S level with B, R 0.800 below; this board uses R: its lower middle hole is 66.04 below H, Z20_PROJECT.md §13). */
export const MB_HOLES = {
  F: hole(0.9, 11.1), J: hole(6.1, 11.1), M: hole(8.95, 11.1),
  C: hole(0, 4.9), H: hole(6.1, 4.9), L: hole(8.95, 4.9),
  B: hole(0, 3.1), S: hole(6.1, 3.1), R: hole(6.1, 2.3),
} as const;
