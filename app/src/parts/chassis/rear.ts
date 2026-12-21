// Rear wall (x = 0 face) and the removable PCI parts. Sources:
//  E1: the maker's straight rear render of the pink Z20 (owner's image), lower half; z from the mesh-side edge
//      (px 144.8), y from the case bottom (py 774, ±1.5). Scale: the case width (815 px / 186) and the slot pitch
//      (88.7 px / 20.32) give 4.37–4.38 px/mm, the 105 / 82.5 fan holes 4.35. Values marked "E1" were read at 4.35;
//      at 4.38 they come out up to 1.1 mm lower near the glass side (×0.993), inside their ±1…1.2. "E1 4.38": read
//      at 4.38. Used below y 178.
//  8.B.1 / 1.4.1: the manual's rear views, wall plane rectified, ±1 mm. Used above y 178 and, with 1.2, for the C14.
//  8.A.1–8.A.3: plate, slot screws and the opening behind the plate (layout, ±3 mm).
//  E2: the maker's promo (removable PCI-E fixing strip, 345 / 363 mm cards).
// Figs 6.B.2 / 7.A.2 squeeze the wall ~5 % in z, so they are not used for positions.
import * as THREE from 'three';
import { renderer, canvas2d, V, modG, clr, tint, tintTex } from '../../core/world';
import { SLOT } from '../../rules/geom';
import { REAR_WALL, GLASS_Z } from '../../rules/wall';
import { FRAME_Z0, GAP, GUSSET, SCREW, SCREW_UP } from '../../rules/glassFrame';

const PX = 4; // texture px per mm
const W = 186, H = 295, R = 8; // wall z span, height; R8 corners belong to the wrap-around strip
const COL = '#2b2c2f', STEEL = 0x2b2c2f;

/** Cards longer than this need the fixing strip out to go in (maker's promo E2). */
export const PCI_STRIP_LEN = 345;
/** Longest card the case takes (maker's promo E2). */
export const GPU_MAX_LEN = 363;

/** Expansion slot centres (y): slot 1 as before (in line with rules/geom.ts CARD_TOP), ATX pitch 20.32 (per spec,
 *  geom SLOT). E1 puts the openings 0.7…1.3 lower (within its y origin). */
export const PCI_Y = [0, 1, 2, 3].map((i) => 79.7 - SLOT * i);
/** Slot openings z 15.5…120.6 (E1: covers seen to z 121.3), 12.7 tall (E1 4.38: edge midpoints 55.5 px apart, ±0.3). */
const PCI_Z = [15.5, 120.6], PCI_H = 12.7;
/** Pressed ribs, only between the openings (E1: none above slot 1 or below slot 4): round ends, z 12.3…108.2,
 *  6 wide (E1 4.38: outline px 198.5…618.5, 25 px tall, ±0.5). */
const RIB_Z0 = 12.3, RIB_Z1 = 108.2, RIB_W = 6;
/** Screw ledge: one flange bent out of the wall at z 119.6…120.6 (E1 ±1; figs 8.A.3 / 1.4.1 ±3), which joins the
 *  free ends of the bars between the slots (fig 8.A.3 with the plate off draws one strip past all four slots; owner,
 *  21.12.2026: they are joined, or they would bend). y 6.5…98 (E1: its edge runs 22.5 under the lowest screw and 8.1
 *  over the top one, ±1.5; fig 8.A.3: 8.6…98.5, ±3); how its ends meet the wall beyond the opening (y 12…96) is not
 *  known. 10 deep, threaded holes at x −5 (assumption), half a pitch above each slot (E1: 9.6 ±0.5). The screws go
 *  in along −z (fig 8.A.3). */
const LEDGE = { z0: 119.6, z1: 120.6, x0: -10, hx: -5, dy: SLOT / 2, y0: 6.5, y1: 98 };
/** Opening behind the plate: z 120.6 right out to the wall's glass-side edge (nothing is left there once the plate
 *  and the strip are off: fig 8.A.3, the strip itself makes that corner), y 24.5…96, down to y 12 by the ledge
 *  (z < 131). Fig 8.A.3, ±3. */
const OPEN = { z0: 120.6, z1: W, y0: 24.5, y1: 96, zl: 131, yl: 12 };
/** Sheet parts inside the wall (covers, card brackets, fixing strip): x 0.2…0.8. CEM covers are 0.86 thick; 0.6 here
 *  so they keep 0.2 mm off the wall plane and off the card, which starts at x 1 (rules/geom.ts). */
const SH = { x0: 0.2, x1: 0.8 }, T = SH.x1 - SH.x0;
/** Cover / bracket half width (18.42, PCI CEM); blade end inside the bent tab; tab z 120.8…121.4 (0.2 off the ledge). */
const HW = 9.21, E_BLADE = LEDGE.z1 + 0.5, TAB_Z = LEDGE.z1 + 0.2;
/** Retention plate (E1 ±1): face z 124…178.9 (left edge E1 4.38: px 688, ±0.5), y 5.7…105.3; 0.8 mm steel 0.4…1.2
 *  proud (fig 1.4.1 stereo, ±1); left flange 9 deep over the slot screws (fig 8.A.2); lip to 1.1 short of the wall's glass-side edge (z 181.9), y 27.2…95.5
 *  (E1: 25.3…95.5 and to z 184; kept 1 mm off the glass and 0.2 over the rear gusset's top, which the owner's photo
 *  puts at y 27, rules/glassFrame.ts); its flange bent in round the wall's edge, in the plane of the case's rear post
 *  and gusset, between them and out to their edge line (x 12.1): the maker's render from the glass side shows it as
 *  one band the post's width, fig 10.1 draws that edge straight on, fig 8.A.2 gives 11.6 deep (axonometry solved
 *  from the plate's own edges, ±1). */
