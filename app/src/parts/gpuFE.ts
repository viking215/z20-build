// RTX 5070 Founders Edition, 242 × 112 × 40 (NVIDIA), built in its own local frame. gpu.ts places and scales
// it to the card box, so the same model serves the 5080 / 5090 FE (304 × 137). No brand lettering.
import * as THREE from 'three';
import { M, spins } from '../core/world';
import { bladeRing } from './fans';

/** 12V-2x6 socket face over the card box's top edge, mm (assumption): gpu.ts seats the socket and puts the plug there. */
export const SOCK_FACE = 1.8;

export function buildGpuFE(parent: THREE.Group): THREE.Group {
  const fe = new THREE.Group();
  parent.add(fe);
  const GM = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.25 });
  const gun = GM(0x4d4f54);
  const fb = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    fe.add(m);
    return m;
  };
  const rrect = (w: number, d: number, r: number) => {
    const x = w / 2, y = d / 2, q = new THREE.Shape();
    q.moveTo(-x + r, -y); q.lineTo(x - r, -y); q.quadraticCurveTo(x, -y, x, -y + r); q.lineTo(x, y - r);
    q.quadraticCurveTo(x, y, x - r, y); q.lineTo(-x + r, y); q.quadraticCurveTo(-x, y, -x, y - r);
    q.lineTo(-x, -y + r); q.quadraticCurveTo(-x, -y, -x + r, -y);
    return q;
  };
  const flat = (shape: THREE.Shape, depth: number, y: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    fe.add(m);
    return m;
  };
  // Fan windows in the shroud plates.
  const win = (k: number) => {
    const p = new THREE.Path(), a = 0.07, b = 0.4, c = 1.13, w = 0.48, r = 0.12;
    p.moveTo(k * a, 0); p.lineTo(k * b, w); p.lineTo(k * (c - r), w); p.quadraticCurveTo(k * c, w, k * c, w - r);
    p.lineTo(k * c, -w + r); p.quadraticCurveTo(k * c, -w, k * (c - r), -w); p.lineTo(k * b, -w); p.lineTo(k * a, 0);
    return p;
  };
  // Fin stack.
  const sc = document.createElement('canvas');
  sc.width = 16;
  sc.height = 4;
  const sx = sc.getContext('2d') as CanvasRenderingContext2D;
  sx.fillStyle = '#070707'; sx.fillRect(0, 0, 16, 4);
  sx.fillStyle = '#303032'; sx.fillRect(0, 0, 5, 4);
  const st = new THREE.CanvasTexture(sc);
  st.wrapS = st.wrapT = THREE.RepeatWrapping;
  st.repeat.set(72, 1);
  const core = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.3, 1.04), new THREE.MeshStandardMaterial({ map: st, roughness: 0.85, metalness: 0.1 }));
  core.position.y = 0.02;
  fe.add(core);
  const ring = rrect(2.42, 1.12, 0.12);
  ring.holes.push(rrect(2.36, 1.06, 0.09));
  flat(ring, 0.4, -0.2, gun);
  [[-0.2], [0.17]].forEach((y) => {
    const pl = rrect(2.42, 1.12, 0.12);
    pl.holes.push(win(1));
    pl.holes.push(win(-1));
    flat(pl, 0.03, y[0], gun);
  });
  // Fans: face flush with the bottom plate (y −0.2), the whole rotor in the 7 mm between that face and the fin
  // stack (core from y −0.13, model): blades from 0.4 to 6.4 mm deep, pitch cut down to fit (bladeRing).
  const gpuFan = (x: number, spd: number) => {
    const g = new THREE.Group();
    g.position.set(x, -0.2, 0);
    g.rotation.x = Math.PI / 2;
    g.userData.fan = true;
    fe.add(g);
    const sp = new THREE.Group();
    sp.userData.rotor = true;
    g.add(sp);
    const bm = new THREE.MeshStandardMaterial({ color: 0x5a5d63, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });
    const bl = bladeRing(7, 0.44, 0.52, 0.3, 0.35, 0.06, bm);
    bl.position.z -= 0.004;
    sp.add(bl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.014, 8, 48), bm);
    rim.position.z = -0.019;
    sp.add(rim);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.05, 28), GM(0x3c3e43));
    hb.rotation.x = Math.PI / 2;
    hb.position.z = -0.03;
    sp.add(hb);
    const cp = new THREE.Mesh(new THREE.CircleGeometry(0.15, 28), GM(0x6c6f76));
    cp.position.z = -0.0045;
    sp.add(cp);
    const cp2 = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.075, 28), GM(0x494b50));
    cp2.position.z = -0.004;
    sp.add(cp2);
    spins.push({ bl: sp, spd });
  };
  gpuFan(-0.65, 6);
  gpuFan(0.65, 6);
  const tri = new THREE.Shape();
  tri.moveTo(0, -0.045); tri.lineTo(-0.345, -0.5); tri.lineTo(0.345, -0.5); tri.lineTo(0, -0.045);
  flat(tri, 0.004, -0.204, M(0x1c1d1f));
  const lgc = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.042, 24), GM(0x8d5a5a));
  lgc.rotation.x = Math.PI / 2;
  lgc.position.set(0, -0.2015, -0.02);
  fe.add(lgc);
  // Edge: dark band, slots, 12V-2x6 socket.
  fb(0.84, 0.31, 0.006, M(0x232426), -0.03, 0, 0.562);
  [0.04, -0.04].forEach((y) => fb(0.5, 0.022, 0.004, M(0x030303), -0.17, y, 0.566));
  fe.add(socket12v());
  // The bracket is drawn with the slots (chassis/rear.ts cardBracket): it sits inside the rear wall.
  // Gold strip and the other edge.
  fb(0.92, 0.012, 0.09, GM(0xc8a43a), -0.22, 0.15, -0.6);
  fb(0.89, 0.31, 0.006, M(0x232426), 0.035, 0, -0.562);
  [-0.045, 0.025].forEach((y) => fb(0.78, 0.022, 0.004, M(0x030303), 0.055, y, -0.566));
  fb(0.07, 0.31, 0.012, M(0x2c2d30), 0.34, 0, -0.566);
  return fe;
}

