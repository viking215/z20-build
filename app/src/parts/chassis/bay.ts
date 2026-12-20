// Front bay steel (fixed, 'frame' group): the two rails that carry PSU bracket A (keyhole slot + P1–P4 holes,
// manual 3.A, 1.3), their cable-tie lances and Velcro strap slot, the slanted web from the tray plane up to the
// inner rail with its cable windows and tie tabs, and the front I/O module bracket.
// x/y: manual fig 10.1 (straight glass-side view, orthographic camera snapped to the case outline, rectified at
// 8–20 px/mm), measured ±0.5 mm unless noted. z: not visible in 10.1, from the oblique views (see RAIL_Z).
import * as THREE from 'three';
import { modG, M, tint } from '../../core/world';
import { RAIL_T, LOBES, P_HOLE_Y, SFX_Y, EAR_Y, RAIL_COL, IO_Z, RAIL_Z, SLOT_NECK, WEB, webProfile } from '../../rules/psuMount';

const STEEL = 0x2b2c2f;
// Rail plane, keyhole lobes, P / SFX / ear holes and their columns: rules/psuMount.ts (sources there). The cables run
// between the rails and the Velcro straps (fig 11.1); PSU bracket A and the PSU sit on the glass side.

type P2 = [number, number];

/** Multi-lobed keyhole slot along x = cx: lobes [y, r] joined by a neck of half-width hw (fig 10.1). */
function lobedSlot(cx: number, lobes: [number, number][], hw: number): P2[] {
  const yTop = Math.max(...lobes.map(([y, r]) => y + r)), yBot = Math.min(...lobes.map(([y, r]) => y - r));
  const yN0 = Math.min(...lobes.map(([y]) => y)), yN1 = Math.max(...lobes.map(([y]) => y));
  const half = (y: number): number => {
    let h = y >= yN0 && y <= yN1 ? hw : 0;
    for (const [ly, r] of lobes) if (Math.abs(y - ly) < r) h = Math.max(h, Math.sqrt(r * r - (y - ly) ** 2));
    return h;
  };
  const right: P2[] = [], left: P2[] = [], n = Math.ceil((yTop - yBot) / 0.4);
  for (let i = 0; i <= n; i++) {
    const y = yBot + ((yTop - yBot) * i) / n, h = half(y);
    right.push([cx + h, y]);
    left.push([cx - h, y]);
  }
  return [...right, ...left.reverse()];
}
/** Rounded slot (stadium-ended rectangle) by its bounds. */
function slotPts(x0: number, x1: number, y0: number, y1: number): P2[] {
  const r = Math.min(x1 - x0, y1 - y0) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, p: P2[] = [];
  const vert = y1 - y0 >= x1 - x0, a = vert ? (y1 - y0) / 2 - r : (x1 - x0) / 2 - r;
  for (let i = 0; i <= 8; i++) {
    const t = (Math.PI * i) / 8;
    p.push(vert ? [cx + r * Math.cos(t), cy + a + r * Math.sin(t)] : [cx + a + r * Math.sin(t), cy - r * Math.cos(t)]);
  }
  for (let i = 0; i <= 8; i++) {
    const t = (Math.PI * i) / 8;
    p.push(vert ? [cx - r * Math.cos(t), cy - a - r * Math.sin(t)] : [cx - a - r * Math.sin(t), cy + r * Math.cos(t)]);
  }
  return p;
}
function circ(cx: number, cy: number, d: number): P2[] {
  const p: P2[] = [];
  for (let i = 0; i < 16; i++) p.push([cx + (d / 2) * Math.cos((i * Math.PI) / 8), cy + (d / 2) * Math.sin((i * Math.PI) / 8)]);
  return p;
}
const u = (v: number) => v / 100;

