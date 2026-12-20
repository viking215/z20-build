// Fan builders. Rotation rule (Z20_PROJECT.md, section 13): the leading edge of a blade is on the intake
// side; spd > 0 for a normal fan taking air in from its local +z, and for a mirrored one from −z.
// Light Wings: the mounting posts are on the exhaust side (on the Reverse version, on the intake side).
import * as THREE from 'three';
import { scene, M, spins, rgbRings } from '../core/world';

const bladeShape = new THREE.Shape();
bladeShape.moveTo(0.16, 0.03);
bladeShape.quadraticCurveTo(0.55, 0.2, 0.93, 0.08);
bladeShape.quadraticCurveTo(1.0, 0.34, 0.8, 0.5);
bladeShape.quadraticCurveTo(0.46, 0.42, 0.13, 0.17);
bladeShape.lineTo(0.16, 0.03);
/** Flat blade for plain fans and the GPU fans: outline x 0.13…1.0, y 0.03…0.5, 0.05 thick (before scaling). */
export const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.05, bevelEnabled: false });
bladeGeo.computeBoundingBox();

/**
 * n flat blades (bladeGeo) about z, scaled sx × sy in the plane and sz in thickness, pitched by `tilt` (rad) at most.
 * The ring takes local z −span … 0: a blade is thinned to a third of the span at most, and the pitch is cut down
 * until the blade fits (a thin fan gets flatter blades), so nothing reaches past the face or the back of the fan.
 */
export function bladeRing(n: number, sx: number, sy: number, sz: number, tilt: number, span: number, mat: THREE.Material): THREE.Group {
  const bb = bladeGeo.boundingBox as THREE.Box3, d = bb.max.z, t = Math.min(sz * d, span / 3);
  const ext = (a: number) => sy * (bb.max.y - bb.min.y) * Math.sin(a) + t * Math.cos(a);
  let a = tilt;
  if (ext(a) > span) {
    let lo = 0, hi = tilt;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (ext(m) > span) hi = m;
      else lo = m;
    }
    a = lo;
  }
  const ring = new THREE.Group();
  ring.position.z = -(sy * bb.max.y * Math.sin(a) + t * Math.cos(a)); // leading edges at z = 0
  for (let j = 0; j < n; j++) {
    const pv = new THREE.Group();
    pv.rotation.z = (j * Math.PI * 2) / n;
    const b = new THREE.Mesh(bladeGeo, mat);
    b.scale.set(sx, sy, t / d);
    b.rotation.x = a;
    pv.add(b);
    ring.add(pv);
  }
  return ring;
}

function roundedSquare(h: number, c: number): THREE.Shape {
  const sh = new THREE.Shape();
  sh.moveTo(-h + c, -h); sh.lineTo(h - c, -h); sh.quadraticCurveTo(h, -h, h, -h + c); sh.lineTo(h, h - c);
  sh.quadraticCurveTo(h, h, h - c, h); sh.lineTo(-h + c, h); sh.quadraticCurveTo(-h, h, -h, h - c);
  sh.lineTo(-h, -h + c); sh.quadraticCurveTo(-h, -h, -h + c, -h);
  return sh;
}

interface BladeOpt { a0: number; a1: number; sweep: number; h0: number; h1: number; camber: number }

