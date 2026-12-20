// Motherboard tray: a 1 mm steel plate at z 5.1…6.1 over the whole mesh side: the board's part from the rear wall to
// the bend of the bay's slanted web (bay.ts), and a frame on round the cable bay's opening (BAY: strip along the top,
// front strip widening below a 45° edge, strip along the floor; the maker's mesh-side render of the open case, fig
// 1.3.2, fig 10.1), as drawn in the manual's mesh-side views (figs
// 1.3.1, 1.3.2, 1.4.2, 3.A.4, 3.B.1, 5.4, 6.A.2, 11.1, rectified on the tray plane) and the straight glass-side view
// (fig 10.1, orthographic). Drawn features near the board were measured relative to the standoff bosses; the bosses
// follow the ATX hole pattern (rules/board.ts MB_HOLES; the model's earlier pattern had the two axes' offsets mixed
// up, which is why the drawings showed it ~5 mm off). Features near the case edges are placed relative to the case
// outline.
// Also the fixed cable cover over the slot at the top (CH): a channel standing ~20 mm off the tray toward the board.
import * as THREE from 'three';
import { V, tint } from '../../core/world';
import { TRAY_SCREWS, COVER_TOP } from '../../rules/topMount';
import { MB_HOLES } from '../../rules/board';

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Tray plate bounds, case mm. x0 1: rear wall; x1 255.3: the board's part ends on the tangent line of the web's bend
 *  (fig 10.1, ±0.5; fig 1.3.3 draws no tongue under the web; the owner's photo, ≈258, includes the bend); bay.ts
 *  bends the web off this line; in front of it the plate goes on as the frame round the bay's opening, BAY).
 *  y 2.25…292.75: floor to top, 0.25 off the shell's inner faces (y 2 / 293). z 5.1…6.1:
 *  ≈4 mm behind the mesh panel (photo of the rear wall, Z20_PROJECT.md §13), otherwise an assumption. */
export const TRAY = { x0: 1, x1: 255.3, y0: 2.25, y1: 292.75, z0: 5.1, z1: 6.1 } as const;
/** Rear corners: the shell's R8 corners (shell.ts: 2 mm, inner radius 6 about x 8, y 8 / 287 in 10 facets, the
 *  strip ending on the rear plane at y 8 / 287): the plate follows the inner arc 0.25 inside it (R 5.75, ≥0.2 off
 *  the facets), runs on 0.2 past the arc's end and steps out to the rear edge at 45° (0.3 off the strip's end edge
 *  at x 2; step shape: assumption). */
const CORNER_R = { x: 8, y0: 8, y1: 287, r: 5.75, run: 0.2 };
/** Strip over the bay, from the bend line forward to the front frame: fig 10.1 draws the bend line rising past the
 *  web's top and turning forward with R ≈ 4.5 into a lower edge at y 277 (±0.5) up to the boss at x ≈ 352; the
 *  mesh-side fig 1.4.2 shows this edge on the tray plane (unprojected with the fitted camera, ±1 mm) running on to
 *  the front frame, and fig 9.A.3 the same edge passing behind the rails. */
const TOP_STRIP = { y0: 277, r: 4.5 };
/** Frame round the cable bay's opening, one sheet with the tray (the maker's mesh-side render of the open case: the
 *  plate covers the whole side, the bay is a window in it; fig 1.3.2 draws the same frame from the mesh side).
 *  - fx: the opening's front edge, the line fig 10.1 draws at x 361.3 (±0.3) from the top strip down; the render
 *    gives 363 ±1.5. The strip in front of it runs to the shell's front wall (0.25 off it, like the other edges).
 *  - Below, the frame is wider, behind the front I/O module: a 45° edge from (361.3, 97) down to x 342.8
 *    (fig 10.1 hi-res: the edge from its R3 corner under the front rail's ear to where the module's bracket hides
 *    it at y 89.5, ±0.3; its lower end and the edge on down at x 342.8: the render, ±1.5, 0.9 in front of the
 *    bracket's rear wall).
 *  - by: the opening's lower edge (render: 4.9 ±1), i.e. a strip of ≈2.6 mm along the floor.
 *  Corner radii: 3 at the top front (fig 10.1), 2 elsewhere (assumption). */
const BAY = { fx: 361.3, wx: 342.8, wy: 97, by: 4.9, r: 2, rTop: 3 };
/** Front corners: the shell's wrap-around front corners (inner radius 6 about x 362, y 8 / 287); the plate follows
 *  them 0.25 inside. */
const CORNER_F = { x: 362, y0: 8, y1: 287, r: 5.75 };
/** Cable-tie point pressed in the strip (figs 1.3.1, 1.4.2, 3.B.1, 11.1, mesh side: an oval with a loop in the
 *  middle; 1.4.2 unprojected onto the tray plane: centre ≈ (292.6, 285.5), x ≈ 288…297, y ≈ 283…288, ±2 mm; a cable
 *  runs through the loop in 1.3.1). Pressed 1 mm toward the mesh side, the bridge in it 1.2 mm further, with a slot
 *  each side for the tie (depths, slot and bridge sizes: assumption). */
const TIE = { x: 292.6, y: 285.5, w: 9, h: 5, d: 1, bridge: { w: 3, d: 1.2 }, slot: 1.2 };
/** The same point again in the frame's wide lower part, beside the I/O module (the maker's mesh-side render: an oval
 *  with a bridge at x ≈ 356.5, y ≈ 76.3, ±1.5; fig 1.3.2 draws it under the 45° edge). */
const TIES = [TIE, { ...TIE, x: 356.5, y: 76.3 }];

const H = MB_HOLES;
/** Standoff positions: the eight microATX holes the MSI board uses (rules/board.ts MB_HOLES, per the ATX spec). */
export const STANDOFFS: [number, number][] = [H.F, H.J, H.M, H.C, H.H, H.L, H.B, H.R].map(([x, y]) => [x, y]);
/** Two more bosses drawn in every mesh-side view without a standoff of this board (figs 3.A.4, 3.B.1, 6.A.2, 11.1,
 *  1.3.2, 5.4): microATX hole S, and one on the C / H / L row between H and L that is not an ATX hole (36.7 in front
 *  of H on the maker's mesh-side render, ±1 mm). */
const SPARE: [number, number][] = [[r1(H.H[0] + 36.7), H.C[1]], [H.S[0], H.S[1]]];

/** Window, relative to the bosses: rear edge 10.5 in front of the rear column C / B, bottom 8.5 above the C / H / L
 *  row, top 8.5 below the F / J / M row (the maker's straight mesh-side render, 1.443 px/mm by the bosses themselves,
 *  ±0.7 mm; figs 3.B.1, 5.4, 6.A.2 gave 9.5 / 7.5 / 7.5, ±2 mm), front edge 25.5 short of the front column M / L
 *  (same figs, ±2 mm). Corner R8 (fig 5.4). */
const WIN = { x0: r1(H.C[0] + 10.5), x1: r1(H.M[0] - 25.5), y0: r1(H.C[1] + 8.5), y1: r1(H.F[1] - 8.5), r: 8 };
/** The window's edge is bent toward the board: the far edges show twice in figs 5.4, 6.A.2, 3.B.1 (offset ≈ 4 mm
 *  in the rectified view, i.e. ≈ 5 mm deep, ±2 mm). */
const LIP = 5;
/** Pressed bosses round the standoff holes: Ø12.5 at the plate, Ø8.5 top, 2 mm toward the board (fig 5.4 hi-res,
 *  ±1 mm); hole Ø3.5 (assumption). */
const BOSS = { r0: 6.25, r1: 4.25, rh: 1.75, h: 2 };
/** Slot above the board (fig 10.1, orthographic, ±1 mm): opening x 58…233, y 251.7…280.5. Between x 88.1 and 202.9
 *  its lower edge is the root of the cable shelf (y 252.8), the ends drop to 251.7 (bend reliefs; fig 10.1, ±0.5 mm). */
const SLOT = { x0: 58, x1: 233, y0: 251.7, y1: 280.5, r: 4, rx0: 88.1, rx1: 202.9, ry: 252.8 };

/** Fixed cable cover over the slot: a channel standing off the tray toward the board, open at both ends; the CPU
 *  cable runs in it (figs 3.B.2, 11.1). It is recessed only as seen from the mesh side (a pocket in the tray: figs
 *  1.3.2, 11.1); from the glass side it stands out toward the viewer (figs 3.B.2, 5.2). x/y: fig 10.1 measured
 *  against the slot outline (±0.5 mm). Depth: the shelf's end edges in the mesh-side figs 1.3.2, 3.B.1, 5.4, 6.A.2
 *  and the cover's front end in fig 5.2, perspective-corrected: the front plate's tray-side face 24…26 mm, taken 25
 *  (±1.5 mm). */
const CH = {
  /** Shelf: a tray tab bent toward the board along the slot's lower edge (fig 10.1: edge-on, 1 mm; figs 6.A.2, 1.3.2). */
  shelf: { x0: 85.2, x1: 205.8, y0: 252.8, y1: 253.8 },
  /** Front plate: stands on the shelf (fig 10.1: its lower edge at the shelf top, so y0 = shelf.y1), lower corners R2. */
  plate: { x0: 65.8, x1: 225.3, y0: 253.8, y1: 276.9, z0: 25, z1: 26, r: 2 },
  /** Top wall: bent at y 276.1 (inner side) from the plate's top, slopes back to the tray at y 280.3 (fig 10.1:
   *  4.2 mm in the straight view); 60.5…230.5 wide at the tray (the corner lines in fig 10.1). Not modelled: the
   *  steep mesh-side figs (1.3.2, 3.B.1, 6.A.2, 11.1) draw the pocket's upper edge with a raised segment and a small
   *  crimp near the rear opening's front end (in 3.B.1, unprojected onto the tray plane: x ≈ 133…144, up to y ≈ 283;
   *  crimp at x ≈ 149; a bend arc at its rear end in 6.A.2). Fig 10.1 hides y > 280.4 behind the bracket's lip, so
   *  the part (a tab or a notch in the slot edge) is not identified. */
  top: { yBend: 276.1, yRoot: 280.3, x0: 60.5, x1: 230.5 },
  /** Two cable openings through the plate and over the bend into the top wall (fig 10.1: x, lower edge y 261, R3.4;
   *  their upper edges show at y 278.3/279.1, i.e. 9.3 mm up the wall). */
  holes: [[80.2, 138.3], [152.8, 210.9]] as [number, number][],
  hole: { y0: 261, r: 3.4, v1: 9.3 },
  /** Strip on the tray above the slot (hidden behind the bracket's lip in fig 10.1; top edge rules/topMount.ts
   *  COVER_TOP: it holds the top wall's root, and the bracket's tab ear over the rear tab screw stays 0.2 above it in
   *  the same plane) with the two ears beside the slot ends (fig 10.1: x 48.2…57.75 / 233.3…242.8, down to y 270.7
   *  ±0.5). 0.2 mm off the tray face. */
  flange: { y1: COVER_TOP, z0: 6.3, z1: 7.3, ears: [[48.2, 57.75], [233.3, 242.8]] as [number, number][], y0: 270.7 },
  /** Blind rivets in the ears, Ø3.5 holes (fig 10.1); dome heads on the mesh side (figs 1.3.2, 6.A.2, no screw recess
   *  drawn, unlike the screws next to them). */
  rivets: [[52.7, 275.1], [238.3, 275.1]] as [number, number][],
  /** Cable-tie bridges lanced in the shelf, one under each opening (figs 1.3.2, 6.A.2: centres x 103.6 / 186.3,
   *  z 16.2, 27 mm long, ±1.5 mm); 5 mm wide, 2.4 mm high (assumption). */
  ties: [103.6, 186.3], tieZ: 16.2,
};
/** Rivet holes in the tray (CH.rivets). */
const PLATE_EARS = CH.rivets;
/** Holes near the corners, where the mesh panel's thumb screws go in. Rear: fig 10.1 (Ø4.5 with a Ø9 collar on the
 *  glass side, rear-top and rear-bottom). Front: the maker's mesh-side render shows the same holes in the frame's
 *  corners (x 358.7, y 282.4 / 12.4, ±1.5); fig 10.1 hides them behind the glass bosses. Taken on the mesh panel's
 *  screw axes (shell.ts MESH_SCREW_X / _Y, ±1), same hole and collar. */
const CORNER: [number, number, number][] = [[15.5, 282, 2.25], [15.6, 13, 2.25], [354.6, 280.3, 2.25], [354.6, 14.4, 2.25]];
/** Ø4 holes for the two screws from the mesh side into the top bracket's tab (rules/topMount.ts TRAY_SCREWS, figs
 *  1.3.1, 1.4.2, 5.4). The front one lies in TOP_STRIP. */
export const TAB_SCREWS = TRAY_SCREWS;

function rrShape(x0: number, y0: number, x1: number, y1: number, r: number, path: THREE.Path = new THREE.Shape()): THREE.Path {
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0);
  path.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x1, y1 - r);
  path.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  path.lineTo(x0 + r, y1);
  path.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x0, y0 + r);
  path.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}