const RP = { z0: 124, z1: 178.9, zl: GLASS_Z - 1.1, y0: 5.7, y1: 105.3, ly0: GUSSET.top + GAP, ly1: 95.5, x0: -1.2, x1: -0.4, fl: 9, fin: GUSSET.x };
/** Plate squares 6.9 mm, 5 × 7 (E1, ±0.5). */
const RP_COLS = [0, 1, 2, 3, 4].map((i) => 133.7 + 9.55 * i), RP_ROWS = [0, 1, 2, 3, 4, 5, 6].map((j) => 31.5 + 9.57 * j), RP_SQ = 6.9;
/** Plate windows W1…W4 (z0, z1, y0, y1), E1 ±1: W2 / W4 over the strip's ear screws. */
const RP_WIN: [number, number, number, number][] = [[129.1, 143.1, 96.8, 103.7], [161, 175, 96.8, 103.7], [135.3, 148.8, 15.9, 22.5], [160.3, 174.3, 15.9, 22.5]];
/** Wall tongues, one at the glass-side end of each window: 4.5 × 4.2 with a round end (E1 ±0.7), 2.3 proud
 *  (assumption). [z0, z1, y centre]. */
const TONGUES = RP_WIN.map(([, z1, y0, y1]) => [z1 - 4.7, z1 - 0.2, (y0 + y1) / 2]);
/** Punched hole in the wall seen in W3 (E1 ±0.6; W1 shows plain wall). */
const LUG_WIN = [135.5, 141, 16.3, 22.6];
/** Thumbscrews (z, y), E1 ±1; knurled head Ø8 (E1), 5 mm tall (fig 8.A.2, ±1). */
const RP_THUMB: [number, number][] = [[156, 100.7], [172.3, 11.5]];
/** Removable fixing strip (E2): an L of sheet inside the wall. Face from z 166.5 with 7 windows behind the plate's
 *  last column (E2; fig 8.A.3); ears ~4 mm round their screws (E1 ±1, in W2 / W4; ear size assumption). Return flange
 *  (zf) right behind the case's rear post and rear gusset (rules/glassFrame.ts POST, GUSSET: 0.2 behind their sheet;
 *  the owner's photo shows the strip over the gusset level with it, fig 10.1 draws the post's end over it), y
 *  15.5…104.5 like the ears. The flange is waisted (fig 8.A.3, plate off; axonometry solved from the slot and gusset
 *  edges, ±0.7): the post's width (x 12.1) where it goes under the post and the gusset, down to y 94 and up to y 32,
 *  then 45° in to 6.3 between y 88.2 and 37.8; the plate's own flange lies over the waist. Four screws (fig 8.B.1):
 *  two from the rear into the ears, two from the glass side through the post and the gusset into the flange
 *  (rules/glassFrame.ts SCREW_UP, SCREW; chassis/glassFrame.ts draws them into the strip's group). The strip stays
 *  when the plate comes off (fig 8.A.3) and comes out on its own for long cards (E2; the maker's exploded view shows
 *  it as a part of its own). The drawn ZB-240's light strip (to z 182.1) reaches 0.6 into the lower ear's corner;
 *  its frame (z 181.2) clears it. */
const STRIP = {
  z0: 166.5, zf: FRAME_Z0 - GAP - T, y0: 22, y1: 98, ez: 158.5, ey1: 104.5, ey0: 15.5, fin: GUSSET.x,
  waist: 6.3, wy1: 94, wy0: 32,
  screws: [[164.5, 100.9], [163.3, 19.3]] as [number, number][],
};
/** I/O cutout z 10…56, y 92…251 (owner's photo, Z20_PROJECT.md §5; E1 10.7…55.7, figs 8.B.1 / 1.4.1 9.2…55.9). */
const IO = { z0: 10, z1: 56, y0: 92, y1: 251 };

/** Rear fan centres (case z, y); hole spacing 105 / 82.5 per spec; fanSet.ts places the fans here. z: the 120 on the
 *  grille centre (E1: slots at z 69.9 / 175.0, ±1), the 92 with its holes on the 120's left slots (92 slot 152.3).
 *  y is set along the slots (holes inside 108.7…141.4 / 212.7…242.1, figs 8.B.1 / 1.4.1): the 120 at 175.9, 1 mm
 *  under the grille centre, so its frame keeps ≥ 0.3 mm under the top fans in the front-AIO layout. */
