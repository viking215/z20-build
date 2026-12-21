// Rear wall and glass of the case, case mm (x from the rear wall's outer face, z from the mesh panel's outer face).
// Their own module: rules/geom.ts, rules/topMount.ts and rules/baffle.ts need them and import each other through
// rules/psuMount.ts.
/** Rear wall's inner face: the wall is a 1 mm sheet, x 0…1 (the owner's list of measured sizes from the first model).
 *  Not re-measured. The maker publishes a thickness only for the outer frame ("up to 2 mm, panel + top panel") and the
 *  handle (2 mm); an unsourced table the owner found (21.12.2026) also gives the rear 1 mm. Against it: the owner's
 *  glass-side photo (9.4 px/mm on the four glass studs) reads the wall's edge under the rear top corner 1.5 mm wide
 *  next to the top panel's 1.7 mm, which may be a folded edge. The rear fans, the I/O shield, the C14 body and the
 *  rear filter are placed from this face. */
export const REAR_WALL = 1;
/** Glass: 3 mm (owner, 21.12.2026; it was 2.5, his earlier note). It lies outside on the frame's edges, and the case's
 *  186 mm width includes it, so its inner face (the steel's glass-side edge) is at z 183. */
export const GLASS_T = 3, GLASS_Z = 186 - GLASS_T;

/** Glass studs (owner, 21.12.2026; his glass-side photo with the glass off, 9.55 px/mm): four threaded standoffs on
 *  the glass screw axes, three on the fixed frame and one on the top bracket's lip, stand out of the frame's face by
 *  the glass thickness; the glass hangs on them by its holes and the thumb screws go into their ends. Black body
 *  Ø4.5…5 with a bare end (photo, ±0.5; fig 10.1 draws 5.8), thread hole Ø2.1…2.5 (photo; 10.1 1.9…2.3); each in a
 *  pressed ring Ø10.5 (photo; 10.1 10.8: the frame parts' own numbers). End: the frame's face (0.2 off the glass)
 *  plus the glass thickness, so 0.2 under the screw head. Holes in the glass 1 mm larger (assumption). */
export const GLASS_STUD = { xs: [13.0, 357.1], ys: [12.9, 281.2], d: 5, hole: 2.3, z1: GLASS_Z - 0.2 + GLASS_T, glassHole: 6 } as const;