const rrHole = (x0: number, y0: number, x1: number, y1: number, r: number) => rrShape(x0, y0, x1, y1, r, new THREE.Path());
/** Plate outline: the whole side. Rear corners round the shell's (CORNER_R), front corners round its wrap-around
 *  front corners (CORNER_F). The bay's opening is a hole (bayOpening). */
function trayShape(): THREE.Shape {
  const { x0, y0, y1 } = TRAY, c = CORNER_R, f = CORNER_F, s = new THREE.Shape();
  const st = c.x - c.r - x0, e1 = c.y1 - c.run, e0 = c.y0 + c.run; // the 45° step's run in x and y
  s.moveTo(c.x, y0);
  s.lineTo(f.x, y0);
  s.absarc(f.x, f.y0, f.r, -Math.PI / 2, 0, false);
  s.lineTo(f.x + f.r, f.y1);
  s.absarc(f.x, f.y1, f.r, 0, Math.PI / 2, false);
  s.lineTo(c.x, y1);
  s.absarc(c.x, c.y1, c.r, Math.PI / 2, Math.PI, false);
  s.lineTo(c.x - c.r, e1);
  s.lineTo(x0, e1 - st);
  s.lineTo(x0, e0 + st);
  s.lineTo(c.x - c.r, e0);
  s.lineTo(c.x - c.r, c.y0);
  s.absarc(c.x, c.y0, c.r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** The cable bay's opening (BAY): rear edge on the web's bend line (TRAY.x1), top edge under TOP_STRIP, front edge
 *  with the 45° step out over the I/O module, lower edge by the floor. Corners rounded by cutting each back by its
 *  radius (a quadratic through the corner: within 0.3 mm of the arc at R ≤ 4.5). */
function bayOpening(): THREE.Path {
  const { x1 } = TRAY, { y0: ty, r: tr } = TOP_STRIP, { fx, wx, wy, by, r, rTop } = BAY;
  const pts: [number, number, number][] = [
    [x1, by, r], [wx, by, r], [wx, wy - (fx - wx), r], [fx, wy, rTop], [fx, ty, rTop], [x1, ty, tr],
  ];
  const p = new THREE.Path(), n = pts.length;
  const toward = (a: [number, number, number], b: [number, number, number], d: number): [number, number] => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l];
  };
  pts.forEach((v, i) => {
    const a = toward(v, pts[(i + n - 1) % n], v[2]), b = toward(v, pts[(i + 1) % n], v[2]);
    if (i === 0) p.moveTo(a[0], a[1]);
    else p.lineTo(a[0], a[1]);
    p.quadraticCurveTo(v[0], v[1], b[0], b[1]);
  });
  p.closePath();
  return p;
}
function circ(x: number, y: number, r: number): THREE.Path {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, Math.PI * 2, false);
  return p;
}
/** Keyhole near the floor: Ø10 head and a 5.5 mm neck toward the front (fig 5.4 hi-res, 12 + 5 mm long), placed
 *  relative to the bosses: head 31.5 behind hole R and 5.8 below it (the maker's straight mesh-side render, ±1.5 mm;
 *  figs 3.A.4, 5.4, 6.A.2, 11.1, 1.3.2 gave 34 and 5.7, ±3 mm). */