export const FAN120 = { z: 122.4, y: 175.9 }, FAN92 = { z: 122.4 - 52.5 + 41.25, y: 160.5 };
/** Fan screw slots [z centre, y0, y1], 4.4 wide (E1: 4.4…4.8). Bottom y ends from E1, top from figs 8.B.1 / 1.4.1. */
const SLOT_W = 4.4;
const FAN_SLOTS: [number, number, number][] = [
  [FAN120.z - 52.5, 212.7, 242.1], [FAN120.z + 52.5, 212.7, 242.1], // 120 top
  [FAN120.z - 52.5, 108.7, 141.4], [FAN120.z + 52.5, 108.7, 141.4], // 120 bottom; the left one takes the 92 too
  [FAN92.z - 41.25, 193, 209], [FAN92.z + 41.25, 193, 209], [FAN92.z + 41.25, 108.7, 132.4], // 92
];
/** Fan grille: 7 mm squares on a 9.55 mm pitch (E1: 9.56 across, 9.54 up), columns k 0…10 centred on the 120, rows
 *  j 0…14 with the lowest at y 110 (E1); the corners left out round the fan slots (E1 below the fan centre, figs
 *  8.B.1 / 1.4.1 above it). Two more rows (y 254.8, 264.3) above the step line (figs 8.B.1 / 1.4.1). */
const GZ = (k: number) => FAN120.z + 9.55 * (k - 5), GY = (j: number) => 110 + 9.55 * (14 - j), SQ = 7;
/** Bounds of the grille's holes [z0, z1, y0, y1] (the dust filter behind it, parts/shell.ts). */
export const REAR_GRILLE = [GZ(0) - SQ / 2, GZ(10) + SQ / 2, GY(14) - SQ / 2, 264.3 + SQ / 2];
const GRID_COLS = (j: number): number[] => {
  const r = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (j <= 3) return r(1, 9);
  if (j <= 5) return [...r(1, 7), 9, 10];
  if (j <= 10) return r(0, 10);
  return j === 11 ? r(1, 9) : [...r(1, 7), 9]; // the 92's bottom slot replaces column 8 from y 132.4 down
};

/** C14 inlet, figs 8.B.1 / 1.2 rectified (±3 mm in z, ±1.5 in y): centre z 28.5, y 271.5. Flange 48 × 25 with
 *  pointed ears and two screws 40 mm apart (8.B.1: 38.5…41), body 30.5 × 21, keyed socket 24 × 15.5 chamfered at the
 *  bottom, earth pin on top (fig 1.2). Depths: flange 3 mm, body 2.7 mm (assumption). */
const C14 = { z: 28.5, y: 271.5, fl: 3, body: 2.7 };
/** Inlet body inside the wall (the box in board.ts): 0.2 off its inner face, 13.8 deep, z 16…41. Depth: fig 3.B.2 (manual p. 12, the box at
 *  the rear wall's top, with the fitted camera: its glass-side face 45…55 px along x at 3.71 px/mm) sticks out 12…15
 *  mm from the wall, ±2 (owner pointed at it, 21.12.2026; it was 34.8, an assumption). y, z: the drawn box is ≈20 tall
 *  and ≈22 wide, kept at 19.5 × 25 (assumption). Clear of the top bracket's rear flange (y ≥ 288.6 for z < 47), the
 *  top cable plate (x ≥ 41.3) and the top 140s (z ≥ 41.2). */
export const C14_IN = { x0: REAR_WALL + 0.2, x1: REAR_WALL + 14, y0: 261.75, y1: 281.25, z0: 16, z1: 41 };
/** Where the inside lead leaves the inlet: the AC route in cables.ts should start here (case mm x, y, z). */
export const C14_PLUG: [number, number, number] = [C14_IN.x1, C14.y, C14.z];

function mkTex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function steelMat(t: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.15 });
}

/** Canvas helpers in mm: x = z, y = case height (up). */
function painter(g: CanvasRenderingContext2D, h: number, ox = 0, oy = 0) {
  const X = (z: number) => (z - ox) * PX, Y = (y: number) => (h - (y - oy)) * PX;
  const rr = (z0: number, y0: number, z1: number, y1: number, r: number) => {
    const q = Math.min(r, (z1 - z0) / 2, (y1 - y0) / 2) * PX;
    g.moveTo(X(z0) + q, Y(y1));
    g.arcTo(X(z1), Y(y1), X(z1), Y(y0), q); g.arcTo(X(z1), Y(y0), X(z0), Y(y0), q);
    g.arcTo(X(z0), Y(y0), X(z0), Y(y1), q); g.arcTo(X(z0), Y(y1), X(z1), Y(y1), q);
    g.closePath();
  };
  const fill = (col: string, draw: () => void) => { g.fillStyle = col; g.beginPath(); draw(); g.fill(); };
  const cut = (draw: () => void) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); draw(); g.fill(); g.restore(); };
  const line = (col: string, wmm: number, pts: [number, number][]) => {
    g.strokeStyle = col; g.lineWidth = wmm * PX; g.beginPath();
    pts.forEach(([z, y], i) => (i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y))));
    g.stroke();
  };
  const dot = (col: string, z: number, y: number, r: number) => fill(col, () => g.arc(X(z), Y(y), r * PX, 0, Math.PI * 2));
  return { X, Y, rr, fill, cut, line, dot };
}

/** Rear I/O shield of the board (generic layout in the photo's cutout). It sits in the board group, so the cutout
 *  shows open with the board hidden, as in figs 1.2 and 1.4.1. */
