// Case: perforated wrap-around shell, right mesh panel, glass, handle, rear wall, feet.
import * as THREE from 'three';
import { scene, renderer, modG, M, V, canvas2d, tint, tintTex } from '../core/world';
import { REAR_GRILLE, buildRear } from './chassis/rear';
import { PANEL_STUDS, STUD, PIN } from './chassis/tray';
import { REAR_WALL, GLASS_T, GLASS_STUD } from '../rules/wall';
import { FRAME_Z1, SHELL_END } from '../rules/glassFrame';
import { FLOOR_SQ, floorCol, floorRow, FLOOR_GRID, FLOOR_SLOTS, SLOT_W, KEY_X, KEY_Z, FLOOR_HOLES, TIE_X, FLOOR_SCREWS, CORNER_SLITS, FEET, FOOT_D } from '../rules/floor';

/** Glass thickness in scene units. */
const GT = GLASS_T / 100;

export const caseG = new THREE.Group();
/** Dust filters (one checkbox; each hangs on its own panel's group). */
export const filters: THREE.Mesh[] = [];

export function buildShell(): void {
  // Invisible bounding shell and its edges (kept hidden, as in the original model).
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 2.95, 1.86),
    new THREE.MeshStandardMaterial({ color: 0x9a988f, transparent: true, opacity: 0.06, roughness: 1, metalness: 0, depthWrite: false }),
  );
  shell.position.set(0, 1.625, 0);
  scene.add(shell);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x73726c });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry), edgeMat);
  edges.position.copy(shell.position);
  scene.add(edges);
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const setEdge = () => edgeMat.color.set(mq.matches ? 0xb4b2a9 : 0x73726c);
  if (mq.addEventListener) mq.addEventListener('change', setEdge);
  setEdge();
  shell.visible = false;
  edges.visible = false;
  scene.add(caseG);

  const X0 = -1.85, X1 = 1.85, Y0 = 0.15, Y1 = 3.1, Z = 0.93, R = 0.08, PX = 3, COL = '#2b2c2f';
  const Wmm = 2 * Z * 100;

  function mkTex(c: HTMLCanvasElement): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  function steel(t: THREE.Texture): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.15 });
  }
  // Front panel as drawn on the manual's cover (rectified): 17 × 21 square holes 7.9 mm on a 9.43 mm grid,
  // columns z 167.6…16.7, rows y 271.6…83.0, the bottom six rows thinned out; I/O column at z 16.7.
  const FRONT_ROWS: string[] = [];
  for (let q = 0; q < 15; q++) FRONT_ROWS.push('#################');
  FRONT_ROWS.push('#####.###########', '###.####.#.###...', '##.###.##........', '.###.#..#..#.....', '##.#..#..........', '.#...#...........');
  function frontPanel(ctx: CanvasRenderingContext2D, s0: number): void {
    const cy = (y: number) => s0 + (295 - R * 100 - y); // canvas y (mm) of case height y on the front flat
    cut(ctx, () => {
      FRONT_ROWS.forEach((r, j) => {
        for (let i = 0; i < 17; i++) if (r[i] === '#') rrPath(ctx, 167.6 - 9.43 * i, cy(271.6 - 9.43 * j), 7.9, 7.9, 1);
      });
    });
    const P = (v: number) => v * PX, cx = 16.7;
    ctx.fillStyle = '#6a6d73'; ctx.beginPath(); ctx.arc(P(cx), P(cy(80.4)), P(6), 0, 7); ctx.fill();
    ctx.fillStyle = '#3a3c40'; ctx.beginPath(); ctx.arc(P(cx), P(cy(80.4)), P(4.6), 0, 7); ctx.fill();
    ctx.fillStyle = '#5a5d62'; ctx.fillRect(P(cx - 3.65), P(cy(58.6) - 7.15), P(7.3), P(14.3));
    ctx.fillStyle = '#08080a'; ctx.fillRect(P(cx - 2.85), P(cy(58.6) - 6.35), P(5.7), P(12.7));
    ctx.fillStyle = '#d8d8d8'; ctx.fillRect(P(cx - 0.2), P(cy(58.6) - 5.2), P(1.8), P(10.4));
    ctx.fillStyle = '#5a5d62'; ctx.beginPath(); ctx.arc(P(cx), P(cy(42.6)), P(3.4), 0, 7); ctx.fill();
    ctx.fillStyle = '#08080a'; ctx.beginPath(); ctx.arc(P(cx), P(cy(42.6)), P(1.9), 0, 7); ctx.fill();
    ctx.fillStyle = '#5a5d62'; ctx.fillRect(P(cx - 2.35), P(cy(28.6) - 5.15), P(4.7), P(10.3));
    ctx.fillStyle = '#08080a'; ctx.fillRect(P(cx - 1.4), P(cy(28.6) - 4.2), P(2.8), P(8.4));
  }
  /** Six vent slots round the front-top R8 corner (cover, rectified): 20.5 mm along z, pitch 29 mm. */
  const TOP_SLITS = [164.2, 135.2, 106.2, 77.2, 48.2, 19.2];
  /** Top panel: the full TOP_COLS × TOP_ROWS grid of square holes (canvas y = s0 + x − 8 on the top flat). */
  function topPanel(ctx: CanvasRenderingContext2D, s0: number): void {
    const cy = (x: number) => s0 + (x - R * 100);
    cut(ctx, () => {
      for (let i = 0; i < TOP_COLS; i++)
        for (let j = 0; j < TOP_ROWS; j++) rrPath(ctx, topZ(j), cy(topX(i)), TOP_SQ, TOP_SQ, 1);
    });
  }

  // Shapes cut out of a texture (canvas units are mm × PX).
  function cut(ctx: CanvasRenderingContext2D, draw: () => void): void {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    draw();
    ctx.fill();
    ctx.restore();
  }
  /** Rounded rectangle path by its centre and size in mm. */
  function rrPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, r: number): void {
    const x0 = (cx - w / 2) * PX, y0 = (cy - h / 2) * PX, x1 = (cx + w / 2) * PX, y1 = (cy + h / 2) * PX, q = Math.min(r, w / 2, h / 2) * PX;
    ctx.moveTo(x0 + q, y0);
    ctx.arcTo(x1, y0, x1, y1, q); ctx.arcTo(x1, y1, x0, y1, q); ctx.arcTo(x0, y1, x0, y0, q); ctx.arcTo(x0, y0, x1, y0, q);
    ctx.closePath();
  }
  function circPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, d: number): void {
    ctx.moveTo((cx + d / 2) * PX, cy * PX);
    ctx.arc(cx * PX, cy * PX, (d / 2) * PX, 0, Math.PI * 2);
  }
  /** Floor as drawn in the manual's bottom view (rules/floor.ts). Canvas x = z, canvas y = sb + (362 − x). */
  function floorPanel(ctx: CanvasRenderingContext2D, sb: number): void {
    const cy = (x: number) => sb + (370 - R * 100 - x);
    cut(ctx, () => {
      FLOOR_GRID.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) if (row[i] === '#') rrPath(ctx, floorRow(j), cy(floorCol(i)), FLOOR_SQ, FLOOR_SQ, 1.2);
      });
      for (const [x, z, len] of FLOOR_SLOTS) rrPath(ctx, z, cy(x), SLOT_W, len, SLOT_W / 2);
      for (const [x, z] of KEY_X) { circPath(ctx, z, cy(x + 3.95), 8.8); rrPath(ctx, z, cy(x - 2.2), 4.4, 12.3, 2.2); }
      for (const [x, z] of KEY_Z) { circPath(ctx, z - 3.95, cy(x), 8.8); rrPath(ctx, z + 2.2, cy(x), 12.3, 4.4, 2.2); }
      for (const [x, z, d] of FLOOR_HOLES) circPath(ctx, z, cy(x), d);
      for (const x of TIE_X) for (const z of [33.7, 38.7]) rrPath(ctx, z, cy(x), 1.9, 18.2, 0.9);
      // Vent slits on the front-bottom corner, ~45° round the R8 arc.
      for (const z of CORNER_SLITS) rrPath(ctx, z, sb - (Math.PI * R * 100) / 4, 15.5, 2.6, 1.3);
    });
    ctx.fillStyle = '#8d9096';
    for (const [x, z] of FLOOR_SCREWS) { ctx.beginPath(); circPath(ctx, z, cy(x), 6); ctx.fill(); }
  }

  // Wrap-around strip: top, rounded corners, front, bottom.
  const flatTop = (X1 - X0 - 2 * R) * 100, arc = (Math.PI * R / 2) * 100, flatFront = (Y1 - Y0 - 2 * R) * 100;
  const total = flatTop * 2 + arc * 4 + flatFront;
  const c = document.createElement('canvas');
  c.width = Math.round(Wmm * PX);
  c.height = Math.round(total * PX);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = COL;
  g.fillRect(0, 0, c.width, c.height);
  let s0 = 0;
  [null, flatTop, null, flatFront, null, flatTop, null].forEach((len, k) => {
    // Rear-top R8 corner: the same six slits as the front (figs 8.B.1, 1.4.1, 1.2 rectified on the arc: same z ±2 mm).
    if (k === 0) cut(g, () => { for (const z of TOP_SLITS) rrPath(g, z, arc / 2, 20.5, 3, 1.5); });
    if (len === null) { s0 += arc; return; }
    if (k === 3) {
      frontPanel(g, s0);
      cut(g, () => { for (const z of TOP_SLITS) rrPath(g, z, s0 - arc / 2, 20.5, 3, 1.5); });
      s0 += len;
      return;
    }
    if (k === 5) { floorPanel(g, s0); s0 += len; return; }
    topPanel(g, s0);
    s0 += len;
  });
  const tex = tintTex('body', c, mkTex(c));
  // Glass-side edge: out to the glass's inner face along the top, the front and round the front-bottom corner as far
  // as SHELL_END; from there along the bottom and round the rear-bottom corner it lies in the glass frame's plane
  // (rules/glassFrame.ts RIM_Y: the rim is the floor's edge turned up, one face with it).
  const xEnd = SHELL_END / 100 - 1.85, LOW = 3 * 10 + 4, zLow = FRAME_Z1 / 100 - 0.93;
  const zG = (i: number) => (i >= LOW ? zLow : Z - GT), uG = (i: number) => 1 - (Z - zG(i)) * 100 / Wmm;
  function prof(o: number): number[][] {
    const p: number[][] = [], xc = X1 - R, xr = X0 + R, n = 10;
    let i: number, a: number;
    for (i = 0; i <= n; i++) { a = Math.PI - (Math.PI / 2) * i / n; p.push([xr + (R - o) * Math.cos(a), Y1 - R + (R - o) * Math.sin(a)]); }
    p.push([xc, Y1 - o]);
    for (i = 1; i <= n; i++) { a = (Math.PI / 2) * (1 - i / n); p.push([xc + (R - o) * Math.cos(a), Y1 - R + (R - o) * Math.sin(a)]); }
    p.push([X1 - o, Y0 + R]);
    for (i = 1; i <= n; i++) { a = (-Math.PI / 2) * i / n; p.push([xc + (R - o) * Math.cos(a), Y0 + R + (R - o) * Math.sin(a)]); }
    p.push([xEnd, Y0 + o], [xEnd, Y0 + o]); // the front panel's strip ends here (twice: the glass-side edge steps, LOW)
    p.push([xr, Y0 + o]);
    for (i = 1; i <= n; i++) { a = -Math.PI / 2 - (Math.PI / 2) * i / n; p.push([xr + (R - o) * Math.cos(a), Y0 + R + (R - o) * Math.sin(a)]); }
    return p;
  }
  const outer = prof(0), vs = [0];
  for (let i = 1; i < outer.length; i++) vs.push(vs[i - 1] + Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]));
  function strip(o: number): void {
    const p = prof(o), pos: number[] = [], uv: number[] = [], idx: number[] = [], L = vs[vs.length - 1];
    for (let i = 0; i < p.length; i++) {
      pos.push(p[i][0], p[i][1], -Z + 0.01, p[i][0], p[i][1], zG(i));
      uv.push(1 / Wmm, 1 - vs[i] / L, uG(i), 1 - vs[i] / L);
      if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
    }
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    ge.setIndex(idx);
    ge.computeVertexNormals();
    caseG.add(new THREE.Mesh(ge, steel(tex)));
  }
  strip(0);
  strip(0.02);
  // Sheet edges: close the 2 mm wall between the outer and inner strips along the mesh-side and glass-side edges and
  // at the two ends by the rear wall (solid steel in the case colour, no perforation).
  {
    const po = prof(0), pn = prof(0.02), cp: number[] = [], ci: number[] = [];
    const quad = (q: number[][]) => {
      const n = cp.length / 3;
      for (const v of q) cp.push(v[0], v[1], v[2]);
      ci.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const zm = -Z + 0.01;
    for (const zf of [() => zm, zG])
      for (let i = 1; i < po.length; i++) {
        if (i === LOW) continue; // the step at SHELL_END: no length
        const z = zf(i), q = [[po[i - 1][0], po[i - 1][1], z], [po[i][0], po[i][1], z], [pn[i][0], pn[i][1], z], [pn[i - 1][0], pn[i - 1][1], z]];
        quad(zf === zG ? q.reverse() : q); // each edge's normal out of the sheet: the glass-side one toward the glass
      }
    for (const i of [0, po.length - 1]) quad([[po[i][0], po[i][1], zm], [po[i][0], po[i][1], zG(i)], [pn[i][0], pn[i][1], zG(i)], [pn[i][0], pn[i][1], zm]]);
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    ge.setIndex(ci);
    ge.computeVertexNormals();
    // Shaded like the glass frame's sheets (core/world.ts M: roughness 0.9, metalness 0.05), so the floor's edge and the
    // rim read as one face.
    caseG.add(new THREE.Mesh(ge, tint('body', new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide }))));
  }

  function rr(x0: number, y0: number, x1: number, y1: number, r: number): THREE.Shape {
    const q = new THREE.Shape();
    q.moveTo(x0 + r, y0); q.lineTo(x1 - r, y0); q.quadraticCurveTo(x1, y0, x1, y0 + r); q.lineTo(x1, y1 - r);
    q.quadraticCurveTo(x1, y1, x1 - r, y1); q.lineTo(x0 + r, y1); q.quadraticCurveTo(x0, y1, x0, y1 - r);
    q.lineTo(x0, y0 + r); q.quadraticCurveTo(x0, y0, x0 + r, y0);
    return q;
  }
  const sh = rr(X0, Y0, X1, Y1, 0.08);

  // Right mesh panel: one steel sheet, a plain rim round the perforated field (MESH_*), 4 thumb screws.
  const MP = 6, [mc, mq2] = canvas2d(370 * MP, 295 * MP);
  mq2.fillStyle = COL;
  mq2.fillRect(0, 0, mc.width, mc.height);
  mq2.globalCompositeOperation = 'destination-out';
  mq2.beginPath();
  const [fx0, fx1, fy0, fy1] = MESH_FIELD, nmx = Math.floor((fx1 - fx0 - MESH_D) / MESH_P), nmy = Math.floor((fy1 - fy0 - MESH_D) / MESH_P);
  const mx0 = (fx0 + fx1 - nmx * MESH_P) / 2, my0 = (fy0 + fy1 - nmy * MESH_P) / 2;
  for (let i = 0; i <= nmx; i++)
    for (let j = 0; j <= nmy; j++) {
      const hx = (mx0 + i * MESH_P) * MP, hy = (295 - my0 - j * MESH_P) * MP;
      mq2.moveTo(hx + (MESH_D / 2) * MP, hy);
      mq2.arc(hx, hy, (MESH_D / 2) * MP, 0, Math.PI * 2);
    }
  mq2.fill();
  const mg = new THREE.ShapeGeometry(sh, 12), mpos = mg.attributes.position, muv: number[] = [];
  for (let i = 0; i < mpos.count; i++) muv.push((mpos.getX(i) - X0) / (X1 - X0), (mpos.getY(i) - Y0) / (Y1 - Y0));
  mg.setAttribute('uv', new THREE.Float32BufferAttribute(muv, 2));
  const meshMat = steel(tintTex('body', mc, mkTex(mc)));
  const mesh = new THREE.Mesh(mg, meshMat);
  mesh.position.z = -Z;
  modG('sideR').add(mesh);
  // 1 mm sheet (case z 0…1, lying on the shell's edges and the tray): the same perforated face on the inner side,
  // so the holes go through, and the outline closed with a solid rim (owner: the panels have a thickness).
  const mesh2 = new THREE.Mesh(mg, meshMat);
  mesh2.position.z = -Z + 0.0099;
  modG('sideR').add(mesh2);
  /** Closed rim along the outline `sh` between two z planes. */
  const rim = (z0: number, z1: number, mat: THREE.Material): THREE.Mesh => {
    const pts = sh.getPoints(12), pos: number[] = [], idx: number[] = [];
    pts.forEach((q, i) => {
      pos.push(q.x, q.y, z0, q.x, q.y, z1);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ge.setIndex(idx);
    ge.computeVertexNormals();
    return new THREE.Mesh(ge, mat);
  };
  modG('sideR').add(rim(-Z, -Z + 0.01, tint('body', new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.7, metalness: 0.15, side: THREE.DoubleSide }))));

  // Glass: 3 mm (rules/wall.ts GLASS_T), lies outside on the frame edges, hung on the four studs by its holes
  // (GLASS_STUD; the thumb screws' heads cover them).
  const shG = rr(X0, Y0, X1, Y1, 0.08);
  for (const x of GLASS_STUD.xs) for (const y of GLASS_STUD.ys) {
    const h = new THREE.Path();
    h.absarc(x / 100 - 1.85, y / 100 + 0.15, GLASS_STUD.glassHole / 200, 0, Math.PI * 2, true);
    shG.holes.push(h);
  }
  const glass = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shG, { depth: GT, bevelEnabled: false, curveSegments: 12 }),
    new THREE.MeshStandardMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.09, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  );
  glass.position.z = Z - GT;
  modG('glass').add(glass);
  // The glass edge: a ground edge reads lighter and greener than the pane (assumption: ~0.4 opacity).
  modG('glass').add(rim(Z - GT, Z, new THREE.MeshStandardMaterial({ color: 0x8fb8b0, transparent: true, opacity: 0.4, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide })));
  // Print on the glass (manual cover, rectified): a black border, clear to x 24.2…350.6 (346.8 above y ≈ 190) and
  // y 23.4…274 (270.3 in front of x ≈ 268), and a column of 8 mm squares on a 12.25 mm grid near the front edge.
  // '#': printed in the border's colour, 'A': in the case's accent colour (black on the black case), '.': none. Which
  // squares are accent ones: the maker's product pictures of the orange and the pink case (jonsbo.com, the same
  // squares in both).
  const GLASS_ROWS = ['A.A##A', '###A##', '.###A#', '#A#.A#', '.#AA##', '##.AA#', '##A#AA', '#.AA#A', '.A##A#', 'A.A.##', '#A.AA#', '##AA.A', '.A##A#', 'A.####', '#AAA#A', '##AA.#', '.AA##A', '#A.##A', '.##.AA', '#.AAA#'];
  const GP = 4, gc = document.createElement('canvas');
  gc.width = 370 * GP;
  gc.height = 295 * GP;
  const gx = gc.getContext('2d') as CanvasRenderingContext2D, gxMain = gx;
  const gX = (x: number) => x * GP, gY = (y: number) => (295 - y) * GP;
  gx.fillStyle = '#0c0d0f';
  gx.beginPath();
  gx.moveTo(gX(8), gY(0)); gx.arcTo(gX(370), gY(0), gX(370), gY(295), 8 * GP); gx.arcTo(gX(370), gY(295), gX(0), gY(295), 8 * GP);
  gx.arcTo(gX(0), gY(295), gX(0), gY(0), 8 * GP); gx.arcTo(gX(0), gY(0), gX(370), gY(0), 8 * GP); gx.closePath();
  gx.fill();
  gx.globalCompositeOperation = 'destination-out';
  gx.beginPath();
  gx.moveTo(gX(28.2), gY(23.4));
  gx.arcTo(gX(350.6), gY(23.4), gX(350.6), gY(184), 4 * GP);
  gx.lineTo(gX(350.6), gY(184));
  gx.bezierCurveTo(gX(350.6), gY(190), gX(346.8), gY(190), gX(346.8), gY(196));
  gx.arcTo(gX(346.8), gY(270.3), gX(271), gY(270.3), 4 * GP);
  gx.lineTo(gX(271), gY(270.3));
  gx.bezierCurveTo(gX(268), gY(270.3), gX(268), gY(274), gX(265), gY(274));
  gx.arcTo(gX(24.2), gY(274), gX(24.2), gY(23.4), 4 * GP);
  gx.arcTo(gX(24.2), gY(23.4), gX(350.6), gY(23.4), 4 * GP);
  gx.closePath();
  gx.fill();
  gx.globalCompositeOperation = 'source-over';
  const [gc2, gx2] = canvas2d(gc.width, gc.height); // the accent squares, on their own layer
  gx2.fillStyle = '#0c0d0f';
  GLASS_ROWS.forEach((row, j) => {
    for (let i = 0; i < 6; i++) {
      if (row[i] === '.') continue;
      const x = 276.84 + 12.25 * i, y = 262.8 - 12.21 * j, gx = row[i] === 'A' ? gx2 : gxMain;
      gx.beginPath();
      gx.moveTo(gX(x - 2.8), gY(y - 4)); gx.arcTo(gX(x + 4), gY(y - 4), gX(x + 4), gY(y + 4), 1.2 * GP); gx.arcTo(gX(x + 4), gY(y + 4), gX(x - 4), gY(y + 4), 1.2 * GP);
      gx.arcTo(gX(x - 4), gY(y + 4), gX(x - 4), gY(y - 4), 1.2 * GP); gx.arcTo(gX(x - 4), gY(y - 4), gX(x + 4), gY(y - 4), 1.2 * GP); gx.closePath();
      gx.fill();
    }
  });
  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(X1 - X0, Y1 - Y0),
    new THREE.MeshStandardMaterial({ map: tintTex('print', gc, mkTex(gc), 0x0c0d0f), transparent: true, alphaTest: 0.5, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }),
  );
  print.position.set(0, (Y0 + Y1) / 2, Z - GT - 0.001);
  print.userData.noFit = true; // a print, not a shape: left out of the manual-comparison camera fit
  const print2 = new THREE.Mesh(
    print.geometry,
    new THREE.MeshStandardMaterial({ map: tintTex('accent', gc2, mkTex(gc2), 0x0c0d0f), transparent: true, alphaTest: 0.5, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }),
  );
  print2.position.copy(print.position);
  print2.userData.noFit = true;
  modG('glass').add(print, print2);
  const gl = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sh.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y, Z))), edgeMat);
  modG('glass').add(gl);
  const gl2 = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sh.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y, Z - GT))), edgeMat);
  modG('glass').add(gl2);
  // Thumb screws: the glass ones stand out from z 186, the mesh panel ones from z 0.
  for (const x of GLASS_SCREW_X) for (const y of GLASS_SCREW_Y) modG('glass').add(thumbScrew(x, y, 1));
  for (const x of MESH_SCREW_X) for (const y of MESH_SCREW_Y) modG('sideR').add(thumbScrew(x, y, -1));
  // Five studs on the mesh panel's inner face: four in the tray's keyhole slots, one in the front strip's notch (owner:
  // 5 studs on the panel; chassis/tray.ts PANEL_KEYS, PANEL_STUDS); drawn where they sit with the panel slid forward.
  const studGeo = (shank: number) => new THREE.LatheGeometry(
    [[0, 0], [shank, 0], [shank, STUD.z0], [STUD.head, STUD.z0], [STUD.head, STUD.z0 + STUD.t], [0, STUD.z0 + STUD.t]].map(([r, z]) => new THREE.Vector2(r / 100, z / 100)),
    20,
  );
  const studG = studGeo(STUD.shank), pinG = studGeo(PIN.shank); // the fifth, in the front strip's notch, is thinner
  const studM = tint('screw', new THREE.MeshStandardMaterial({ color: 0x2a2b2f, roughness: 0.45, metalness: 0.4 }));
  for (const [x, y] of PANEL_STUDS) {
    const st = new THREE.Mesh(x === PIN.x && y === PIN.y ? pinG : studG, studM);
    st.rotation.x = Math.PI / 2; // lathe axis (y) → case z, from the panel toward the glass
    st.position.copy(V(x, y, 0));
    modG('sideR').add(st);
  }
  // Handle (optional accessory, manual section 10): strap S on two brackets R.
  modG('handle').add(handleStrap());
  [-1, 1].forEach((sx) => {
    const tb = handleBracket(sx);
    modG('handle').add(tb);
  });

  // Rear wall: chassis/rear.ts.
  buildRear(caseG);

  // Power button's cap in the accent colour (the maker's product pictures; the ring stays as painted).
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.046, 28), tint('accent', M(0x3a3c40)));
  cap.rotation.y = Math.PI / 2;
  cap.position.copy(V(370.06, 80.4, 16.7));
  caseG.add(cap);

  // Dust filters behind the perforated panels: a fine mesh in the accent colour (the maker's product pictures: orange
  // / pink behind the front and top holes and the rear grille; the exploded view shows the sheets, one of them
  // under the floor with holes for the feet; none on the mesh side panel, owner). Outlines are assumptions: each perforated
  // field plus 3 mm, the front one notched round the I/O module; 0.6 mm inside the sheet (the bottom one outside).
  // Drawn as half-transparent sheets, so the parts behind them stay visible.
  const fMat = tint('accent', new THREE.MeshStandardMaterial({ color: 0x17181a, transparent: true, opacity: 0.5, roughness: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  const sheet = (parent: THREE.Object3D, pts: [number, number][], at: (a: number, b: number) => THREE.Vector3, holes: [number, number, number][] = []) => {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    for (const [a, b, r] of holes) { const h = new THREE.Path(); h.absarc(a, b, r, 0, Math.PI * 2, true); s.holes.push(h); }
    const ge = new THREE.ShapeGeometry(s, 16), p = ge.attributes.position;
    for (let i = 0; i < p.count; i++) { const q = at(p.getX(i), p.getY(i)); p.setXYZ(i, q.x, q.y, q.z); }
    ge.computeVertexNormals();
    const m = new THREE.Mesh(ge, fMat);
    m.userData.noFit = true;
    m.renderOrder = 1;
    parent.add(m);
    filters.push(m);
  };
  const box = (a0: number, a1: number, b0: number, b1: number): [number, number][] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  const M3 = 3, hs = TOP_SQ / 2 + M3;
  sheet(caseG, box(topX(0) - hs, topX(TOP_COLS - 1) + hs, topZ(0) - hs, topZ(TOP_ROWS - 1) + hs), (a, b) => V(a, 292.4, b)); // top
  const fz0 = 16.7 - 3.95 - M3, fz1 = 167.6 + 3.95 + M3, fb0 = 83 - 3.95 - M3, fb1 = 271.6 + 3.95 + M3;
  sheet(caseG, [[32, fb0], [fz1, fb0], [fz1, fb1], [fz0, fb1], [fz0, 95], [32, 95]], (a, b) => V(367.4, b, a)); // front, [z, y]
  const fq = FLOOR_SQ / 2 + M3, nC = FLOOR_GRID[0].length, nR = FLOOR_GRID.length;
  sheet(caseG, box(floorCol(0) - fq, floorCol(nC - 1) + fq, floorRow(nR - 1) - fq, floorRow(0) + fq), (a, b) => V(a, -0.6, b), FEET.map(([x, z]) => [x, z, FOOT_D / 2 + 1])); // under the floor, [x, z]
  const [rz0, rz1, ry0, ry1] = REAR_GRILLE;
  sheet(caseG, box(rz0 - M3, rz1 + M3, ry0 - M3, ry1 + M3), (a, b) => V(REAR_WALL + 0.6, b, a)); // rear, [z, y]

  // Feet and the soft ground disc.
  FEET.forEach(([x, z]) => {
    const ft = foot();
    ft.position.set(x / 100 - 1.85, Y0, z / 100 - 0.93);
    modG('feet').add(ft); // screwed on: own checkbox
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(2.9, 40), new THREE.MeshBasicMaterial({ color: 0x808080, transparent: true, opacity: 0.07, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = Y0 - FOOT_H / 100; // the feet stand on it
  scene.add(ground);
}

// ---- Exterior details measured on the manual's drawings (fitted cameras, rectified planes). ----

/** Top hole grid: 35 × 17 (cover rectified at 6 px/mm; the top view 10.1t has the same count). */
const TOP_COLS = 35, TOP_ROWS = 17;
/** Pitch 9.46 mm both ways (cover: 9.450 along x, 9.480 along z, ±0.03; 10.1t: the two pitches equal). */
const TOP_P = 9.46;
/** Grid centre x 185.8, z 93.25 (cover, ±0.3 mm): hole edges 21.5 mm from the rear, 19.9 from the front, 14.1 / 13.6 from the sides. */
const topX = (i: number): number => 185.8 + TOP_P * (i - (TOP_COLS - 1) / 2);
const topZ = (j: number): number => 93.25 + TOP_P * (j - (TOP_ROWS - 1) / 2);
/** Square holes 7.0 mm with r 1 corners (±0.3 mm): the centre line of the cover's thick hole outline; 10.1t: 0.735 of the pitch. */
const TOP_SQ = 7.0;

/** Mesh panel perforated field [x0, x1, y0, y1] (11.4, panel outline rectified by its 4 corners, ±1 mm). */
const MESH_FIELD = [24.5, 344.5, 26, 268.5];
/** Round holes 1.2 mm on a 2 mm square grid, 0.8 of steel between them (about 28 % open). Fig 11.4 draws 2.4 on
 *  2.97 (±0.3), which simplifies the real mesh: the owner's panel has holes half that size and is far less
 *  see-through than the drawing's 51 % (owner; hole and pitch not measured, assumption). */
const MESH_D = 1.2, MESH_P = 2;
/** Mesh panel screw holes (11.4, ±1 mm). */
const MESH_SCREW_X = [14.3, 354.6], MESH_SCREW_Y = [14.4, 280.3];
/** Glass thumb screw axes (cover glass rectified: the screw heads' base circles, ±1 mm; 11.6 holes agree within 1 mm). */
const GLASS_SCREW_X = GLASS_STUD.xs, GLASS_SCREW_Y = GLASS_STUD.ys; // the screws go into the studs' ends

/**
 * Knurled slotted thumb screw (11.5 / 11.6 insets) at (x, y) on the glass (side 1, out from z 186)
 * or the mesh panel (side −1, out from z 0). Head ⌀10 × 6.5 mm (cover, ±1 mm, ±1.5 mm).
 */
function thumbScrew(x: number, y: number, side: number): THREE.Group {
  const g = new THREE.Group();
  const prof = [[0, 0], [5, 0], [5, 5.9], [4.4, 6.5], [0, 6.5]].map(([r, h]) => new THREE.Vector2(r / 100, h / 100));
  const head = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), tint('screw', new THREE.MeshStandardMaterial({ color: 0x2a2b2f, roughness: 0.45, metalness: 0.4 })));
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.09), M(0x101113)); // vertical slot (cover)
  slot.position.y = 0.06;
  g.add(head, slot);
  g.rotation.x = (side * Math.PI) / 2; // lathe axis +Y → ±Z
  g.position.set(x / 100 - 1.85, y / 100 + 0.15, side > 0 ? 0.93 : -0.93);
  return g;
}

/** Feet: ⌀FOOT_D (bottom view; 7.A.2u at the foot plane: 25.0), 13 mm tall below the floor (5.S, 10.1: 12.5…13.6, ±0.7),
 *  taper and r 2.5 edge as drawn there. */
const FOOT_H = 13;
/** Foot standing under y = 0, its top at the group origin; the lower 3 mm drawn as a darker pad (5.S, 10.1).
 *  Solid: one closed surface, the profiles run from the axis at the bottom up and back to the axis at the top, so
 *  every face points outward (a lathe faces by the point order). Top face 0.2 mm under the floor's outer face. */
function foot(): THREE.Group {
  const g = new THREE.Group(), r0 = FOOT_D / 2, v = (r: number, y: number) => new THREE.Vector2(r / 100, y / 100);
  const pad = [v(0, -FOOT_H)];
  for (let i = 6; i >= 0; i--) { const a = (Math.PI / 2) * (i / 6); pad.push(v(r0 - 2.8 + 2.5 * Math.cos(a), -FOOT_H + 2.5 - 2.5 * Math.sin(a))); }
  pad.push(v(r0 - 0.3, -FOOT_H + 3));
  g.add(new THREE.Mesh(new THREE.LatheGeometry([v(r0 - 0.3, -FOOT_H + 3), v(r0, -0.2), v(0, -0.2)], 32), tint('accent', M(0x3a3b3e))));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pad, 32), M(0x232426)));
  const scr = new THREE.Mesh(new THREE.CircleGeometry(0.048, 20), M(0x6a6d73)); // ⌀9.6 screw head in the middle (7.A.2u)
  scr.rotation.x = Math.PI / 2;
  scr.position.y = -FOOT_H / 100 - 0.0005;
  g.add(scr);
  return g;
}