function keyhole(): THREE.Path {
  const p = new THREE.Path(), cx = r1(H.R[0] - 31.5), cy = r1(H.R[1] - 5.8), nx = cx + 9.25;
  const sx = cx + 7; // shoulder between the head and the neck
  p.moveTo(sx, cy + 5);
  p.lineTo(cx, cy + 5);
  p.absarc(cx, cy, 5, Math.PI / 2, Math.PI * 1.5, false);
  p.lineTo(sx, cy - 5);
  p.lineTo(sx, cy - 2.75);
  p.lineTo(nx, cy - 2.75);
  p.absarc(nx, cy, 2.75, -Math.PI / 2, Math.PI / 2, false);
  p.lineTo(sx, cy + 2.75);
  p.closePath();
  return p;
}
/** Slot outline with the shelf's root raised between the bend reliefs (SLOT). */
function slotPath(): THREE.Path {
  const { x0, x1, y0, y1, r, rx0, rx1, ry } = SLOT, p = new THREE.Path();
  p.moveTo(x0 + r, y0);
  p.lineTo(rx0, y0);
  p.lineTo(rx0, ry);
  p.lineTo(rx1, ry);
  p.lineTo(rx1, y0);
  p.lineTo(x1 - r, y0);
  p.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x1, y1 - r);
  p.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  p.lineTo(x0 + r, y1);
  p.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, y0 + r);
  p.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
}
/** Outline in (x, a) with the openings cut in from the edge a = e as notches ending at a = n (rounded, radius r);
 *  `up`: the notches go up from the lower edge (top wall), else down from the upper edge (front plate). */