function ioShield(): THREE.Mesh {
  const w = IO.z1 - IO.z0, h = IO.y1 - IO.y0;
  const [c, g] = canvas2d(Math.round(w * PX), Math.round(h * PX));
  const { rr, fill, dot } = painter(g, h, IO.z0, IO.y0), M = '#7d8086', D = '#09090a';
  fill('#3a3c40', () => rr(IO.z0, IO.y0, IO.z1, IO.y1, 1.5));
  fill('#1b1c1f', () => rr(IO.z0 + 1.5, IO.y0 + 1.5, IO.z1 - 1.5, IO.y1 - 1.5, 1));
  const port = (z0: number, y0: number, z1: number, y1: number) => { fill(M, () => rr(z0, y0, z1, y1, 0.6)); fill(D, () => rr(z0 + 0.8, y0 + 0.8, z1 - 0.8, y1 - 0.8, 0.4)); };
  port(22.3, 237, 29, 244.5); port(33.2, 237, 39.8, 244.5); // buttons
  dot(M, 23.5, 222.5, 3.5); dot(D, 23.5, 222.5, 2); dot(M, 42, 221.5, 4); dot(D, 42, 221.5, 2.2); // antennas
  for (const y0 of [199.5, 176.2]) for (const z of [20, 28.5, 37, 45.5]) port(z - 3.25, y0, z + 3.25, y0 + 14.2); // USB-A
  for (const y0 of [153.7, 131.2]) { port(17.5, y0, 22.5, y0 + 14.1); port(26, y0, 31, y0 + 14.1); port(37, y0, 47, y0 + 14.1); } // USB + LAN
  port(20, 112.8, 29, 122.8); // video
  for (const [z, y] of [[33, 118], [42.5, 118], [22, 105.3], [33, 105.3], [42.5, 105.3]]) { dot(M, z, y, 3.3); dot(D, z, y, 2.2); } // audio
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 100, h / 100), new THREE.MeshStandardMaterial({ map: mkTex(c), roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide }));
  m.rotation.y = -Math.PI / 2;
  m.position.copy(V(REAR_WALL + 0.3, (IO.y0 + IO.y1) / 2, (IO.z0 + IO.z1) / 2)); // just behind the wall
  return m;
}

/** 2D outlines in mm (scaled to three units): polygon, rounded rectangle, circle, hexagon (vertex along b). */
type Pt = [number, number];
function poly(pts: Pt[], p: THREE.Path = new THREE.Shape()): THREE.Path {
  pts.forEach(([a, b], i) => (i ? p.lineTo(a / 100, b / 100) : p.moveTo(a / 100, b / 100)));
  return p;
}
function rrect(a0: number, b0: number, a1: number, b1: number, r: number): THREE.Path {
  const p = new THREE.Path(), s = 1 / 100; // corner arcs only: absarc lines to each start (no zero-length edges)
  p.absarc((a1 - r) * s, (b0 + r) * s, r * s, -Math.PI / 2, 0, false);
  p.absarc((a1 - r) * s, (b1 - r) * s, r * s, 0, Math.PI / 2, false);
  p.absarc((a0 + r) * s, (b1 - r) * s, r * s, Math.PI / 2, Math.PI, false);
  p.absarc((a0 + r) * s, (b0 + r) * s, r * s, Math.PI, Math.PI * 1.5, false);
  return p;
}
function circ(a: number, b: number, r: number): THREE.Path {
  const p = new THREE.Path();
  p.absarc(a / 100, b / 100, r / 100, 0, Math.PI * 2, true);
  return p;
}
const hex = (a: number, b: number, rc: number): THREE.Path =>
  poly([0, 1, 2, 3, 4, 5].map((k) => [a + rc * Math.cos(Math.PI / 2 + (k * Math.PI) / 3), b + rc * Math.sin(Math.PI / 2 + (k * Math.PI) / 3)] as Pt), new THREE.Path());

/** Solid from a 2D outline drawn in the wall plane (a = case z, b = case y), from x = xIn outward to xIn − t. */
function wallSolid(s: THREE.Shape, xIn: number, t: number, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t / 100, bevelEnabled: false, curveSegments: 6 }), mat);
  m.rotation.y = -Math.PI / 2; // shape a → +z, extrusion → −x
  m.position.copy(V(xIn, 0, 0));
  return m;
}
/** Solid from a 2D outline across the wall (a = case x, b = case y), from z = z0 to z0 + t. */
function zSolid(s: THREE.Shape, z0: number, t: number, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t / 100, bevelEnabled: false, curveSegments: 8 }), mat);
  m.position.copy(V(0, 0, z0));
  return m;
}

