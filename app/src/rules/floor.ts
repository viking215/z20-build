// Floor of the Z20 as drawn in the manual's bottom view (p. 18, 7.A.2; the same view on p. 17, 6.B.2).
// It is an orthographic CAD view: the scale fitted to the outline (370 × 182.5 mm of steel) also gives the
// 3.5″ HDD hole pattern (95.25 × 44.45) and the 2.5″ SSD pattern (61.7 × 76.6) within 0.5 mm. Holes were
// traced from a 16× render of the page. Case mm: x from the rear (0) to the front (370), z from the mesh
// side (0) to the glass's inner face (183). Seen from below the glass side is at the top of the drawing.
// Rechecked on 6.B.2u, 7.A.2u and 7.B.2u (24× renders, fitted cameras): the slots and keyholes agree with the
// data below within 0.5 mm after a per-axis scale and offset (the cameras are 0.5–1.5 % off in scale).
// Pure data plus the slot test used by the bottom fans (rules/geom.ts BOT) and the floor texture (parts/shell.ts).

/** Square holes: centres on a 9.55 mm grid, 6.9 mm squares with rounded corners. */
export const FLOOR_SQ = 6.9;
export const floorCol = (i: number): number => 15.13 + 9.55 * i;
export const floorRow = (j: number): number => 171.84 - 9.549 * j;
/** Which grid places have a square ('#'): rows j = 0…13 from the glass side, columns i = 0…33 from the rear. */
export const FLOOR_GRID = [
  '........###.......................',
  '..###############################.',
  '..###############..#...##..#######',
  '###########################..#####',
  '###########################..####.',
  '#########################.########',
  '##################################',
  '##################################',
  '##################################',
  '#########################.########',
  '##################################',
  '......#####........####.........##',
  '#################......##....####.',
  '........#####...........###.....##',
];
/**
 * Long slots, SLOT_W wide: [x centre, z centre, length]. They are the bottom fan screw rows: z 172.2 with
 * 47.2 is 125 mm apart (140 fans), with 67.2 it is 105 mm (120 fans).
 * The first glass-side slot runs under the rear foot in every bottom view (its rear end is hidden); it is taken
 * as long as the first slot at z 47.2 (both end at x 83.5): x 13.55…83.45 (assumption). The manual needs that
 * end: the cooling page (p. 13) draws 2×120 with the rear screws at x ≈ 16 (fitted camera, ±1.5 mm), 7.B
 * takes 2×120 with the HDD plate screwed at x 253, and the owner's fans go back to ~10 mm from the rear wall.
 */
export const FLOOR_SLOTS: [number, number, number][] = [
  [48.5, 172.2, 69.9], [152.5, 172.2, 69.9], [215.1, 172.2, 34.9], [255.0, 172.2, 35.1], [306.7, 172.2, 58.4],
  [40.4, 67.2, 53.7], [152.5, 67.2, 69.9], [254.7, 67.2, 34.5], [297.3, 67.2, 30.5],
  [48.5, 47.2, 69.9], [162.5, 47.2, 50.0], [215.1, 47.2, 34.9], [295.0, 47.2, 35.1],
];
/** Slot width, mm (bottom views: 4.2–4.4 inside the drawn line, ~0.9 line; measured ±0.3). */
export const SLOT_W = 5;
/** Slot rows (z) a fan's two hole rows go through: 120 fans 105 apart, 140 fans 125 (the 124.5 pattern is 0.25 off each row). */
export const FAN_ROWS = { 120: [67.2, 172.2], 140: [47.2, 172.2] } as const;
/**
 * The slot that takes a screw of radius r at (x, z): the screw must lie wholly inside the slot outline (the
 * slot's centre line ± (SLOT_W / 2 − r), its round ends included). Index into FLOOR_SLOTS, or −1.
 */
export function slotAt(x: number, z: number, r: number): number {
  return FLOOR_SLOTS.findIndex(([sx, sz, len]) => {
    const a = len / 2 - SLOT_W / 2, dx = Math.max(0, Math.abs(x - sx) - a);
    return Math.hypot(dx, z - sz) <= SLOT_W / 2 - r + 1e-9;
  });
}
/** Keyholes along x (3.5″ HDD, 7.A uses the pairs at x 214.7 and 259.1): 16.7 × 8.8 mm, the wide end to the front. */
export const KEY_X: [number, number][] = [[183.0, 152.9], [214.7, 152.9], [259.1, 152.9], [183.0, 57.2], [214.7, 57.1], [259.1, 57.1]];
/** Keyholes along z (2.5″ SSD on the floor, 6.B): 8.8 × 16.7 mm, the wide end towards the mesh side. */
export const KEY_Z: [number, number][] = [[277.0, 137.5], [339.0, 137.5], [277.0, 61.2], [339.0, 61.2]];
/** Round holes: [x, z, diameter]. */
export const FLOOR_HOLES: [number, number, number][] = [
  [253.0, 125.3, 3.9], [345.0, 125.3, 4.1], [253.0, 85.3, 3.9], [345.0, 80.9, 4.1],
  [274.2, 12.2, 3.6], [303.5, 12.2, 4.3], [59.0, 15.6, 3.0], [149.0, 15.6, 3.0], [239.0, 15.6, 3.0],
];
/** Cable-tie bridges: two slits 18.2 × 1.9 mm each, at z 33.7 and 38.7; x centres. */
export const TIE_X = [59.1, 149.0, 239.0];
/** Screw heads seen from below (6 mm): the four along the mesh edge hold the motherboard tray. */
export const FLOOR_SCREWS: [number, number][] = [[26.2, 5.7], [141.2, 5.7], [246.2, 5.7], [341.2, 5.7], [356.5, 167.2], [356.6, 17.1]];
/** Vent slits on the front-bottom rounded corner (15.5 × 2 mm, ~49° up the arc): z centres. */
export const CORNER_SLITS = [164.6, 135.6, 106.7, 77.7, 48.7, 19.7];
/** Feet: centres and diameter. */
export const FEET: [number, number][] = [[20.0, 21.4], [20.0, 163.0], [341.8, 21.4], [341.8, 163.0]];
export const FOOT_D = 25;
