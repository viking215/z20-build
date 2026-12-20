// EK-Nucleus AIO CR240 Dark: radiator 281×124×27, pump 69.2×69.2×61.6, braided tubes 370 mm.
// Layouts: 'own' (as built: radiator x 30…311, tubes to the front); for the stock PSU mounts
// (manual p. 14, fig. 5.1) the radiator goes back against the bracket's rear bend and the tubes run to the
// rear wall (PSU vertical at P1–P3) or to the front (P4, SFX on the side). The radiator hangs flush under the
// bracket, screwed through its slots (rules/topMount.ts); fittings and tubes move with it.
import * as THREE from 'three';
import { modG, mm, M, V, clr, toMm, type Pt } from '../core/world';
import { RAD, RAD_X0, RAD_BOX, FAN_ZC, fanX0, fanHoles, type Layout } from '../rules/topMount';
import { COOLER_IHS, CPU, RAM } from '../rules/geom';
import { topScrews } from './chassis/topBracket';

export type AioLayout = Layout;

const radParts: THREE.Mesh[] = []; // moved by dx
let radBox: THREE.Mesh;
const fitParts: THREE.Mesh[] = []; // fittings on the radiator end tank
const tubesOrig: THREE.Mesh[] = [];
const tubeAlt = new THREE.Group();
let radScrews: THREE.Group;
let tubeMat: THREE.Material;

export const TUBE_R = 6;
/** Fittings (as built, x from the radiator's own rear end x 30): two Ø17 × 10 under the end tank, 14.5 / 11.5 off the centre line. */
const FIT = [
  { x: 300, z: FAN_ZC[120] - 14.5 },
  { x: 298, z: FAN_ZC[120] + 11.5 },
];
const FIT_Y = RAD_BOX.y0 - 5;
/** Fitting x for a layout: shifted with the radiator, mirrored on its length when the tubes go to the rear. */
const fitX = (L: Layout, x: number) => (L === 'rear' ? RAD_X0.rear + RAD.len - (x - RAD_X0.own) : RAD_X0[L] + x - RAD_X0.own);
/** Tube routes. 'rear': drawn for the radiator of v47 (x 2…283, bottom y 266, fittings z 105 / 131 at x 13 / 15);
 *  attach() carries the radiator end onto today's fittings. 'front' (radiator end first): from today's fittings
 *  (x 276.6 / 274.6, radiator bottom y 263.5) down in front of the top fans (frame to x 252.6), turning toward the
 *  glass before they reach the SFX on the side (x ≥ 260.2, top y 236.5, z ≤ 116.75) — the gap between the fans' and
 *  the SFX's corners is less than a tube, so they pass over its top glass-side edge, 1.5 mm or more off the SFX's box
 *  grown by the tube's radius (the measure check/clash.ts uses) — then back over the board to the pump, clear of the
 *  SFX's cable room (x 234…256, y 140…225, z 62…108), 14 mm apart. Illustrative, as before (not measured). */
/** The routes below were laid out with the socket at y 160.5; their pump end follows the socket (rules/geom.ts CPU):
 *  the n points at the pump move with it, the next one half way, the rest stay. */
const PUMP_DY = CPU.y - 160.5;
function atPump(pts: Pt[], n: number, pumpFirst: boolean): Pt[] {
  const p = pumpFirst ? pts : pts.slice().reverse();
  const out = p.map((q, i): Pt => (i > n ? q : [q[0], Math.round((q[1] + (i < n ? PUMP_DY : PUMP_DY / 2)) * 100) / 100, q[2]]));
  return pumpFirst ? out : out.reverse();
}
const TUBES: Record<'rear' | 'front', Pt[][]> = {
  rear: [
    atPump([[183.6, 136.5, 66], [198, 142, 74], [210, 168, 88], [200, 205, 100], [160, 222, 104], [100, 226, 105], [60, 226, 105], [40, 228, 105], [30, 234, 105], [26, 242, 105], [19, 250, 105], [15, 258, 105], [14, 266, 105]], 3, true),
    atPump([[183.6, 154.5, 66], [195, 160, 80], [206, 185, 104], [192, 212, 122], [150, 224, 130], [100, 226, 131], [60, 226, 131], [40, 228, 131], [30, 234, 131], [26, 242, 131], [19, 250, 131], [15, 258, 131], [14, 266, 131]], 3, true),
  ],
  front: [
    atPump([[fitX('front', FIT[0].x), RAD_BOX.y0, FIT[0].z], [276.5, 255, 113], [275, 248, 124], [271, 240, 129.5], [265, 228, 129.5], [253, 218, 126], [236, 204, 121], [226, 182, 116], [213, 160, 97], [199, 145, 78], [183.6, 136.5, 66]], 3, false),
    atPump([[fitX('front', FIT[1].x), RAD_BOX.y0, FIT[1].z], [274, 255, 137], [272.5, 248, 140], [268, 239, 143.5], [262, 226, 143.5], [246, 216, 139], [230, 202, 134], [217, 188, 124], [205, 172, 102], [193, 160, 80], [183.6, 154.5, 66]], 3, false),
  ],
};

