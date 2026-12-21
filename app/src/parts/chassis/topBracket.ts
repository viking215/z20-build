// Top radiator / fan bracket (manual 1.4, 5.1–5.4, 10.1): a 1 mm steel plate under the top panel with two fan
// openings and the slot field, a short tab bent down on the motherboard-tray side, a rear bend following the shell's
// R8 corner into the rear flange, a lip along the glass side and a front tab behind the baffle, with its screws.
// (The fixed cable cover at the top of the tray is in chassis/tray.ts; the fixed tab the front screw goes into, in
// chassis/baffle.ts.) Heights from the straight side views (5.S, 8.A.4s, 10.1); outlines from fig 1.4.3 (bracket
// pulled out, planes rectified with the fitted camera at 4×) ±1 mm unless noted; the slot field, the tabs and the
// screws: rules/topMount.ts. Everything stays inside the shell (inner faces y 293, R6 corner) with ≥ 0.2 mm gaps.
import * as THREE from 'three';
import { glassStud } from './stud';
import { modG, V, tint } from '../../core/world';
import {
  PLATE, LIP_Y, BEND, TAB_Z, LIP_Z, STEEL, SLOT_W, SLOT_X, ROWS, LIP_X1, PLATE_X1, LIP_BOSS, LIP_TAB, FRONT_TAB, FRONT_NECK_Z, TRAY_TAB,
  earOf, REAR_HOLE, HEAD, SHANK_D,
} from '../../rules/topMount';
import { TRAY } from './tray';

const k = 0.01; // mm → three units

/** Rounded rectangle (mm) as a shape or a hole path. */
function rr<S extends THREE.Path>(s: S, x0: number, y0: number, x1: number, y1: number, r: number): S {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2) * k;
  [x0, y0, x1, y1] = [x0 * k, y0 * k, x1 * k, y1 * k];
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}
const hole = (x0: number, y0: number, x1: number, y1: number, r: number) => rr(new THREE.Path(), x0, y0, x1, y1, r);
/** Slot of width w along the first axis, centred on c. */
const slot = (a0: number, a1: number, c: number, w = SLOT_W) => hole(a0, c - w / 2, a1, c + w / 2, w / 2);
function circ(cx: number, cy: number, d: number): THREE.Path {
  const p = new THREE.Path();
  p.absarc(cx * k, cy * k, (d / 2) * k, 0, Math.PI * 2, true);
  return p;
}
/** Closed outline (mm), counter-clockwise. */
function poly(pts: number[][]): THREE.Shape {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i ? s.lineTo(p[0] * k, p[1] * k) : s.moveTo(p[0] * k, p[1] * k)));
  return s;
}

/** Bracket bounds, case mm: plate y 291…292, from the rear flange (x 3) to the front tab (x 322.9), from the tab
 *  (0.2 mm off the tray's inner face TRAY.z1) to the lip (0.2 mm off the glass). */
export const TOP_BRACKET = { y0: PLATE.y0, y1: PLATE.y1, x0: BEND.x - BEND.r1, x1: FRONT_TAB.x1, z0: TRAY.z1, z1: LIP_Z };

const screwMat = new THREE.MeshStandardMaterial({ color: 0xb4b6bc, roughness: 0.35, metalness: 0.7 });
const recessMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.8 });
const headGeo = new THREE.CylinderGeometry(3.5 * k, 3.5 * k, 0.65 * k, 20);
const shankGeo = new THREE.CylinderGeometry(1.6 * k, 1.6 * k, 1, 12);
const crossGeo = new THREE.BoxGeometry(3.6 * k, HEAD.mark * k, 0.8 * k);

/** Screws from above through the bracket's slots at (x, z): a low head on the plate (y 292.05…292.7, the
 *  0.3 mm under the shell is all the room there is: assumption) and the shank down to yBot. */
export function topScrews(holes: [number, number][], yBot: number): THREE.Group {
  const g = new THREE.Group(), top = PLATE.y1 + 0.05, h = 0.65;
  for (const [x, z] of holes) {
    const hd = new THREE.Mesh(headGeo, screwMat);
    hd.position.copy(V(x, top + h / 2, z));
    const sh = new THREE.Mesh(shankGeo, screwMat);
    sh.scale.y = (top - yBot) * k;
    sh.position.copy(V(x, (top + yBot) / 2, z));
    g.add(hd, sh);
    for (const r of [Math.PI / 4, -Math.PI / 4]) {
      const c = new THREE.Mesh(crossGeo, recessMat);
      c.rotation.y = r;
      c.position.copy(V(x, top + h + 0.025, z));
      g.add(c);
    }
  }
  return g;
}

/** Pan-head screw along z at (x, y): the head's under-face at zFace, the shank from there in direction dir (±1) to
 *  zEnd; cross recess on the head. */