/** Curved, swept blade between radii r0 and r1. */
export function sweptBlade(r0: number, r1: number, o: BladeOpt): THREE.BufferGeometry {
  const nr = 16, nc = 9, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nr; i++) {
    const t = i / nr, r = r0 + (r1 - r0) * t, half = (o.a0 + (o.a1 - o.a0) * t) / 2, sw = o.sweep * Math.pow(t, 1.25), H = o.h0 + (o.h1 - o.h0) * t;
    for (let j = 0; j <= nc; j++) {
      const u = j / nc, th = sw + (u - 0.5) * 2 * half, z = (u - 0.5) * H + o.camber * (1 - Math.pow(2 * u - 1, 2)) * (0.4 + 0.6 * t);
      pos.push(r * Math.cos(th), r * Math.sin(th), z);
      uv.push(u, t);
    }
  }
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < nc; j++) {
      const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Ribbed bump texture for the Light Wings blades. */
const ribTex = (() => {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 64;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, 8, 64);
  for (let k = 0; k < 8; k++) {
    x.fillStyle = '#c8c8c8'; x.fillRect(0, k * 8, 8, 3);
    x.fillStyle = '#404040'; x.fillRect(0, k * 8 + 4, 8, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 5);
  return t;
})();

/** Mounting-hole pitch by frame size, mm (per spec: standard fan hole spacing); other sizes: size − 15 (assumption). */
const HOLE_PITCH: Record<number, number> = { 40: 32, 50: 40, 60: 50, 70: 60, 80: 71.5, 92: 82.5, 120: 105, 140: 124.5 };

/** Distance from a mounting hole at (p, p) to the outline of roundedSquare(hf, cf), three units. */
function bossRoom(hf: number, cf: number, p: number): number {
  let d = p <= hf - cf ? hf - p : Infinity;
  for (let i = 0; i <= 64; i++) {
    const t = i / 64, x = (1 - t) ** 2 * hf + 2 * t * (1 - t) * hf + t * t * (hf - cf), y = (1 - t) ** 2 * (hf - cf) + 2 * t * (1 - t) * hf + t * t * hf;
    d = Math.min(d, Math.hypot(x - p, y - p));
  }
  return d;
}

/** Frame depth, mm (per spec): be quiet! Light Wings 25, Jonsbo ZB 28. Frame lights and rubber pads stand PROUD mm
 *  off the frame faces (assumption). */
export const LW_T = 25, ZB_T = 28, PROUD = 0.15;
/** Half thickness over the lights / pads, mm: frame mid-plane to the outermost point (fanSet.ts hangs fans by it). */
export const LW_HALF = LW_T / 2 + PROUD, ZB_HALF = ZB_T / 2 + PROUD;

export interface FanOpt {
  style: 'lw' | 'plain';
  blades?: number;
  reverse?: boolean;
  /** Hub dot: blue intake / red exhaust. */
  sem?: 'in' | 'out';
  phase?: number;
  /** 'plain': depth of the fan behind its face (local z 0 … −depth), three units; default 0.1 (assumption). */
  depth?: number;
  /** 'plain': grille rings in the face (PSU fans; default) or an open rotor (graphics cards). */
  grille?: boolean;
  /** 'plain': the fan sits in a solid box (PSU block, card shroud): open the box face over the fan. */
  cut?: boolean;
}
export interface Fan { g: THREE.Group; bl: THREE.Group }

/**
 * Fan of radius r (three units). 'plain': grille + flat blades (PSU, generic GPUs) in a well of opt.depth behind the
 * face at z = 0 (the caller puts z = 0 on the housing face); 'lw': be quiet! Light Wings, frame 25 mm deep centred on z = 0.
 */
export function makeFan(r: number, opt: FanOpt): Fan {
  const g = new THREE.Group();
  g.userData.fanKind = opt.style;
  const size = 2 * r + 0.14, h = size / 2, T = LW_T / 100;
  const frC = opt.style === 'lw' ? 0x161616 : 0x2e2e2b;
  const blC = opt.style === 'lw' ? 0x1d1d1c : 0x4a4a46;
  if (opt.style === 'plain') {
    const D = opt.depth ?? 0.1, grille = opt.grille !== false;
    // The rotor starts behind the grille rings (or 0.5 mm under an open face), half a very shallow well at most;
    // the back 15 % of the depth holds the motor (assumption). So the rotor stays inside the well at any depth.
    const front = Math.min(grille ? 0.018 : 0.005, D * 0.5), span = D * 0.85 - front;
    // Well: seen from inside through the housing's opening (cut), or as the fan's own round shroud (no housing).
    const well = new THREE.Mesh(new THREE.CylinderGeometry(r, r, D, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x1c1c1b, roughness: 0.9, side: opt.cut ? THREE.BackSide : THREE.DoubleSide }));
    well.rotation.x = Math.PI / 2;
    well.position.z = -D / 2;
    g.add(well);
    const back = new THREE.Mesh(new THREE.CircleGeometry(r * 1.004, 40), M(0x262624)); // past the well's facets
    back.position.z = -D + 0.0005;
    g.add(back);
    if (grille)
      for (let k = 1; k <= 4; k++) {
        const gr = new THREE.Mesh(new THREE.TorusGeometry((r * k) / 4.3, 0.008, 6, 30), M(0x202020));
        gr.position.z = -0.0085; // front of the rings 0.05 mm under the face
        g.add(gr);
      }
    const blp = new THREE.Group();
    blp.position.z = -front;
    blp.userData.rotor = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.24, span, 24), M(0x2b2b29));
    hub.rotation.x = Math.PI / 2;
    hub.position.z = -span / 2;
    blp.add(hub);
    blp.add(bladeRing(opt.blades || 9, r * 0.9, r * 0.9, 0.4, 0.45, span, M(blC)));
    g.add(blp);
    if (opt.cut) {
      // Opening in the housing face: an invisible disc drawn after the fan and before everything else writes the
      // face's depth over the well, so the housing box is not drawn there (fan: renderOrder −2, disc −1, rest 0).
      g.traverse((o) => (o.renderOrder = -2));
      const p = new THREE.Mesh(new THREE.CircleGeometry(r * 0.996, 40), new THREE.MeshBasicMaterial({ colorWrite: false })); // inside the well's facets
      p.position.z = 0.001; // 0.1 mm out, so the face itself loses the depth test
      p.renderOrder = -1;
      p.userData.punch = true;
      g.add(p);
    }
    scene.add(g);
    return { g, bl: blp };
  }
  // Frame: the bevel is taken out of the outline and the depth, so the frame is size × size × T as specified.
  // Opening 0.93 of the half size, but at least 0.5 mm of face left at the edge middles (a 40–50 mm frame keeps its
  // opening); corner radius 10 mm, smaller on a small frame or round a mounting hole near the corner (assumptions).
  const S = Math.round(size * 1000) / 10, p = (HOLE_PITCH[S] ?? S - 15) / 200, bv = 0.008;
  const hole = Math.min(h * 0.93, h - 2 * bv - 0.005), c = Math.min(0.1, h * 0.2, 1.5 * (h - p));
  const shp = roundedSquare(h - bv, c - bv);
  const hp = new THREE.Path();
  hp.absarc(0, 0, hole + bv, 0, Math.PI * 2, true);
  shp.holes.push(hp);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: T - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 40 }), M(frC));
  frame.position.z = -T / 2 + bv;
  g.userData.frame = frame;
  g.add(frame);
  // Mounting holes at the spec pitch: rubber pads (5.2 mm radius) and 4.4 mm screw holes (assumptions), both cut down
  // to keep 0.3 mm of face round them, clear of the opening and the frame's edge.
  const padR = Math.min(0.052, Math.min(bossRoom(h - bv, c - bv, p), p * Math.SQRT2 - hole - bv) - 0.003), rodR = Math.min(0.022, padR - 0.003);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((q) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(rodR, rodR, T - 0.002, 10), M(0x050505));
    hl.rotation.x = Math.PI / 2;
    hl.position.set(q[0] * p, q[1] * p, 0);
    hl.userData.part = 'rod';
    g.add(hl);
  });
  for (let a2 = 0; a2 < 4; a2++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(hole * 0.95, 0.03, 0.03), M(frC));
    sp.rotation.z = Math.PI / 4 + (a2 * Math.PI) / 2;
    sp.position.set(Math.cos(Math.PI / 4 + (a2 * Math.PI) / 2) * hole * 0.5, Math.sin(Math.PI / 4 + (a2 * Math.PI) / 2) * hole * 0.5, -T / 2 + 0.02);
    g.add(sp);
  }
  const blMat = new THREE.MeshStandardMaterial({ color: 0x121213, roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide, bumpMap: ribTex, bumpScale: 0.004 });
  const bl = new THREE.Group();
  bl.userData.rotor = true;
  const n = opt.blades || 7, step = (Math.PI * 2) / n;
  const lwg = sweptBlade(hole * 0.3, hole * 0.935, { a0: 0.98, a1: 0.6, sweep: 0.82, h0: 0.2, h1: 0.15, camber: 0.03 });
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(lwg, blMat);
    b.rotation.z = i * step;
    bl.add(b);
  }
  if (opt.reverse) bl.scale.x = -1;
  g.add(bl);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(hole * 0.3, hole * 0.31, T * 0.86, 36), new THREE.MeshStandardMaterial({ color: 0x101011, roughness: 0.45, metalness: 0.2 }));
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(hole * 0.2, 20), M(0x2a2a28));
  badge.position.z = T * 0.437;
  g.add(badge);
  if (opt.sem) {
    const hc = new THREE.Mesh(new THREE.CylinderGeometry(hole * 0.08, hole * 0.08, 0.02, 12), M(opt.sem === 'in' ? 0x378add : 0xd85a30));
    hc.rotation.x = Math.PI / 2;
    hc.position.z = T * 0.44;
    g.add(hc);
  }
  const band = (ri: number, ro: number, z: number, op: number, dh: number) => {
    const mt = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: op < 1, opacity: op, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(ri, ro, 64), mt);
    m.position.z = z;
    g.add(m);
    rgbRings.push({ mat: mt, phase: opt.phase || 0, dh });
  };
  // Light Wings: ARGB rings on both faces, inner lip, rubber pads; 0.15 mm proud of the frame faces at most. The lip
  // is 2 mm, narrower on a small fan so it stays 0.2 mm outside the blade tips (hole · 0.935); the rings stay outside
  // the tips too, the rear one at least 1 mm wide on a small frame (assumptions).
  const lipW = Math.min(0.02, hole * 0.065 - 0.002), tip = hole * 0.935;
  band(Math.max(hole - lipW - 0.002, tip + 0.001), h - 0.012, T / 2 + PROUD / 100, 1, 0);
  band(hole - 0.008, Math.max(h - 0.03, hole + 0.002), -T / 2 - PROUD / 100, 0.9, 0.03);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(hole - lipW, hole, 0.05, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x0e0e0f, roughness: 0.6, side: THREE.DoubleSide }));
  lip.rotation.x = Math.PI / 2;
  lip.position.z = T / 2 - 0.026;
  g.add(lip);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((q) => {
    [1, -1].forEach((s) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(padR, padR, 0.012, 20), M(0x262627));
      pad.rotation.x = Math.PI / 2;
      pad.position.set(q[0] * p, q[1] * p, s * (T / 2 + PROUD / 100 - 0.006));
      pad.userData.part = 'pad';
      g.add(pad);
    });
  });
  scene.add(g);
  return { g, bl };
}