/** Own layout (as built, to the front), pump end first. */
const OWN_TUBES: Pt[][] = [
  atPump([[183.6, 136.5, 66], [212, 114, 100], [256, 99, 138], [300, 104, 162], [328, 150, 162], [330, 216, 138], [309, 257, 110], [300, 266, 105]], 2, true),
  atPump([[183.6, 154.5, 66], [206, 134, 104], [238, 113, 146], [276, 114, 168], [310, 158, 171], [320, 222, 154], [304, 258, 134], [298, 266, 131]], 2, true),
];
/** Over tall RAM (A2 / B2, rules/geom.ts RAM: x 194.2…220.3, y RAM.y0…RAM.y1): the tube rises right at the pump fitting
 *  to 2 mm over the modules' top and no point of the route over them stays lower (flexible tubes; an illustration).
 *  Unchanged while the fitting's height clears the RAM. */
function overRam(pts: Pt[], ramTop: number, pumpFirst: boolean): Pt[] {
  const z = ramTop + TUBE_R + 2, p = pumpFirst ? pts : pts.slice().reverse();
  if (z <= p[0][2]) return pts;
  const over = (q: Pt) => q[0] > 186 && q[0] < 228 && q[1] > RAM.y0 - 6.3 && q[1] < RAM.y1 + 6.3;
  const out: Pt[] = p.map((q, i) => (i > 0 && over(q) ? [q[0], q[1], Math.max(q[2], z)] : q));
  out.splice(1, 0, [p[0][0] + 3, p[0][1], z]);
  return pumpFirst ? out : out.reverse();
}

/** Move the radiator end of a route (the last point, or the first with first = true) by d, fading out over 100 mm
 *  of the route so the pump end stays put. */
function attach(pts: Pt[], d: Pt, first = false): Pt[] {
  const p = first ? pts.slice().reverse() : pts;
  const len = p.map(() => 0);
  for (let i = p.length - 2; i >= 0; i--) len[i] = len[i + 1] + Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]);
  const r = p.map((q, i): Pt => {
    const w = Math.max(0, 1 - len[i] / 100);
    return [q[0] + d[0] * w, q[1] + d[1] * w, q[2] + d[2] * w];
  });
  return first ? r.reverse() : r;
}
/** Radiator end of the v47 routes → today's fittings: tube ends at the radiator's bottom (old 266). The 'front'
 *  routes start at today's fittings already. */
const TUBE_D = (L: Layout, k: number): Pt => {
  if (L === 'front') return [0, 0, 0];
  const old = L === 'rear' ? [13, 15][k] : [300, 298][k];
  return [fitX(L, FIT[k].x) - old, RAD_BOX.y0 - 266, FIT[k].z - [105, 131][k]];
};