/** Flat plate in the x-y plane (case mm), its mesh-side face at z0. */
function plate(outline: P2[], holes: P2[][], z0: number, t: number, g: THREE.Object3D): THREE.Mesh {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(u(x), u(y))));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(u(x), u(y)))));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: u(t), bevelEnabled: false, curveSegments: 4 }), tint('accent', M(STEEL)));
  m.position.set(-1.85, 0.15, u(z0) - 0.93);
  g.add(m);
  return m;
}

// Slanted web from the tray plane up to the inner rail: profile and sources in rules/psuMount.ts (WEB, webProfile;
// the collision boxes come from the same numbers). Edges in projection (x, y): fig 10.1 (orthographic, glass side;
// lines on the glass-side face), ±0.5 mm. The drawings put the tray bend 22.5 mm below the rail bend (±1.5), 2.6 mm
// more than the tray plane (WEB.trayZ) to RAIL_Z; kept to the model's planes.
const PROF = webProfile();
/** Arc length where the web's glass-side face is at x. */
function sOfX(x: number): number {
  let a = 0, b = PROF.S;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2, [px, , nx] = PROF.at(m);
    if (px + nx * RAIL_T < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
/** Polygon [x, y, fillet r] per corner (0 = sharp). */
function rpoly(v: [number, number, number][]): P2[] {
  const out: P2[] = [];
  v.forEach(([bx, by, r], i) => {
    if (!r) return void out.push([bx, by]);
    const [ax, ay] = v[(i + v.length - 1) % v.length], [cx, cy] = v[(i + 1) % v.length];
    const la = Math.hypot(ax - bx, ay - by), lc = Math.hypot(cx - bx, cy - by);
    const ua = [(ax - bx) / la, (ay - by) / la], uc = [(cx - bx) / lc, (cy - by) / lc];
    const half = Math.acos(Math.max(-1, Math.min(1, ua[0] * uc[0] + ua[1] * uc[1]))) / 2;
    const d = r / Math.tan(half), bl = Math.hypot(ua[0] + uc[0], ua[1] + uc[1]), h = r / Math.sin(half);
    const ox = bx + ((ua[0] + uc[0]) / bl) * h, oy = by + ((ua[1] + uc[1]) / bl) * h;
    const a0 = Math.atan2(by + ua[1] * d - oy, bx + ua[0] * d - ox);
    let da = Math.atan2(by + uc[1] * d - oy, bx + uc[0] * d - ox) - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= 4; k++) out.push([ox + r * Math.cos(a0 + (da * k) / 4), oy + r * Math.sin(a0 + (da * k) / 4)]);
  });
  return out;
}
const area = (p: P2[]) => p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2;
/** Sheet of thickness RAIL_T on the web profile (toward the glass side); outline and holes in (s, y) mm. Edges
 *  that cross a bend are split to ≤ 0.6 mm in s, so the bends come out round. */
function webGeometry(outline: P2[], holes: P2[][]): THREE.BufferGeometry {
  const DS = 0.6;
  const inBend = (a: number, b: number) =>
    Math.abs(a - b) > DS && PROF.bends.some(([p, q]) => Math.max(a, b) > p && Math.min(a, b) < q);
  const dens = (c: P2[], ccw: boolean): P2[] => {
    const o: P2[] = [], src = (area(c) > 0) === ccw ? c : c.slice().reverse();
    src.forEach((p, i) => {
      const q = src[(i + 1) % src.length], n = inBend(p[0], q[0]) ? Math.ceil(Math.abs(q[0] - p[0]) / DS) : 1;
      for (let k = 0; k < n; k++) o.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
    });
    return o;
  };
  const rings = [dens(outline, true), ...holes.map((h) => dens(h, false))];
  const V: P2[] = rings.flat();
  let F = THREE.ShapeUtils.triangulateShape(rings[0].map(([s, y]) => new THREE.Vector2(s, y)), rings.slice(1).map((h) => h.map(([s, y]) => new THREE.Vector2(s, y))));
  // Conforming refinement: an edge is split iff it crosses a bend and is longer than DS in s.
  const mids = new Map<string, number>();
  const need = (a: number, b: number) => inBend(V[a][0], V[b][0]);
  const mp = (a: number, b: number) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    let i = mids.get(key);
    if (i === undefined) {
      i = V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2]) - 1;
      mids.set(key, i);
    }
    return i;
  };
  for (let pass = 0, more = true; more && pass < 12; pass++) {
    more = false;
    const out: number[][] = [];
    for (const [a, b, c] of F) {
      const ab = need(a, b), bc = need(b, c), ca = need(c, a);
      if (ab || bc || ca) more = true;
      if (ab && bc && ca) {
        const m1 = mp(a, b), m2 = mp(b, c), m3 = mp(c, a);
        out.push([a, m1, m3], [m1, b, m2], [m3, m2, c], [m1, m2, m3]);
      } else if (ab && bc) out.push([mp(a, b), b, mp(b, c)], [a, mp(a, b), mp(b, c)], [a, mp(b, c), c]);
      else if (bc && ca) out.push([mp(b, c), c, mp(c, a)], [b, mp(b, c), mp(c, a)], [b, mp(c, a), a]);
      else if (ca && ab) out.push([mp(c, a), a, mp(a, b)], [c, mp(c, a), mp(a, b)], [c, mp(a, b), b]);
      else if (ab) out.push([a, mp(a, b), c], [mp(a, b), b, c]);
      else if (bc) out.push([b, mp(b, c), a], [mp(b, c), c, a]);
      else if (ca) out.push([c, mp(c, a), b], [mp(c, a), a, b]);
      else out.push([a, b, c]);
    }
    F = out;
  }
  const pos: number[] = [], nor: number[] = [];
  const pt = (s: number, y: number, w: number) => {
    const [x, z, nx, nz] = PROF.at(s);
    return [u(x + nx * w) - 1.85, u(y) + 0.15, u(z + nz * w) - 0.93];
  };
  const nrm = (s: number, sg: number) => {
    const [, , nx, nz] = PROF.at(s);
    return [sg * nx, 0, sg * nz];
  };
  for (const f of F) {
    const [a, b, c] = area([V[f[0]], V[f[1]], V[f[2]]]) > 0 ? f : [f[0], f[2], f[1]];
    for (const i of [a, b, c]) pos.push(...pt(V[i][0], V[i][1], RAIL_T)), nor.push(...nrm(V[i][0], 1)); // glass side
    for (const i of [a, c, b]) pos.push(...pt(V[i][0], V[i][1], 0)), nor.push(...nrm(V[i][0], -1)); // mesh side
  }
  for (const r of rings)
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], P0 = pt(p[0], p[1], 0), Q0 = pt(q[0], q[1], 0), Q1 = pt(q[0], q[1], RAIL_T), P1 = pt(p[0], p[1], RAIL_T);
      const n = new THREE.Vector3(...Q0).sub(new THREE.Vector3(...P0)).cross(new THREE.Vector3(...P1).sub(new THREE.Vector3(...P0))).normalize();
      for (const v of [P0, Q0, Q1, P0, Q1, P1]) pos.push(...v), nor.push(n.x, n.y, n.z);
    });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