export interface ZBOpt {
  reverse?: boolean;
  sem?: 'in' | 'out';
  spd?: number;
  phase?: number;
}

/**
 * Jonsbo ZB: n rotors in one frame of width W (three units). The hub end is an "infinity mirror":
 * stepped rings inside the hub with real depth (parallax when the camera moves).
 */
export function makeZB(n: number, W: number, opt: ZBOpt): THREE.Group {
  const g = new THREE.Group(), P = 1.21, L = n > 1 ? n * P : W, T = ZB_T / 100, R = W * 0.455, c = 0.07;
  function rrs<S extends THREE.Path>(s: S, x0: number, y0: number, x1: number, y1: number, r: number): S {
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r);
    s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
    s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    return s;
  }
  const shape = (x0: number, y0: number, x1: number, y1: number, r: number) => rrs(new THREE.Shape(), x0, y0, x1, y1, r);
  const path = (x0: number, y0: number, x1: number, y1: number, r: number) => rrs(new THREE.Path(), x0, y0, x1, y1, r);

  // Frame L × W × T: the bevel is taken out of the outline and the depth. The holes keep the R contour, so their
  // walls (R − bevel) stay inside the channel walls' outer faces at R (no coplanar faces).
  const bv = 0.006, sh = shape(-L / 2 + bv, -W / 2 + bv, L / 2 - bv, W / 2 - bv, c - bv);
  for (let i = 0; i < n; i++) {
    const cx0 = (i - (n - 1) / 2) * P;
    sh.holes.push(path(cx0 - R, -R, cx0 + R, R, R * 0.62));
  }
  const fr = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sh, { depth: T - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 24 }),
    new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.75, metalness: 0.1 }),
  );
  fr.position.z = -T / 2 + bv;
  g.userData.fanKind = 'zb';
  g.userData.frame = fr;
  g.add(fr);
  const bm = new THREE.MeshStandardMaterial({ color: 0xf0f1f6, roughness: 0.45, transparent: true, opacity: 0.62, side: THREE.DoubleSide, emissive: 0xb9b6d8, emissiveIntensity: 0.4 });
  const glow = (mesh: THREE.Mesh, dh: number, s: number, l: number) => {
    rgbRings.push({ mat: mesh.material as THREE.MeshBasicMaterial, phase: opt.phase || 0.1, dh, s, l });
    g.add(mesh);
    return mesh;
  };
  const BM = (op?: number) =>
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: op !== undefined, opacity: op === undefined ? 1 : op, side: THREE.DoubleSide, depthWrite: op === undefined });
  const hr = R * 0.4, hh = T; // hub flush with the frame faces
  const bg = sweptBlade(hr * 0.96, R * 0.94, { a0: 0.86, a1: 0.6, sweep: 0.55, h0: 0.17, h1: 0.09, camber: 0.018 });
  for (let k = 0; k < n; k++) {
    const cx = (k - (n - 1) / 2) * P;
    const wsh = shape(cx - R, -R, cx + R, R, R * 0.62);
    wsh.holes.push(path(cx - R + 0.014, -R + 0.014, cx + R - 0.014, R - 0.014, R * 0.6));
    const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wsh, { depth: T * 0.94, bevelEnabled: false, curveSegments: 24 }), BM(0.5));
    wall.position.z = -T * 0.47;
    glow(wall, 0.01, 0.28, 0.84);
    const bl = new THREE.Group();
    bl.position.x = cx;
    bl.userData.R = R * 0.94;
    bl.userData.rotor = true;
    for (let j = 0; j < 7; j++) {
      const b = new THREE.Mesh(bg, bm);
      b.rotation.z = (j * Math.PI * 2) / 7;
      bl.add(b);
    }
    if (opt.reverse) bl.scale.x = -1;
    g.add(bl);
    spins.push({ bl, spd: opt.spd || -4.5 });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, hh, 40, 1, true), BM());
    hub.rotation.x = Math.PI / 2;
    hub.position.x = cx;
    glow(hub, 0, 0.3, 0.88);
    [1, -1].forEach((s) => {
      const z = (s * hh) / 2, D = 0.115, ri = hr * 0.8, DK = 0x070818;
      const top = new THREE.Mesh(new THREE.RingGeometry(hr * 0.88, hr, 48), BM());
      top.position.set(cx, 0, z);
      glow(top, 0, 0.3, 0.88);
      const rim = new THREE.Mesh(new THREE.RingGeometry(ri * 0.98, hr * 0.885, 48), new THREE.MeshBasicMaterial({ color: 0x0a0a0e, side: THREE.DoubleSide }));
      rim.position.set(cx, 0, z + s * 0.001);
      g.add(rim);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, D, 40, 1, true), new THREE.MeshBasicMaterial({ color: DK, side: THREE.DoubleSide }));
      tube.rotation.x = Math.PI / 2;
      tube.position.set(cx, 0, z - (s * D) / 2);
      g.add(tube);
      const fl = new THREE.Mesh(new THREE.CircleGeometry(ri, 40), BM());
      fl.position.set(cx, 0, z - s * D);
      glow(fl, -0.035, 0.55, 0.5);
      for (let m = 0; m < 6; m++) {
        const ro = ri * 0.985 * Math.pow(0.86, m), rn = ri * 0.985 * Math.pow(0.86, m + 1), w = hr * 0.055 * Math.pow(0.9, m), zz = z - s * (0.004 + (m * D) / 6.3);
        const rg = new THREE.Mesh(new THREE.RingGeometry(ro - w, ro, 48), BM());
        rg.position.set(cx, 0, zz);
        glow(rg, -0.006 * m, 0.28 + 0.05 * m, 0.92 - 0.07 * m);
        const st = new THREE.Mesh(new THREE.RingGeometry(rn - 0.002, ro - w, 48), new THREE.MeshBasicMaterial({ color: DK, side: THREE.DoubleSide }));
        st.position.set(cx, 0, zz);
        g.add(st);
      }
      if (opt.sem) {
        const hc = new THREE.Mesh(new THREE.CircleGeometry(hr * 0.12, 14), new THREE.MeshBasicMaterial({ color: opt.sem === 'in' ? 0x378add : 0xd85a30, side: THREE.DoubleSide }));
        hc.position.set(cx, 0, z - s * (D - 0.003));
        g.add(hc);
      }
    });
  }
  // Frame outline light on both faces.
  [1, -1].forEach((s) => {
    const o = shape(-L / 2 + 0.03, -W / 2 + 0.03, L / 2 - 0.03, W / 2 - 0.03, c * 0.8);
    o.holes.push(path(-L / 2 + 0.045, -W / 2 + 0.045, L / 2 - 0.045, W / 2 - 0.045, c * 0.65));
    const ln = new THREE.Mesh(new THREE.ShapeGeometry(o, 10), BM());
    ln.position.z = s * (T / 2 + PROUD / 100);
    glow(ln, 0.01, 0.3, 0.9);
  });
  // Side light strips (texture with nested rounded rectangles).
  function sideTex(w: number): THREE.CanvasTexture {
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * 300);
    cv.height = Math.round(T * 300);
    const x = cv.getContext('2d') as CanvasRenderingContext2D;
    x.fillStyle = '#07080c';
    x.fillRect(0, 0, cv.width, cv.height);
    [[4, 1, 2.6], [11, 0.55, 2.0], [17, 0.32, 1.6], [22, 0.18, 1.3]].forEach((q) => {
      const m = q[0], h = cv.height, r = Math.max(2, (h - 2 * m) * 0.32);
      x.strokeStyle = 'rgba(255,255,255,' + q[1] + ')';
      x.lineWidth = q[2];
      x.beginPath();
      x.moveTo(m + r, m); x.lineTo(cv.width - m - r, m); x.quadraticCurveTo(cv.width - m, m, cv.width - m, m + r);
      x.lineTo(cv.width - m, h - m - r); x.quadraticCurveTo(cv.width - m, h - m, cv.width - m - r, h - m);
      x.lineTo(m + r, h - m); x.quadraticCurveTo(m, h - m, m, h - m - r); x.lineTo(m, m + r); x.quadraticCurveTo(m, m, m + r, m);
      x.stroke();
    });
    const t = new THREE.CanvasTexture(cv);
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }
  const tL = sideTex(L), tW = sideTex(W);
  [1, -1].forEach((s) => {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.04, T - 0.02), new THREE.MeshBasicMaterial({ map: tL, side: THREE.DoubleSide }));
    a.rotation.x = Math.PI / 2;
    a.position.set(0, s * (W / 2 + PROUD / 100), 0);
    glow(a, 0.02, 0.3, 0.88);
    const b2 = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, T - 0.02), new THREE.MeshBasicMaterial({ map: tW, side: THREE.DoubleSide }));
    b2.rotation.z = Math.PI / 2;
    b2.rotation.y = Math.PI / 2;
    b2.position.set(s * (L / 2 + PROUD / 100), 0, 0);
    g.add(b2);
    rgbRings.push({ mat: b2.material, phase: opt.phase || 0.1, dh: 0.02, s: 0.3, l: 0.88 });
  });
  scene.add(g);
  return g;
}