/** C14 inlet outside the wall: flange with ears and screws, raised body, socket face. */
function buildC14(parent: THREE.Object3D): void {
  const { z, y } = C14, dark = new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.6, metalness: 0.1 });
  // Flange from x −0.2 outward.
  const fl = poly([[z - 15.5, y - 12.5], [z + 15.5, y - 12.5], [z + 24, y - 3], [z + 24, y + 3], [z + 15.5, y + 12.5], [z - 15.5, y + 12.5], [z - 24, y + 3], [z - 24, y - 3]]) as THREE.Shape;
  parent.add(wallSolid(fl, -0.2, C14.fl, dark));
  const bx0 = -0.2 - C14.fl;
  // Body (its back inside the flange) with the socket on its outer face: keyed opening chamfered at the bottom, earth
  // pin on top, line / neutral below.
  const fw = 30.5, fh = 21;
  const [c, g] = canvas2d(Math.round(fw * PX), Math.round(fh * PX));
  const p = painter(g, fh, z - fw / 2, y - fh / 2);
  g.fillStyle = '#2a2b2e';
  g.fillRect(0, 0, c.width, c.height);
  p.fill('#0b0b0c', () => {
    g.moveTo(p.X(z - 12), p.Y(y + 7.75)); g.lineTo(p.X(z + 12), p.Y(y + 7.75)); g.lineTo(p.X(z + 12), p.Y(y - 4.25));
    g.lineTo(p.X(z + 8.5), p.Y(y - 7.75)); g.lineTo(p.X(z - 8.5), p.Y(y - 7.75)); g.lineTo(p.X(z - 12), p.Y(y - 4.25)); g.closePath();
  });
  g.fillStyle = '#8a8d92';
  for (const [a, b] of [[z, y + 3.5], [z - 7, y - 3], [z + 7, y - 3]]) g.fillRect(p.X(a - 1), p.Y(b + 2.5), 2 * PX, 5 * PX);
  const bm = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.6 }), face = new THREE.MeshStandardMaterial({ map: mkTex(c), roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry((C14.body + 0.2) / 100, fh / 100, fw / 100), [bm, face, bm, bm, bm, bm]); // −x face: the socket
  body.position.copy(V(bx0 - C14.body / 2 + 0.1, y, z));
  parent.add(body);
  // Ear screws, 40 mm apart.
  const metal = new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.4, metalness: 0.4 });
  for (const s of [-20, 20]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), metal);
    m.rotation.z = Math.PI / 2;
    m.position.copy(V(bx0 - 0.8, y, z + s)); // head 0.2 off the flange
    parent.add(m);
  }
}

/** Pan-head screw along an axis: head Ø d, height h, shank Ø3 of length sl behind it, cross recess on the head. */
function screw(parent: THREE.Object3D, at: THREE.Vector3, axis: 'x' | 'z', dir: 1 | -1, d: number, h: number, sl: number, metal: THREE.Material): void {
  const g = new THREE.Group(), rec = new THREE.MeshBasicMaterial({ color: 0x0b0b0c });
  const head = new THREE.Mesh(new THREE.CylinderGeometry(d / 200, d / 200, h / 100, 20), metal);
  head.position.y = h / 200;
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, sl / 100, 10), metal);
  shank.position.y = -sl / 200;
  g.add(head, shank);
  for (const [w, l] of [[0.7, d * 0.55], [d * 0.55, 0.7]]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w / 100, 0.0004, l / 100), rec);
    r.position.y = h / 100 + 0.0003;
    g.add(r);
  }
  // Group y (screw axis, toward the head) → +dir along the axis.
  if (axis === 'z') g.rotation.x = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  else g.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  g.position.copy(at);
  parent.add(g);
}

/** Blade outline (a = z, b = y) of a cover or a card bracket over the slots cs (top one first gets the step and the
 *  tongue at the board end: shape per CEM, not drawn in the manual, assumption); blade z 13…121.1. */
function blade(cs: number[]): THREE.Shape {
  const c = cs[0], lo = cs[cs.length - 1] - HW, e = E_BLADE;
  const pts: Pt[] = [[7, c - 6.5], [7.8, c - 0.5], [10.5, c - 0.5], [10.5, c + 3], [13, c + 3], [13, c + HW], [e, c + HW], [e, lo], [13, lo], [13, c - HW], [10.5, c - HW], [10.5, c - 6.5]];
  return poly(pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1])) as THREE.Shape;
}
/** Slot cover: the blade with the vent field of E1 (hexagons 3.1 across flats, E1 3.2 ±0.2; 5.0 pitch, 18 + 2 × 17
 *  in three staggered rows 4.33 apart, E1 ±4.37; z 23.3…111.5), the outer vertices 0.2 inside the 12.7 opening. */
function coverShape(c: number): THREE.Shape {
  const s = blade([c]);
  for (let i = 0; i < 18; i++) s.holes.push(hex(24.9 + 5 * i, c, 1.8));
  for (const dy of [-4.33, 4.33]) for (let i = 0; i < 17; i++) s.holes.push(hex(27.4 + 5 * i, c + dy, 1.8));
  return s;
}
/** Pressed frame round the vent field, painted on the covers (E1 4.38: z 23.0…110.8, 11.7 tall, ±0.3; corners R3 and
 *  line 0.6, ±1 / ±0.3). The covers' shape UVs are case mm / 100: one canvas (z 0…130, y c ± 10) placed per cover. */
const FRAME = { z0: 23, z1: 110.8, h: 11.7, r: 3, w: 0.6 }, FR_W = 130, FR_H = 10;
let frameTex: THREE.CanvasTexture | null = null;
function coverMat(c: number): THREE.MeshStandardMaterial {
  if (!frameTex) {
    const [cv, g] = canvas2d(FR_W * PX, 2 * FR_H * PX);
    const p = painter(g, 2 * FR_H, 0, -FR_H);
    g.fillStyle = COL;
    g.fillRect(0, 0, cv.width, cv.height);
    g.strokeStyle = '#3c3e43';
    g.lineWidth = FRAME.w * PX;
    g.beginPath();
    p.rr(FRAME.z0, -FRAME.h / 2, FRAME.z1, FRAME.h / 2, FRAME.r);
    g.stroke();
    frameTex = mkTex(cv);
  }
  const t = tintTex('accent', frameTex.image as HTMLCanvasElement, frameTex.clone());
  t.needsUpdate = true;
  t.repeat.set(100 / FR_W, 100 / (2 * FR_H));
  t.offset.set(0, -(c - FR_H) / (2 * FR_H));
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.15 });
}
/** Tab (a = x, b = y) bent out through the opening onto the ledge, 10.5 deep (assumption): y c − 5…c + 15 outside
 *  the wall (screw ~5 under its top edge, fig 8.A.3; 0.3 under the next tab), the blade's width inside; U-slot Ø3.4
 *  from the free edge to the screw. */