/** Bottom edge of the inner rail and the web: figs 1.3.3, 1.4.1, 1.4.3, 8.A.1, 8.A.2, 8.A.3 rectified on the rail's
 *  glass-side face, y 9.0…10.0, ±0.5. (The line at y 11 in fig 10.1 is an edge in front of them.) */
const BAY_Y0 = WEB.y0;
/** Web outline (fig 10.1): top as the rails; a notch in the top edge, x 256.7…262.4 at y 264.3, rising to the rail
 *  top at x 266 (also fig 9.A.3). */
const WEB_OUT: [number, number, number][] = [
  [WEB.x0, BAY_Y0, 0], [WEB.x1, BAY_Y0, 0], [WEB.x1, 271.5, 0], [266, 271.5, 0], [262.4, 264.3, 0.8], [256.7, 264.3, 1.3],
  [256.7, 271.5, 0], [WEB.x0, 271.5, 0],
];
/** Cable windows (fig 10.1). Each has a tie tab on its tray-side edge, x 256.7, over TAB_Y; beside the tab the edge
 *  is at x 259 (lower), 258.6 / 259.4 (middle). */
const WEB_WIN: [number, number, number][][] = [
  [[256.7, 210.3, 0], [264.3, 210.3, 1.8], [264.3, 238.8, 1.8], [256.7, 238.8, 0]],
  [
    [256.7, 125, 0], [258.6, 125, 0], [258.6, 111.3, 1.8], [267.2, 111.3, 1.8], [267.2, 187.6, 1.8], [256.7, 187.6, 0],
    [256.7, 158.6, 0], [259.4, 158.6, 1.2], [259.4, 151.6, 0], [256.7, 151.6, 0],
  ],
  [[256.7, 30.9, 0], [259, 30.9, 0], [259, 11.9, 1.8], [267.4, 11.9, 1.8], [267.4, 91.3, 1.8], [259, 91.3, 1.8], [259, 57.3, 0], [256.7, 57.3, 0]],
];
/** Tie tabs: y ranges (fig 10.1). In projection the tab runs from its root (x 256.7) to its tip (x 262), with
 *  chamfered ends and a slot (x 259.4…260.6); fig 1.3.3 draws it 6.3 mm wide on screen, so the tip lies 3.1 mm
 *  above the root (±1.5): the tab is bent ~30° off the tray plane, under the 62° web (cable ties pass between). */