/**
 * Handle S (manual section 10; position and shape from the cover camera, back-projected): a 2 mm strap
 * (±1), 32.5 mm wide (±1.5) centred on z 93, its top at y 322 (±2). Flat between x 185.8 ± 105 (±1.5), bent R11
 * through 50° (bracket R in 10.1: 48°), feet 22.9 mm long ending at y 300.5 on the brackets' sloping plates.
 */
const HS = { w: 32.5, t: 2, top: 322, flat: 105, r: 11, deg: 50, end: 300.5, zc: 93 };
const hMat = tint('accent', new THREE.MeshStandardMaterial({ color: 0x3d3f43, roughness: 0.5, metalness: 0.3 }));
const hU = (u: number) => (185.8 + u) / 100 - 1.85, hY = (y: number) => y / 100 + 0.15, hZ = (z: number) => z / 100 - 0.93;
const hA = (HS.deg * Math.PI) / 180, hC = HS.top - HS.r, hLf = (hC + HS.r * Math.cos(hA) - HS.end) / Math.sin(hA);
/** Point on the strap's outer face of the front foot, s mm down from the bend. */
const footPt = (s: number): [number, number] => [HS.flat + HS.r * Math.sin(hA) + s * Math.cos(hA), hC + HS.r * Math.cos(hA) - s * Math.sin(hA)];
function handleStrap(): THREE.Group {
  const g = new THREE.Group(), half = (r: number): number[][] => {
    const p: number[][] = [];
    for (let i = 0; i <= 12; i++) { const f = (hA * i) / 12; p.push([HS.flat + r * Math.sin(f), hC + r * Math.cos(f)]); }
    p.push([p[12][0] + hLf * Math.cos(hA), p[12][1] - hLf * Math.sin(hA)]);
    return p;
  };
  const o = half(HS.r), n = half(HS.r - HS.t), mir = (p: number[][]) => p.map(([u, y]) => [-u, y]);
  const pts = [...mir(o).reverse(), ...o, ...n.slice().reverse(), ...mir(n)];
  const s = new THREE.Shape();
  pts.forEach(([u, y], i) => (i ? s.lineTo(hU(u), hY(y)) : s.moveTo(hU(u), hY(y))));
  const st = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: HS.w / 100, bevelEnabled: false }), hMat);
  st.position.z = hZ(HS.zc - HS.w / 2);
  g.add(st);
  // Countersunk screw G (⌀8) 11.8 mm down each foot, two ⌀3 holes 4.8 mm lower at z ± 7.5 (cover; 10.1t: ± 7.6).
  const dark = M(0x141516), sm = new THREE.MeshStandardMaterial({ color: 0x6a6d73, roughness: 0.4, metalness: 0.5 });
  [-1, 1].forEach((sx) => {
    const put = (m: THREE.Mesh, s: number, z: number) => {
      const [u, y] = footPt(s);
      m.position.set(hU(sx * u), hY(y), hZ(z));
      m.rotation.z = -sx * hA; // cylinder axis along the foot's outward normal
      g.add(m);
    };
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.004, 24), sm), 11.8, HS.zc);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 6), dark), 11.8, HS.zc);
    for (const dz of [-7.5, 7.5]) put(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.004, 16), dark), 16.6, HS.zc + dz);
  });
  return g;
}