function tabShape(c: number): THREE.Shape {
  const ys = c + LEDGE.dy, x0 = -10.5, r = 1.7;
  const s = poly([[x0, c - 5], [SH.x1, c - 5], [SH.x1, c + HW], [0, c + HW], [0, c + 15], [x0, c + 15], [x0, ys + r]]) as THREE.Shape;
  s.absarc(LEDGE.hx / 100, ys / 100, r / 100, Math.PI / 2, -Math.PI / 2, true);
  s.lineTo(x0 / 100, (ys - r) / 100);
  s.closePath();
  return s;
}
/** Tab with its slot screw (6-32 pan head Ø6.4 × 1.4, assumption) into the ledge, head toward the glass side. */
function tabAndScrew(g: THREE.Object3D, c: number, mat: THREE.Material, metal: THREE.Material): void {
  g.add(zSolid(tabShape(c), TAB_Z, T, mat));
  screw(g, V(LEDGE.hx, c + LEDGE.dy, TAB_Z + T + 0.2), 'z', 1, 6.4, 1.4, 2.2, metal); // head z 121.6…123
}

/** The card's own bracket on the slots it takes: the blade over them, display ports (3 DP + HDMI) in its top slot,
 *  vent slots in the others (layout assumption), dark as the FE's (assumption). Built here with the slot geometry,
 *  shown with the card (gpu module). */
const cardBr = new THREE.Group();
function cardBracket(cs: number[]): void {
  clr(cardBr);
  if (!cs.length) return;
  const mat = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.55, metalness: 0.25 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.4, metalness: 0.4 });
  const s = blade(cs), c0 = cs[0];
  for (let k = 0; k < 4; k++) {
    const z = 20 + 20 * k, y0 = c0 - 2.75, y1 = c0 + 2.75; // 16 × 5.5 DP (one corner cut), HDMI 15 × 5.5 (two)
    s.holes.push(poly(k < 3 ? [[z, y0], [z + 14.5, y0], [z + 16, y0 + 1.5], [z + 16, y1], [z, y1]] : [[z + 1.5, y0], [z + 13.5, y0], [z + 15, y0 + 1.5], [z + 15, y1], [z, y1], [z, y0 + 1.5]], new THREE.Path()));
  }
  for (const c of cs.slice(1)) for (const dy of [-3, 3]) for (let k = 0; k < 5; k++) s.holes.push(rrect(20 + 18 * k, c + dy - 1.5, 34 + 18 * k, c + dy + 1.5, 1.5));
  cardBr.add(wallSolid(s, SH.x1, T, mat));
  for (const c of cs) tabAndScrew(cardBr, c, mat, metal);
}

/** Covers of the free slots; the card's bracket on the rest: from the slot under the card's top edge, as many slots as
 *  the panel counts (rules/gpuCheck.ts: ceil(T / 20.32 − 0.05)), at least one (a thin card still takes its slot). */
const covers: THREE.Object3D[] = [];
export function setSlotCovers(cardY0: number, cardY1: number): void {
  const own = PCI_Y.findIndex((c) => c < cardY1), n = Math.max(1, Math.ceil((cardY1 - cardY0) / SLOT - 0.05));
  const taken = PCI_Y.map((_, i) => own >= 0 && i >= own && i < own + n);
  covers.forEach((m, i) => (m.visible = !taken[i]));
  cardBracket(PCI_Y.filter((_, i) => taken[i]));
}