const TAB_Y: P2[] = [[210.3, 238.8], [125, 151.6], [30.9, 57.3]];
const TAB = { x0: 256.7, x1: 262, xc: 259.8, dz: 3.1, slot: [259.4, 260.6] as P2 };

/** Columns per rail (fig 10.1): keyhole slot, P holes, SFX/ear holes, lances and strap slot. */
const IR = RAIL_COL.inner, FR = RAIL_COL.front;
/** Cable-tie lances 3.4 × 14.2 (y ranges; drawn as open slots, the raised bridges are left out) and the slot for
 *  the middle Velcro strap, 3.4 × 20.5 (fig 10.1). */
const LANCES: [number, number][] = [[151.9, 166.1], [103.3, 117.6], [59.2, 73.6], [15, 29.4]];
const STRAP_SLOT: [number, number] = [128.2, 148.7];

/** Holes of a rail whose plate starts at yMin: the lances below it (the front rail's two lowest) are left out. */
function railHoles(r: typeof IR | typeof FR, yMin: number): P2[][] {
  const h: P2[][] = [lobedSlot(r.slot, LOBES, SLOT_NECK / 2)];
  for (const y of Object.values(P_HOLE_Y)) h.push(circ(r.p, y, 4.1));
  h.push(circ(r.sfx, SFX_Y, 4.2), circ(r.sfx, EAR_Y, 4));
  for (const [y0, y1] of LANCES) if (y0 > yMin + 1) h.push(slotPts(r.lance - 1.7, r.lance + 1.7, y0, y1));
  h.push(slotPts(r.lance - 1.7, r.lance + 1.7, STRAP_SLOT[0], STRAP_SLOT[1]));
  return h;
}