/**
 * Bracket R at the rear (sx −1) or front (sx 1) end: a 1.5 mm plate (assumption, thin as drawn in 10.1), 35 mm
 * wide (cover, ±2). Base 20.8 mm on the top panel (cover, ±1) over hole column 4 / 30 (10.1t); from its outer end a
 * 22.7 mm plate rises inward at 50° (10.1: 48°, ±3°) and carries the strap foot. Two ~6 mm tab cut-outs in the base
 * at z 93 ± 8.6, 65 mm from the rear (cover, ±1.5).
 */
function handleBracket(sx: number): THREE.Group {
  const g = new THREE.Group(), tb = 1.5, ls = 22.7, sa = Math.sin(hA), ca = Math.cos(hA);
  // Outer end of the base: where the plane of the strap foot's underside meets the top panel (u 130.2; cover 130.6).
  const [ue, ye] = footPt(hLf), ub = ue - HS.t * sa + (ye - HS.t * ca - 295) / Math.tan(hA);
  const u0 = ub - 20.8, ui = ub - tb * sa - (tb + tb * ca) / Math.tan(hA);
  const pts = [[u0, 295], [ub, 295], [ub - ls * ca, 295 + ls * sa], [ub - ls * ca - tb * sa, 295 + ls * sa - tb * ca], [ui, 295 + tb], [u0, 295 + tb]];
  const s = new THREE.Shape();
  pts.forEach(([u, y], i) => (i ? s.lineTo(hU(sx * u), hY(y)) : s.moveTo(hU(sx * u), hY(y))));
  const br = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }), hMat);
  br.position.z = hZ(HS.zc - 17.5);
  g.add(br);
  for (const dz of [-8.6, 8.6]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.002, 0.06), M(0x141516));
    q.position.set(hU(sx * 120.8), hY(295 + tb + 0.1), hZ(HS.zc + dz));
    g.add(q);
  }
  return g;
}
