// Fixed steel along the glass opening's bottom edge: the rim, the rear gusset with its Phillips screw and the boss for
// the glass's lower rear thumb screw, the joggle behind the baffle's foot and the front gusset with the boss for the
// lower front thumb screw; the rear post up the opening's rear edge (owner photos, figs 10.1, 1.3.3, 4; dimensions and
// sources in rules/glassFrame.ts).
import * as THREE from 'three';
import { glassStud } from './stud';
import { modG, M, tint } from '../../core/world';
import {
  MAIN, JOG_XZ, DEEP, TAB_GAP, FOOT_SCREW, RIM_Y, FRAME_Z0, FRAME_Z1, FRAME_T, DEEP_Z0, DEEP_Z1, BOSS, BOSS_F, SCREW, SCREW_UP, POST_OUT, WALL_FLANGE, WALL_EDGE, ring,
} from '../../rules/glassFrame';

const STEEL = 0x2b2c2f;
const u = (v: number) => v / 100;
/** Segments of the round parts and of the holes they sit in (the same n-gon, rules/glassFrame.ts ring). */
const N = 32;
type P2 = [number, number];

const path = (pts: P2[]) => new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(u(x), u(y))));
/** Flat sheet in the x-y plane (case mm), its mesh-side face at z0. */
function sheet(outline: P2[], holes: P2[][], z0: number, mat: THREE.Material, name: string): THREE.Mesh {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(u(x), u(y))));
  s.holes.push(...holes.map(path));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: u(FRAME_T), bevelEnabled: false }), mat);
  m.position.set(-1.85, 0.15, u(z0) - 0.93);
  m.name = name;
  return m;
}
/** Lathe profile [r, z] (case mm), counter-clockwise in (r, z) so the faces point outward, turned about the z axis at
 *  (x, y); its n-gon is rules/glassFrame.ts ring. */
function turned(prof: P2[], x: number, y: number, mat: THREE.Material, name: string): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(u(r), u(z))), N), mat);
  m.rotation.x = Math.PI / 2; // lathe +Y → +Z
  m.position.set(u(x) - 1.85, u(y) + 0.15, -0.93);
  m.name = name;
  return m;
}

export function buildGlassFrame(): void {
  const g = new THREE.Group();
  g.name = 'glassFrame';
  modG('frame').add(g); // fixed steel
  const steel = tint('body', M(STEEL));
  // Main sheet: rim and rear gusset, with the holes the screw head and the boss's nut sit in.
  g.add(sheet(MAIN, [ring(SCREW.x, SCREW.y, SCREW.d / 2, N), ring(BOSS.x, BOSS.y, BOSS.dimple / 2, N)], FRAME_Z0, steel, 'glassRimRear'));
  // Rear post: the rear wall's flange up the glass opening's rear edge, to the seam under the top bracket's foot.
  g.add(sheet(POST_OUT, [ring(SCREW_UP.x, SCREW_UP.y, SCREW_UP.d / 2, N)], FRAME_Z0, steel, 'glassPostRear'));
  // The wall's edge strip beside the rear gusset (rules/glassFrame.ts WALL_FLANGE).
  // and the edge above the post, beside the top bracket's lip (WALL_EDGE).
  for (const [wf, name] of [[WALL_FLANGE, 'rearWallFlange'], [WALL_EDGE, 'rearWallEdge']] as const)
    g.add(sheet([[wf.x0, wf.y0], [wf.x1, wf.y0], [wf.x1, wf.y1], [wf.x0, wf.y1]], [], FRAME_Z0, steel, name));
  // Joggle: its plan (x, z) extruded down from the rim's top to its bottom edge.
  const js = new THREE.Shape(JOG_XZ.map(([x, z]) => new THREE.Vector2(u(x), u(z))));
  const jog = new THREE.Mesh(new THREE.ExtrudeGeometry(js, { depth: u(RIM_Y.y1 - RIM_Y.y0), bevelEnabled: false }), steel);
  jog.rotation.x = Math.PI / 2; // shape y → case z, extrusion → −y
  jog.position.set(-1.85, u(RIM_Y.y1) + 0.15, -0.93);
  jog.name = 'glassRimJoggle';
  g.add(jog);
  // Deep sheet behind the baffle: the rim on to the front gusset (the foot screw's hole once the tab gap is closed).
  DEEP.forEach((o, i) => {
    const holes = !TAB_GAP && i === 0 ? [ring(FOOT_SCREW.x, FOOT_SCREW.y, FOOT_SCREW.hole / 2, N)] : [];
    g.add(sheet(o, holes, DEEP_Z0, steel, i === DEEP.length - 1 ? 'glassGussetFront' : 'glassRimDeep'));
  });
  // Rear glass stud: the sheet's pressed ring (a dimple in its hole, the wall the same n-gon) and the stud standing in
  // it, out through the glass (chassis/stud.ts).
  const b = BOSS, z0 = FRAME_Z0 + 0.1;
  g.add(turned([[0, z0], [b.dimple / 2, z0], [b.dimple / 2, b.dimZ], [0, b.dimZ]], b.x, b.y, steel, 'glassBossRearLow'));
  g.add(glassStud(b.x, b.y, b.dimZ, 'glassStudRearLow'));
  // Front glass stud: conical seat out of the plate, the stud up through the baffle's notch and the glass.
  const f = BOSS_F;
  g.add(turned([[0, f.z0], [f.seat / 2, f.z0], [f.seat / 2, DEEP_Z1], [f.d / 2, f.seatZ], [0, f.seatZ]], f.x, f.y, steel, 'glassBossFrontLow'));
  g.add(glassStud(f.x, f.y, f.seatZ, 'glassStudFrontLow'));
  // Phillips screws of the PCI strip's flange, in the rear gusset and in the post's lower end: countersunk heads 0.1
  // under the sheet's face (the hole's rim shows as a ring), cross. They come out with the strip (its group).
  const zh = FRAME_Z1 - 0.1, rec = M(0x101113), sg = modG('pciStrip');
  for (const q of [SCREW, SCREW_UP]) {
    sg.add(turned([[0, z0], [q.d / 2, z0], [q.d / 2, zh], [0, zh]], q.x, q.y, M(0x232427), 'glassGussetScrew'));
    for (const [w, h] of [[2.6, 0.6], [0.6, 2.6]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(u(w), u(h), u(0.3)), rec);
      c.position.set(u(q.x) - 1.85, u(q.y) + 0.15, u(zh - 0.1) - 0.93); // 0.05 proud of the head
      c.name = 'glassGussetScrew';
      sg.add(c);
    }
  }
}