export function buildBay(): void {
  const g = new THREE.Group();
  g.name = 'bay';
  modG('frame').add(g);
  // Inner rail: x 269.4 (bend) … 296.6, narrowing to 292.2 below y 209 by a chamfer, an ear round the hole at
  // y 103; top y 271.5 (fig 10.1), bottom BAY_Y0.
  const inner: P2[] = [
    [269.4, BAY_Y0], [292.2, BAY_Y0], [292.2, 95.5], [297, 100.5], [297, 106], [292.2, 111], [292.2, 209.1],
    [296.6, 214.1], [296.6, 270.5], [295.6, 271.5], [269.4, 271.5],
  ];
  const ih = railHoles(IR, BAY_Y0);
  ih.push(circ(287, 237.5, 3.5), circ(286.9, 172.3, 3)); // two small holes, inner rail only (fig 10.1)
  plate(inner, ih, RAIL_Z, RAIL_T, g).name = 'bayRailInner';
  // Front rail: x 341 (346 below the chamfer) … 363, top y 271.5, bottom edge y 99.3 above the front I/O module,
  // an ear round the hole at y 103 (fig 10.1). Its front edge is behind a vertical edge drawn at x 361.3…362.8 in
  // fig 10.1; taken at 363 so the big lobe (to x 362.5) stays inside the plate. What lies further front (the
  // frame behind the front panel) is not modelled here.
  const front: P2[] = [
    [346, 111], [341, 106], [341, 100.5], [342.2, 99.3], [362, 99.3], [363, 100.3], [363, 271.5],
    [342.5, 271.5], [341, 270], [341, 214.1], [346, 209.1],
  ];
  plate(front, railHoles(FR, 99.3), RAIL_Z, RAIL_T, g).name = 'bayRailFront';
  // Slanted web from the tray plane to the inner rail, windows cut through, and its tie tabs.
  const steel = tint('accent', M(STEEL));
  steel.side = THREE.DoubleSide;
  const toS = (p: P2[]): P2[] => p.map(([x, y]) => [sOfX(x), y]);
  const web = new THREE.Mesh(webGeometry(toS(rpoly(WEB_OUT)), WEB_WIN.map((w) => toS(rpoly(w)))), steel);
  web.name = 'bayWeb';
  g.add(web);
  const [rx, rz, rnx, rnz] = PROF.at(sOfX(TAB.x0)), gx = rx + rnx * RAIL_T, gz = rz + rnz * RAIL_T; // root, glass face
  const al = Math.atan2(TAB.dz, TAB.x1 - TAB.x0), ua = (x: number) => (x - TAB.x0) / Math.cos(al);
  for (const [y0, y1] of TAB_Y) {
    const out: P2[] = [[0, y0 + 0.3], [ua(TAB.xc), y0 + 0.3], [ua(TAB.x1), y0 + 2.5], [ua(TAB.x1), y1 - 2.3], [ua(TAB.xc), y1 - 0.3], [0, y1 - 0.3]];
    const s = new THREE.Shape(out.map(([a, b]) => new THREE.Vector2(u(a), u(b))));
    s.holes.push(new THREE.Path(slotPts(ua(TAB.slot[0]), ua(TAB.slot[1]), y0 + 3.6, y1 - 3.6).map(([a, b]) => new THREE.Vector2(u(a), u(b)))));
    const tab = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: u(RAIL_T), bevelEnabled: false, curveSegments: 4 }), steel);
    tab.rotation.y = -al; // local x along the tab, local z (thickness) toward the glass side
    tab.position.set(u(gx + RAIL_T * Math.sin(al)) - 1.85, 0.15, u(gz - RAIL_T * Math.cos(al)) - 0.93);
    tab.name = 'bayWebTab';
    g.add(tab);
  }
  // Front I/O module bracket: rear wall x 341.9 and top y 88.5 (edge-on lines in fig 10.1, y 14…88.5,
  // x 341.9…366.5); z as the module in board.ts (IO_Z: 3.B.1, 3.A.4).
  const io = (x0: number, x1: number, y0: number, y1: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(u(x1 - x0), u(y1 - y0), u(IO_Z[1] - IO_Z[0])), tint('accent', M(STEEL)));
    m.position.set(u((x0 + x1) / 2) - 1.85, u((y0 + y1) / 2) + 0.15, u((IO_Z[0] + IO_Z[1]) / 2) - 0.93);
    m.name = 'bayIoBracket';
    g.add(m);
  };
  io(341.9, 342.9, 14, 89.5);
  io(341.9, 366.5, 88.5, 89.5);
}