/**
 * 12V-2x6 socket on the edge (on the band's face, x 0.27 of the 5070 FE model), kept at its real size by gpu.ts.
 * Pin face per spec, from the plug it takes (Molex 219114 12V-2x6 housing, drawing 2191140001-SD): 2 × 6 power
 * cavities 2.40 mm at 3.00 mm pitch, rows 3.00 mm apart, 4 sideband pins 0.75 mm at 2.00 mm pitch, 3.95 mm from the
 * power row. Outline: the plug's 11.63 × 20.85 mm plus a 0.3 mm shroud wall round it, 12.23 × 21.45 (assumption:
 * the header's own drawing, Molex 219116, was not at hand). On the 50-series FE the socket stands vertical: the long
 * side across the card's thickness. Sideband row towards the bracket; plate 2 mm deep, its face SOCK_FACE over the
 * card box (assumptions). The group's origin is the face.
 */
function socket12v(): THREE.Group {
  const W = 11.63, H = 20.85, wall = 0.3, k = 10; // mm, px per mm
  const s = new THREE.Group();
  s.position.set(0.27, 0, 0.56 + SOCK_FACE / 100); // unscaled; gpu.ts redoes z for the card's scale
  s.userData.realSize = true;
  const plate = new THREE.Mesh(new THREE.BoxGeometry((W + 2 * wall) / 100, (H + 2 * wall) / 100, 0.02), M(0x0a0a0a));
  plate.position.z = -0.01;
  s.add(plate);
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * k);
  cv.height = Math.round(H * k);
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#0a0a0a';
  g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#34353a';
  // Pattern centred on the face: power columns at c ± 1.5, sideband column 3.95 beyond the one at c − 1.5.
  const c = W / 2 + (1.5 + 3.95 + 0.375 - (1.5 + 1.2)) / 2;
  const sq = (cx: number, cy: number, a: number) => g.fillRect((cx - a / 2) * k, (cy - a / 2) * k, a * k, a * k);
  for (const dx of [-1.5, 1.5]) for (let i = 0; i < 6; i++) sq(c + dx, H / 2 + (i - 2.5) * 3, 2.4);
  for (let i = 0; i < 4; i++) sq(c - 1.5 - 3.95, H / 2 + (i - 1.5) * 2, 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W / 100, H / 100), new THREE.MeshBasicMaterial({ map: t }));
  face.position.z = 0.001; // 0.1 mm over the plate: no depth fighting from afar
  s.add(face);
  return s;
}