export function buildAio(): void {
  const aio = modG('aioW');
  radBox = mm(RAD_X0.own, RAD_X0.own + RAD.len, RAD_BOX.y0, RAD_BOX.y1, RAD_BOX.z0, RAD_BOX.z1, 0x141416, aio);
  radParts.push(radBox);

  // Pump: rounded block, cap disc, fittings on the side. 69.2 × 69.2 × 61.6 (per spec) including the bevel, which
  // ExtrudeGeometry adds outside the shape and the depth (so both are shrunk by it); bottom 0.2 mm above the CPU lid
  // (rules/geom.ts COOLER_IHS: the socket box's top; the real contact is through the paste).
  const x0 = CPU.x - 34.6, x1 = CPU.x + 34.6, y0 = CPU.y - 34.6, y1 = CPU.y + 34.6, z0 = COOLER_IHS + 0.2, z1 = z0 + 61.6, bev = 0.012;
  const w = (x1 - x0) / 100 - 2 * bev, h = (y1 - y0) / 100 - 2 * bev, r = 0.2 - bev, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const sp = new THREE.Shape();
  sp.moveTo(-w / 2 + r, -h / 2); sp.lineTo(w / 2 - r, -h / 2); sp.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sp.lineTo(w / 2, h / 2 - r); sp.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sp.lineTo(-w / 2 + r, h / 2);
  sp.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sp.lineTo(-w / 2, -h / 2 + r); sp.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const pm = new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.6, metalness: 0.15 });
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sp, { depth: (z1 - z0) / 100 - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 14 }), pm);
  b.position.copy(V(cx, cy, z0 + bev * 100));
  aio.add(b);
  const dsc = new THREE.Mesh(new THREE.CircleGeometry(0.305, 48), new THREE.MeshStandardMaterial({ color: 0x232327, roughness: 0.35, metalness: 0.3 }));
  dsc.position.copy(V(cx, cy, z1 + 0.3));
  aio.add(dsc);
  const grv = new THREE.Mesh(new THREE.RingGeometry(0.305, 0.322, 48), new THREE.MeshBasicMaterial({ color: 0x08080a }));
  grv.position.copy(V(cx, cy, z1 + 0.35));
  aio.add(grv);
  [cy - 24, cy - 6].forEach((y) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), M(0x151517));
    st.rotation.z = Math.PI / 2;
    st.position.copy(V(x1 + 4, y, 66));
    aio.add(st);
    const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.17, 20), M(0x19191c));
    kn.rotation.x = Math.PI / 2;
    kn.position.copy(V(x1 + 11, y, 66));
    aio.add(kn);
  });
  // Radiator fittings, pointing down from the end tank.
  FIT.forEach((q) => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 16), M(0x1c1c1f));
    f.position.copy(V(q.x, FIT_Y, q.z));
    aio.add(f);
    fitParts.push(f);
  });
  // The radiator's 8 screws through the bracket's slots (its 120 pattern, as the fans under it), 4 mm into its
  // threaded holes (assumption).
  radScrews = topScrews(fanHoles(120, 2, fanX0('own'), FAN_ZC[120]), RAD_BOX.y1 - 4);
  aio.add(radScrews);

  // Radiator fin faces (top and bottom).
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = '#0d0d0f'; x.fillRect(0, 0, 8, 8);
  x.fillStyle = '#55565c'; x.fillRect(0, 0, 3, 8);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(150, 1);
  const finMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide });
  [RAD_BOX.y0 - 0.3, RAD_BOX.y1 + 0.3].forEach((y) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.31, 1.16), finMat);
    p.rotation.x = -Math.PI / 2;
    p.position.copy(V(RAD_X0.own + RAD.len / 2, y, FAN_ZC[120]));
    aio.add(p);
    radParts.push(p);
  });

  // Braided tubes, as built (to the front).
  const braid = document.createElement('canvas');
  braid.width = braid.height = 16;
  const bx = braid.getContext('2d') as CanvasRenderingContext2D;
  bx.fillStyle = '#6a6a6a'; bx.fillRect(0, 0, 16, 16);
  bx.strokeStyle = '#d0d0d0'; bx.lineWidth = 2.2;
  for (let k = -16; k < 32; k += 8) { bx.beginPath(); bx.moveTo(k, 0); bx.lineTo(k + 16, 16); bx.stroke(); }
  bx.strokeStyle = '#2a2a2a';
  for (let k = -16; k < 32; k += 8) { bx.beginPath(); bx.moveTo(k + 16, 0); bx.lineTo(k, 16); bx.stroke(); }
  const braidTex = new THREE.CanvasTexture(braid);
  braidTex.wrapS = braidTex.wrapT = THREE.RepeatWrapping;
  braidTex.repeat.set(70, 5);
  tubeMat = new THREE.MeshStandardMaterial({ color: 0x1d1d20, roughness: 0.85, bumpMap: braidTex, bumpScale: 0.02, map: braidTex });
  for (const [k, pts] of OWN_TUBES.entries()) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve(attach(pts, TUBE_D('own', k))), 90, 0.06, 14, false), tubeMat);
    aio.add(m);
    tubesOrig.push(m);
  }
  radParts.forEach((o) => (o.userData.x0 = o.position.x));
  aio.add(tubeAlt);
}

function curve(pts: Pt[]): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));
}

/**
 * Put the radiator, fittings and tubes into a layout, the tubes over RAM up to ramTop (z, mm). Returns, for 'rear',
 * the smallest gap in mm between the rear wall and the tubes above the rear fan (null otherwise).
 */
export function layoutAio(L: AioLayout, ramTop: number): number | null {
  const own = L === 'own', dx = (RAD_X0[L] - RAD_X0.own) / 100;
  radParts.forEach((o) => (o.position.x = o.userData.x0 + dx));
  fitParts.forEach((o, k) => (o.position.x = V(fitX(L, FIT[k].x), 0, 0).x));
  radScrews.position.x = (fanX0(L) - fanX0('own')) / 100;
  tubesOrig.forEach((o, k) => {
    o.visible = own;
    if (!own) return;
    o.geometry.dispose();
    o.geometry = new THREE.TubeGeometry(curve(overRam(attach(OWN_TUBES[k], TUBE_D('own', k)), ramTop, true)), 90, 0.06, 14, false);
  });
  clr(tubeAlt);
  let gap: number | null = null;
  if (!own) {
    for (const [k, pts] of TUBES[L].entries()) {
      const cv = curve(overRam(attach(pts, TUBE_D(L, k), L === 'front'), ramTop, L !== 'front'));
      tubeAlt.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 90, TUBE_R / 100, 14, false), tubeMat));
      if (L === 'rear')
        cv.getPoints(300).forEach((v) => {
          const [x, y, z] = toMm(v);
          if (y - TUBE_R < 237 && y + TUBE_R > 117 && z + TUBE_R > 62.5) {
            const g = x - TUBE_R - 1;
            if (gap === null || g < gap) gap = g;
          }
        });
    }
  }
  return gap;
}

/** Parts for the PSU collision check. */
export function aioParts() {
  return { radBox, fitParts, tubeAlt };
}