/** Wall texture: outline, rivets, I/O cutout, grille, fan slots, slot openings and ribs, the PCI opening. */
function wallTexture(): THREE.CanvasTexture {
  const [c, g] = canvas2d(W * PX, H * PX);
  const p = painter(g, H);
  const { rr, cut, line, dot, fill } = p;
  g.fillStyle = COL;
  g.fillRect(0, 0, c.width, c.height);
  const dark = '#18191b', lite = '#45474c';

  // Panel outline (figs 8.B.1 / 1.4.1, ±1 mm): top edge y 286.3, R10 corner, glass-side edge 1.1 short of the wall's edge above the
  // step (z 181.9) and 2.1 below it (180.9); step line y 257.5 from z 47, jog at z 65.25, lower part y 249.5 (drawn 247.7 ±1.5, set
  // between the square rows).
  const pe = GLASS_Z - 1.1;
  line(dark, 0.7, [[0.7, 286.3], [pe - 10, 286.3]]);
  g.beginPath(); g.arc(p.X(pe - 10), p.Y(276.3), 10 * PX, -Math.PI / 2, 0); g.stroke();
  line(dark, 0.7, [[pe, 276.3], [pe, 249.5]]);
  line(dark, 0.7, [[pe - 1, 249.5], [pe - 1, 2]]);
  line(dark, 0.7, [[47, 257.5], [65.25, 257.5], [65.25, 249.5], [pe, 249.5]]);
  // Rivets (figs 8.B.1 / 1.4.1, ±1.5 mm).
  for (const [z, y] of [[3.2, 200.5], [3.2, 139], [55, 263], [74.5, 253], [167, 253], [176.6, 252.5]]) { dot(lite, z, y, 1.8); dot(dark, z, y, 0.8); }
  // A larger one below the I/O cutout on the same edge (the maker's pink rear photo, scale from the rivet above it and
  // the slot pitch: z 5 ±1, y 86 ±2; ring Ø5.9, centre Ø2: what it holds is not drawn anywhere).
  dot(lite, 5, 86, 2.95);
  dot(dark, 5, 86, 1);

  // I/O cutout (the shield is the board's, see ioShield).
  cut(() => rr(IO.z0, IO.y0, IO.z1, IO.y1, 1.5));

  // Fan grille, two rows above the step, fan slots.
  cut(() => {
    const sq = (z: number, y: number) => rr(z - SQ / 2, y - SQ / 2, z + SQ / 2, y + SQ / 2, 1);
    for (let j = 0; j < 15; j++) for (const k of GRID_COLS(j)) sq(GZ(k), GY(j));
    for (let k = 0; k <= 10; k++) sq(GZ(k), 264.3);
    for (let k = 1; k <= 9; k++) sq(GZ(k), 254.8);
    for (const [z, y0, y1] of FAN_SLOTS) rr(z - SLOT_W / 2, y0, z + SLOT_W / 2, y1, SLOT_W / 2);
  });

  // Expansion slots: pressed ribs between the openings (lighter, E1), the openings (cover or bracket behind).
  for (const y of PCI_Y.slice(1).map((c) => c + LEDGE.dy)) {
    fill('#3b3d42', () => rr(RIB_Z0, y - RIB_W / 2, RIB_Z1, y + RIB_W / 2, RIB_W / 2));
    line(dark, 0.35, [[RIB_Z1 - RIB_W / 2, y - RIB_W / 2], [RIB_Z0 + RIB_W / 2, y - RIB_W / 2]]);
  }
  cut(() => { for (const y of PCI_Y) rr(PCI_Z[0], y - PCI_H / 2, PCI_Z[1], y + PCI_H / 2, 1.5); });
  // Opening behind the plate, the hole in W3, Ø4 clearance holes for the strip's ear screws (M3); thumbscrew threads.
  cut(() => {
    rr(OPEN.z0, OPEN.y0, OPEN.z1 + 1, OPEN.y1, 0.5); // past the edge: no rounded corners left on it
    rr(OPEN.z0, OPEN.yl, OPEN.zl, OPEN.y1, 0.5); // square corners: the tabs pass right at them
    rr(LUG_WIN[0], LUG_WIN[2], LUG_WIN[1], LUG_WIN[3], 0.8);
    for (const [z, y] of STRIP.screws) { g.moveTo(p.X(z) + 2 * PX, p.Y(y)); g.arc(p.X(z), p.Y(y), 2 * PX, 0, Math.PI * 2); }
  });
  for (const [z, y] of RP_THUMB) { dot(lite, z, y, 2.6); dot('#0b0b0c', z, y, 1.6); }

  const t = tintTex('body', c, mkTex(c));
  t.repeat.y = (H - 2 * R) / H;
  t.offset.y = R / H;
  return t;
}

/** Retention plate: face with squares and windows, left flange over the slot screws, right lip and flange. */
function buildPlate(pci: THREE.Object3D, steel: THREE.Material, metal: THREE.Material): void {
  const t = RP.x1 - RP.x0;
  const face = poly([[RP.z0, RP.y0], [RP.z1, RP.y0], [RP.z1, RP.ly0], [RP.zl, RP.ly0], [RP.zl, RP.ly1], [RP.z1, RP.ly1], [RP.z1, RP.y1], [RP.z0, RP.y1]]) as THREE.Shape;
  for (const z of RP_COLS) for (const y of RP_ROWS) face.holes.push(rrect(z - RP_SQ / 2, y - RP_SQ / 2, z + RP_SQ / 2, y + RP_SQ / 2, 1));
  for (const [z0, z1, y0, y1] of RP_WIN) face.holes.push(rrect(z0, y0, z1, y1, 1));
  pci.add(wallSolid(face, RP.x1, t, steel));
  // Left flange (a = x, b = y) at z 123.5…124.3, out to x −9, with openings round the slot screw heads (fig 8.A.2).
  const fl = poly([[-RP.fl, RP.y0], [RP.x0, RP.y0], [RP.x0, RP.y1], [-RP.fl, RP.y1]]) as THREE.Shape;
  for (const c of PCI_Y) fl.holes.push(circ(LEDGE.hx, c + LEDGE.dy, 3.6));
  pci.add(zSolid(fl, RP.z0, t, steel));
  // Right flange round the wall's glass-side edge, into the case: the plate's 0.8 steel, z 181.9…182.7, 0.3 mm off
  // the glass's inner plane.
  pci.add(zSolid(poly([[RP.x0, RP.ly0], [RP.fin, RP.ly0], [RP.fin, RP.ly1], [RP.x0, RP.ly1]]) as THREE.Shape, RP.zl, t, steel));
  // Thumbscrews: knurled heads on the face.
  for (const [z, y] of RP_THUMB) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 24), metal);
    m.rotation.z = Math.PI / 2;
    m.position.copy(V(RP.x0 - 0.2 - 2.5, y, z));
    pci.add(m);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, n = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.006, 0.006), metal);
      n.position.copy(V(RP.x0 - 0.2 - 2.5, y + 4.05 * Math.sin(a), z + 4.05 * Math.cos(a)));
      pci.add(n);
    }
  }
}