function combEdge(s: THREE.Shape, e: number, n: number, r: number, up: boolean): void {
  const hs = up ? CH.holes : [...CH.holes].reverse(), k = up ? 1 : -1;
  for (const h of hs) {
    const [a, b] = up ? h : [h[1], h[0]]; // first and second side along the path
    s.lineTo(a, e);
    s.lineTo(a, n - k * r);
    if (up) {
      s.absarc(a + r, n - r, r, Math.PI, Math.PI / 2, true);
      s.lineTo(b - r, n);
      s.absarc(b - r, n - r, r, Math.PI / 2, 0, true);
    } else {
      s.absarc(a - r, n + r, r, 0, -Math.PI / 2, true);
      s.lineTo(b + r, n);
      s.absarc(b + r, n + r, r, -Math.PI / 2, -Math.PI, true);
    }
    s.lineTo(b, e);
  }
}

/** Builds the tray into `parent` (the 'frame' group). Returns the mm-scaled group. */
export function buildTray(parent: THREE.Object3D): THREE.Group {
  const g = new THREE.Group(); // children in case mm
  g.position.copy(V(0, 0, 0));
  g.scale.setScalar(0.01);
  parent.add(g);
  const steel = tint('accent', new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.7, metalness: 0.15, side: THREE.DoubleSide }));
  const ext = (s: THREE.Shape, depth: number, z: number) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }), steel);
    m.position.z = z;
    g.add(m);
    return m;
  };

  // Plate with its openings.
  const plate = trayShape();
  plate.holes.push(rrHole(WIN.x0, WIN.y0, WIN.x1, WIN.y1, WIN.r), slotPath(), keyhole(), bayOpening());
  for (const [x, y] of [...STANDOFFS, ...SPARE]) plate.holes.push(circ(x, y, BOSS.r0));
  for (const [x, y, r] of CORNER) plate.holes.push(circ(x, y, r));
  for (const [x, y] of TAB_SCREWS) plate.holes.push(circ(x, y, 2));
  for (const [x, y] of PLATE_EARS) plate.holes.push(circ(x, y, 1.75));
  for (const t of TIES) plate.holes.push(rrHole(t.x - t.w / 2, t.y - t.h / 2, t.x + t.w / 2, t.y + t.h / 2, t.h / 2));
  ext(plate, TRAY.z1 - TRAY.z0, TRAY.z0).name = 'trayPlate';

  // Cable-tie points (TIES): the pressed oval's wall, its floor 1 mm toward the mesh with the bridge's opening, and
  // the bridge (profile in (y, z), 1 mm sheet, its ends in the floor).
  for (const t of TIES) {
    const tx0 = t.x - t.w / 2, tx1 = t.x + t.w / 2, ty0 = t.y - t.h / 2, ty1 = t.y + t.h / 2;
    const ring = rrShape(tx0, ty0, tx1, ty1, t.h / 2) as THREE.Shape;
    ring.holes.push(rrHole(tx0 + 1, ty0 + 1, tx1 - 1, ty1 - 1, t.h / 2 - 1));
    ext(ring, TRAY.z1 - TRAY.z0 + t.d, TRAY.z0 - t.d);
    const floor = rrShape(tx0 + 1, ty0 + 1, tx1 - 1, ty1 - 1, t.h / 2 - 1) as THREE.Shape, bw = t.bridge.w / 2 + t.slot;
    floor.holes.push(rrHole(t.x - bw, ty0 + 1.3, t.x + bw, ty1 - 1.3, 0.3));
    ext(floor, 1, TRAY.z0 - t.d);
    // zf: the floor's mesh-side face; zb: the bridge's glass-side face (its sheet zb - 1…zb).
    const zf = TRAY.z0 - t.d, zb = zf - t.bridge.d, ya = ty0 + 1, yb = ty1 - 1;
    const bp = [[ya, zf], [ya + 0.6, zb - 1], [yb - 0.6, zb - 1], [yb, zf], [yb, zf + 1], [yb - 0.8, zb], [ya + 0.8, zb], [ya, zf + 1]];
    const bridge = ext(new THREE.Shape(bp.map(([y, z]) => new THREE.Vector2(z, y))), t.bridge.w, 0);
    bridge.rotation.y = -Math.PI / 2; // shape (z, y) → extrusion along −x
    bridge.position.set(t.x + t.bridge.w / 2, 0, 0);
  }

  // Window lip, 1 mm wall bent toward the board.
  const lip = rrShape(WIN.x0, WIN.y0, WIN.x1, WIN.y1, WIN.r) as THREE.Shape;
  lip.holes.push(rrHole(WIN.x0 + 1, WIN.y0 + 1, WIN.x1 - 1, WIN.y1 - 1, WIN.r - 1));
  ext(lip, LIP, TRAY.z1);

  // Pressed bosses: a shallow cone from the plate to the top ring, the standoff sits on the top.
  const z0 = TRAY.z0, z1 = TRAY.z1, h = BOSS.h;
  const prof = [
    [BOSS.r0, z0], [BOSS.r1, z0 + h], [BOSS.rh, z0 + h], [BOSS.rh, z1 + h], [BOSS.r1, z1 + h], [BOSS.r0, z1], [BOSS.r0, z0],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  const bossG = new THREE.LatheGeometry(prof, 20);
  for (const [x, y] of [...STANDOFFS, ...SPARE]) {
    const b = new THREE.Mesh(bossG, steel);
    b.rotation.x = Math.PI / 2; // lathe axis (y) → case z
    b.position.set(x, y, 0);
    g.add(b);
  }
  // Collars (rivet nuts) on the glass side of the corner holes (fig 10.1: the rear ones).
  const colG = new THREE.LatheGeometry([[2.25, z1], [4.5, z1], [4.5, z1 + 1.2], [2.25, z1 + 1.2], [2.25, z1]].map(([r, z]) => new THREE.Vector2(r, z)), 16);
  for (const [x, y] of CORNER) {
    const c = new THREE.Mesh(colG, steel);
    c.rotation.x = Math.PI / 2;
    c.position.set(x, y, 0);
    g.add(c);
  }

  buildCover(g, steel);
  return g;
}