function zScrew(g: THREE.Group, x: number, y: number, zFace: number, dir: 1 | -1, zEnd: number): void {
  const hd = new THREE.Mesh(new THREE.CylinderGeometry((HEAD.d / 2) * k, (HEAD.d / 2) * k, HEAD.h * k, 24), screwMat);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry((SHANK_D / 2) * k, (SHANK_D / 2) * k, Math.abs(zEnd - zFace) * k, 12), screwMat);
  for (const [m, z] of [[hd, zFace - (dir * HEAD.h) / 2], [sh, (zFace + zEnd) / 2]] as [THREE.Mesh, number][]) {
    m.rotation.x = Math.PI / 2; // cylinder axis → z
    m.position.copy(V(x, y, z));
    g.add(m);
  }
  for (const r of [Math.PI / 4, -Math.PI / 4]) {
    const c = new THREE.Mesh(crossGeo, recessMat);
    c.rotation.x = Math.PI / 2;
    c.rotation.y = r;
    c.position.copy(V(x, y, zFace - dir * (HEAD.h + HEAD.mark / 2)));
    g.add(c);
  }
}

export function buildTopBracket(): void {
  const g = new THREE.Group();
  g.name = 'topBracket';
  modG('topBr').add(g); // removable (manual section 5): its own checkbox
  const mat = tint('body', new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.7, metalness: 0.15 }));
  const add = (s: THREE.Shape, depth: number) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: depth * k, bevelEnabled: false, curveSegments: 12 }), mat);
    g.add(m);
    return m;
  };
  const { y0, y1 } = TOP_BRACKET, tz = TAB_Z, lz = LIP_Z - STEEL, xe = PLATE_X1, ft = FRONT_TAB;
  const zEnd = 15.2; // mesh-side edge at both ends (fig 1.4.3: 8.9 mm short of the middle edge)

  // Plate in (x, z), from the end of the rear bend (x 8) to the front edge; the middle edge (x 35…259) meets the
  // tab, the ends stop 8.9 mm short of it (fig 1.4.3: steps at x ≈ 31…35 and 259). Along the glass side it meets the
  // lip up to x 311, then steps back behind the baffle to the front tab, whose corner it reaches forward to.
  const plate = poly([
    [BEND.x, zEnd], [31, zEnd], [35, tz], [259, tz], [259, zEnd], [xe, zEnd], [xe, FRONT_NECK_Z], [ft.x1, FRONT_NECK_Z],
    [ft.x1, ft.z0], [LIP_X1, ft.z0], [LIP_X1, lz], [BEND.x, lz],
  ]);
  // Fan openings 111.7 × 87.3 and 143.5 × 87.3, R7 (fig 1.4.3), kept with the slot field (see rules/topMount.ts).
  const oz0 = ROWS.A + 27.5, oz1 = ROWS.A + 114.8;
  plate.holes.push(hole(19.2, oz0, 130.9, oz1, 7), hole(145.4, oz0, 288.9, oz1, 7));
  // Five cable windows along the tray side, 43.6 × 18.7, R5 (fig 1.4.3), kept with the slot field.
  for (const x of [20.7, 77.65, 134.5, 191.4, 248.4]) plate.holes.push(hole(x, ROWS.A - 29.9, x + 43.6, ROWS.A - 11.2, 5));
  // Slot field: three rows on the tray side, one along the glass side (rules/topMount.ts).
  for (const z of Object.values(ROWS)) for (const [a, b] of SLOT_X) plate.holes.push(slot(a, b, z));
  const pm = add(plate, y1 - y0);
  pm.rotation.x = Math.PI / 2; // shape y → +z, extrusion → −y
  pm.position.set(-1.85, y1 * k + 0.15, -0.93);

  // Rear bend: the plate turns down round the shell's R8 corner, concentric with its inner R6 arc (radii 4…5,
  // 1 mm off it), into the rear flange at x 3…4 (5 mm deep over the C14 inlet: fig 1.4.3 draws 5.4 ±1).
  const bend = new THREE.Shape();
  bend.absarc(BEND.x * k, BEND.y * k, BEND.r1 * k, Math.PI / 2, Math.PI, false);
  bend.lineTo((BEND.x - BEND.r0) * k, BEND.y * k);
  bend.absarc(BEND.x * k, BEND.y * k, BEND.r0 * k, Math.PI, Math.PI / 2, true);
  bend.lineTo(BEND.x * k, (BEND.y + BEND.r1) * k);
  add(bend, lz - zEnd).position.set(-1.85, 0.15, zEnd * k - 0.93); // to the lip's back face (its corner tab covers the end)

  // Tray-side tab: the plate's middle edge bent down to y 285.5, with an ear under each of its two thread holes
  // (rules/topMount.ts TRAY_TAB); the screws come from the mesh side through the tray's Ø4 holes (chassis/tray.ts),
  // heads 0.2 off the tray, shanks 1 mm past the tab.
  const tt = TRAY_TAB, tp: number[][] = [[tt.x0, y0], [tt.x0, tt.y0]];
  for (const h of tt.holes) {
    const e = earOf(h);
    tp.push([e.x0, tt.y0], [e.x0, e.y0], [e.x1, e.y0], [e.x1, tt.y0]);
  }
  tp.push([tt.x1, tt.y0], [tt.x1, y0]);
  const tab = poly(tp.filter((p, i) => i === 0 || p[0] !== tp[i - 1][0] || p[1] !== tp[i - 1][1]));
  for (const [x, y] of tt.holes) tab.holes.push(circ(x, y, tt.hole));
  add(tab, STEEL).position.set(-1.85, 0.15, tz * k - 0.93);
  // Countersunk into the tray (the flat mesh panel lies on it): the head's face 0.05 under the tray's mesh face.
  for (const [x, y] of tt.holes) zScrew(g, x, y, TRAY.z0 + 0.05 + HEAD.h, 1, tz + STEEL + 1);

  // Rear flange in (z, y), x 3…4, under the bend (fig 1.4.3): over the C14 inlet only the bend (to y 287), then the
  // slope drawn from (z 45.6, y 288.6) (started 0.7 mm later, ±1, to keep 0.24 off the C14 box's top corner, board.ts), a
  // small notch, 30 mm deep over the rest, a foot at the glass end ending in an arc round the thumb-screw hole
  // (rules/topMount.ts REAR_HOLE).
  const rh = REAR_HOLE, rr0 = rh.d / 2 + rh.rim, arc: number[][] = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (Math.PI * i) / 12;
    arc.push([rh.z + rr0 * Math.cos(a), rh.y + rr0 * Math.sin(a)]);
  }
  const rf = poly([
    [47.8, BEND.y], [67.7, 265], [62.7, 260], [67.7, 257.2], [168.4, 257.2], [168.4, rh.y + 1], ...arc,
    [lz, rh.y + 1.9], [lz, BEND.y], // to the lip's back face: the lip's leg covers the flange's end
  ]);
  rf.holes.push(circ(rh.z, rh.y, rh.d));
  const rm = add(rf, STEEL);
  rm.rotation.y = -Math.PI / 2; // shape x → +z, extrusion → −x
  rm.position.set((BEND.x - BEND.r0) * k - 1.85, 0.15, -0.93);

  // Glass-side lip in (x, y), z 182.3…183.3: bottom edge y 280.4 (figs 5.S, 10.1, 8.A.4s, ±0.5); at the rear a 45°
  // chamfer down to (x 5.8, y 263.5) and a leg 5.8 wide down the rear flange's glass end to the seam over the case's
  // rear post at y 249.4 (fig 10.1 at 6.95 px/mm, ±0.3; fig 1.3.3 draws the seam; rules/glassFrame.ts POST); the top
  // following the bend's inner arc; it ends at x 311, short of the baffle, and has a hole round the rear-top glass
  // screw boss (rules/topMount.ts).
  // Its rear corner is a flat tab 0.5 off the shell (rules/topMount.ts LIP_TAB, owner's photo): over the rear flange's
  // and the bend's ends, up to y 292.5 as far as x 18.4, then down to the plate's top.
  const lt = LIP_TAB, leg = 5.8, seam = 249.4, cham = 263.5;
  const lip = poly([[lt.x0, seam], [leg, seam], [leg, cham], [leg + LIP_Y - cham, LIP_Y], [LIP_X1, LIP_Y], [LIP_X1, y1], [lt.x1, y1], [lt.x1, lt.y1], [BEND.x, lt.y1]]);
  lip.absarc(BEND.x * k, BEND.y * k, lt.r * k, Math.PI / 2, Math.PI, false);
  lip.lineTo(lt.x0 * k, seam * k);
  lip.holes.push(circ(LIP_BOSS.x, LIP_BOSS.y, LIP_BOSS.dimple));
  add(lip, STEEL).position.set(-1.85, 0.15, lz * k - 0.93);
  // Rear-top glass stud on the lip (rules/topMount.ts LIP_BOSS): the pressed ring's floor in the lip's hole and the
  // stud standing in it, out through the glass; it comes out with the bracket.
  const lb = LIP_BOSS, dz = LIP_Z - lb.dimDepth;
  const floor = new THREE.Mesh(new THREE.CylinderGeometry((lb.dimple / 2) * k, (lb.dimple / 2) * k, (dz - lz - 0.1) * k, 32), mat);
  floor.rotation.x = Math.PI / 2;
  floor.position.set(lb.x * k - 1.85, lb.y * k + 0.15, ((dz + lz + 0.1) / 2) * k - 0.93);
  g.add(floor, glassStud(lb.x, lb.y, dz, 'glassStudRearUp'));

  // Front tab in (x, y), parallel to the glass behind the baffle (rules/topMount.ts FRONT_TAB), and its screw from
  // the glass side: head on the tab, shank through the case's fixed tab behind it and 1 mm past.
  const fp = poly([[ft.x0, ft.y0], [ft.x1, ft.y0], [ft.x1, y1], [ft.x0, y1]]);
  fp.holes.push(circ(ft.screw[0], ft.screw[1], ft.hole));
  add(fp, STEEL).position.set(-1.85, 0.15, ft.z0 * k - 0.93);
  zScrew(g, ft.screw[0], ft.screw[1], ft.z1, -1, ft.z0 - 0.2 - STEEL - 1);
}