/** Fixing strip: face with its 7 windows and the two ears, return flange; ear screws from outside. */
function buildStrip(pci: THREE.Object3D, steel: THREE.Material, metal: THREE.Material): void {
  const { z0, zf, y0, y1, ez, ey0, ey1 } = STRIP;
  const s = poly([[ez - 0.5, ey0], [z0 + 0.5, ey0], [z0 + 0.5, y0], [zf, y0], [zf, y1], [z0 + 0.5, y1], [z0 + 0.5, ey1], [ez, ey1], [ez, OPEN.y1], [z0, OPEN.y1], [z0, OPEN.y0], [ez - 0.5, OPEN.y0]]) as THREE.Shape;
  for (const y of RP_ROWS) s.holes.push(rrect(RP_COLS[4] - 3.3, y - 3.3, RP_COLS[4] + 3.3, y + 3.3, 0.8));
  for (const [z, y] of STRIP.screws) s.holes.push(circ(z, y, 1.8));
  pci.add(wallSolid(s, SH.x1, T, steel));
  const { fin, waist, wy0, wy1 } = STRIP, d = fin - waist;
  const f = poly([[SH.x0, ey0], [fin, ey0], [fin, wy0], [waist, wy0 + d], [waist, wy1 - d], [fin, wy1], [fin, ey1], [SH.x0, ey1]]) as THREE.Shape;
  for (const h of [SCREW_UP, SCREW]) f.holes.push(circ(h.x, h.y, 1.7)); // M3 (Ø3.4: assumption)
  pci.add(zSolid(f, zf, T, steel));
  // Ear screws from the rear: M3 pan head Ø5 × 0.8 (size assumption; low, inside the plate's windows W2 / W4), into the
  // ear (x 0.2…0.8), end at x 0.6.
  for (const [z, y] of STRIP.screws) screw(pci, V(-0.2, y, z), 'x', -1, 5, 0.8, 0.8, metal);
}

export function buildRear(parent: THREE.Object3D): void {
  // Sheet x 0…REAR_WALL (1 mm, rules/wall.ts) between the shell's edges (z 1…GLASS_Z, shell.ts): the outer and inner
  // faces carry the same texture (cut to that span), so the openings go through; the two edges closed with solid steel.
  const Z0 = 1, Z1 = GLASS_Z, tex = wallTexture();
  tex.repeat.x = (Z1 - Z0) / W;
  tex.offset.x = Z0 / W;
  const wallMat = steelMat(tex), wallGeo = new THREE.PlaneGeometry((Z1 - Z0) / 100, (H - 2 * R) / 100);
  for (const x of [0, REAR_WALL]) {
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.rotation.y = -Math.PI / 2; // texture x → case z (mesh side on the left seen from behind)
    wall.position.copy(V(x, H / 2, (Z0 + Z1) / 2));
    parent.add(wall);
  }
  const edgeMat = tint('body', new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide })); // as the frame's sheets beside it
  // The glass-side edge stops at the PCI opening, which runs out through it (wallTexture: OPEN to past the edge).
  const edges: [number, number, number][] = [[Z0, R, H - R], [Z1, R, OPEN.y0], [Z1, OPEN.y1, H - R]];
  for (const [z, y0, y1] of edges) {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(REAR_WALL / 100, (y1 - y0) / 100), edgeMat);
    e.position.copy(V(REAR_WALL / 2, (y0 + y1) / 2, z));
    parent.add(e);
  }
  modG('mb').add(ioShield());

  // Fixed steel outside the wall: the screw ledge with its Ø3.6 holes, the tongues in the plate's windows, C14.
  const steel = tint('body', new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.7, metalness: 0.15 }));
  const acc = tint('accent', new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.7, metalness: 0.15 })); // plate, strip, covers' tabs
  const metal = new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.4, metalness: 0.4 });
  const ledge = poly([[LEDGE.x0, LEDGE.y0], [0, LEDGE.y0], [0, LEDGE.y1], [LEDGE.x0, LEDGE.y1]]) as THREE.Shape;
  for (const c of PCI_Y) ledge.holes.push(circ(LEDGE.hx, c + LEDGE.dy, 1.8));
  parent.add(zSolid(ledge, LEDGE.z0, LEDGE.z1 - LEDGE.z0, steel));
  for (const [z0, z1, y] of TONGUES) {
    const s = poly([[z0, y + 2.1], [z0, y - 2.1]]) as THREE.Shape; // absarc lines to its own start (no zero-length edge)
    s.absarc((z1 - 2.1) / 100, y / 100, 0.021, -Math.PI / 2, Math.PI / 2, false);
    parent.add(wallSolid(s, -0.2, 2.3, steel));
  }
  buildC14(parent);
  modG('gpu').add(cardBr);

  // Removable, each with its own checkbox: slot covers with their screws, the retention plate, the fixing strip
  // (it stays when the plate is off, fig 8.A.3).
  const pci = modG('pciCov');
  covers.length = 0;
  for (const c of PCI_Y) {
    const cg = new THREE.Group();
    cg.add(wallSolid(coverShape(c), SH.x1, T, coverMat(c)));
    tabAndScrew(cg, c, acc, metal);
    pci.add(cg);
    covers.push(cg);
  }
  buildPlate(modG('pciPlate'), acc, metal);
  buildStrip(modG('pciStrip'), acc, metal);
}