/** Cable shelf with its tie bridges, and the fixed cover (front plate, top wall, strip with ears, rivets): CH. */
function buildCover(parent: THREE.Group, steel: THREE.Material): void {
  const g = new THREE.Group(); // case mm, like the tray group
  g.name = 'topCableCover';
  parent.add(g);
  const add = (geo: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(geo, steel);
    g.add(m);
    return m;
  };
  const ext = (s: THREE.Shape, depth: number) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  const { shelf: sh, plate: pl, top, hole, flange: fl } = CH;

  // Shelf in (x, z), 1 mm thick in y, from the tray to under the plate's front face; lanced under the bridges.
  const ss = new THREE.Shape();
  ss.moveTo(sh.x0, TRAY.z0);
  ss.lineTo(sh.x1, TRAY.z0);
  ss.lineTo(sh.x1, pl.z1);
  ss.lineTo(sh.x0, pl.z1);
  ss.closePath();
  for (const c of CH.ties) ss.holes.push(rrHole(c - 11.9, CH.tieZ - 2.8, c + 11.9, CH.tieZ + 2.8, 0.5));
  const shelf = add(ext(ss, sh.y1 - sh.y0));
  shelf.rotation.x = Math.PI / 2; // shape y → case z, extrusion → −y
  shelf.position.y = sh.y1;
  // Tie bridges: a 1 mm strip 1.4 mm over the shelf on sloped legs, profile in (x, y); legs 0.2 mm into the shelf.
  const bp = [[-13.5, -0.2], [-10.5, 2.4], [10.5, 2.4], [13.5, -0.2], [12.1, -0.2], [9.9, 1.4], [-9.9, 1.4], [-12.1, -0.2]];
  const bg = ext(new THREE.Shape(bp.map(([x, y]) => new THREE.Vector2(x, y))), 5);
  for (const c of CH.ties) add(bg).position.set(c, sh.y1, CH.tieZ - 2.5);

  // Front plate, the openings cut in from its top edge.
  const ps = new THREE.Shape();
  ps.moveTo(pl.x0 + pl.r, pl.y0);
  ps.lineTo(pl.x1 - pl.r, pl.y0);
  ps.absarc(pl.x1 - pl.r, pl.y0 + pl.r, pl.r, -Math.PI / 2, 0, false);
  ps.lineTo(pl.x1, pl.y1);
  combEdge(ps, pl.y1, hole.y0, hole.r, false);
  ps.lineTo(pl.x0, pl.y1);
  ps.lineTo(pl.x0, pl.y0 + pl.r);
  ps.absarc(pl.x0 + pl.r, pl.y0 + pl.r, pl.r, Math.PI, Math.PI * 1.5, false);
  add(ext(ps, pl.z1 - pl.z0)).position.z = pl.z0;

  // Top wall in (x, v), v along the slope from the inner bend (y 276.1, z 25) to the strip (y 280.3, z 7.3); it starts
  // 0.7 mm inside the plate and ends 0.3 mm inside the strip, so the bends show no gaps.
  const dy = top.yRoot - top.yBend, dz = fl.z1 - pl.z0, L = Math.hypot(dy, dz);
  const ty = dy / L, tz = dz / L, v0 = -0.7, v1 = L + 0.3;
  const xAt = (v: number, a: number, b: number) => a + ((b - a) * v) / L;
  const ws = new THREE.Shape();
  ws.moveTo(xAt(v0, pl.x0, top.x0), v0);
  combEdge(ws, v0, hole.v1, hole.r, true);
  ws.lineTo(xAt(v0, pl.x1, top.x1), v0);
  ws.lineTo(xAt(v1, pl.x1, top.x1), v1);
  ws.lineTo(xAt(v1, pl.x0, top.x0), v1);
  ws.closePath();
  const wg = ext(ws, 1); // thickness along the wall's normal (ty, tz) turned +90°: up and toward the glass
  wg.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, ty, -tz, top.yBend, 0, tz, ty, pl.z0, 0, 0, 0, 1));
  add(wg);

  // Strip with the ears, on the tray's glass face.
  const [[a0, a1], [b0, b1]] = fl.ears, fs = new THREE.Shape();
  fs.moveTo(a0 + 1, fl.y0);
  fs.lineTo(a1 - 1, fl.y0);
  fs.absarc(a1 - 1, fl.y0 + 1, 1, -Math.PI / 2, 0, false);
  fs.lineTo(a1, top.yRoot);
  fs.lineTo(b0, top.yRoot);
  fs.lineTo(b0, fl.y0 + 1);
  fs.absarc(b0 + 1, fl.y0 + 1, 1, Math.PI, Math.PI * 1.5, false);
  fs.lineTo(b1 - 1, fl.y0);
  fs.absarc(b1 - 1, fl.y0 + 1, 1, -Math.PI / 2, 0, false);
  fs.lineTo(b1, fl.y1);
  fs.lineTo(a0, fl.y1);
  fs.lineTo(a0, fl.y0 + 1);
  fs.absarc(a0 + 1, fl.y0 + 1, 1, Math.PI, Math.PI * 1.5, false);
  for (const [x, y] of CH.rivets) fs.holes.push(circ(x, y, 1.75));
  add(ext(fs, fl.z1 - fl.z0)).position.z = fl.z0;

  // Blind rivets, profile (r, z): dome head Ø5.7 on the mesh side, shank Ø2.9, rolled tail Ø4.5 on the ear (sizes:
  // assumption to the drawn Ø3.5 hole; the shank keeps 0.2 mm off the hole's 12-gon); 0.2 mm off the tray's mesh
  // face and the ear.
  const zt = fl.z1 + 0.2;
  const rv = [[1, 3.8], [1.6, 3.72], [2.3, 3.95], [2.75, 4.35], [2.85, 4.9], [1.45, 4.9], [1.45, zt], [2.25, zt], [2.25, zt + 0.6], [2.05, zt + 0.8], [1.25, zt + 0.8], [1, 3.8]];
  const rg = new THREE.LatheGeometry(rv.map(([r, z]) => new THREE.Vector2(r, z)), 16);
  for (const [x, y] of CH.rivets) {
    const m = add(rg);
    m.rotation.x = Math.PI / 2; // lathe axis (y) → case z
    m.position.set(x, y, 0);
  }
}
