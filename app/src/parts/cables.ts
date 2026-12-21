// Fan headers on the board, fan cables (PWM orange, ARGB violet) and PSU power cables.
// Cable routes are illustrations, lengths of the power cables are in the i18n notes (pwrA/pwrB).
import * as THREE from 'three';
import { scene, modG, mm, V, clr, type Pt } from '../core/world';
import { stockRoutes, TOP_TO_EPS, P24_Y } from '../rules/psuMount';
import { BOARD } from '../rules/board';
import { C14_PLUG } from './chassis/rear';
import { BOT } from '../rules/geom';
import type { State, TopFan, BotFan } from '../config/state';

/** Fan cables per slot and option (cab.top.zb240, cab.bot.lw140x2 …); pump and PSU fan cables are shared. */
export const cabG = new THREE.Group();
const sub = () => {
  const g = new THREE.Group();
  cabG.add(g);
  return g;
};
export const cab3 = {
  topZB: sub(), topLW: sub(), rear: sub(), front: sub(), pump: sub(), cooler: sub(), cooler2: sub(), psu: sub(),
  botZB: sub(), botLW1: sub(), botLW2: sub(),
};
/** Power cables: pwrA / pwrB per own PSU variant, pwrS for the stock mounts (rebuilt). */
export const pwrG = new THREE.Group();
export const pwrA = new THREE.Group();
export const pwrB = new THREE.Group();
export const pwrS = new THREE.Group();
/** 12V-2x6 plug on the FE card (moves with the card). */
export let gpuPlug: THREE.Mesh;

const PWM = 0xf5a524, ARGB = 0xb46cff;
/** Fan and ARGB headers on the board, y of their middles (photo of the board, ±2 mm): the group by the top-right
 *  corner from the board's top edge, the lower ones from its bottom edge. Cable ends 23.2 above the mesh panel. */
const BT = BOARD.top, BB = BOARD.top - BOARD.size;
const HDR = { cpu: BT - 17.7, pump: BT - 33, sys: BT - 43.7, argb: BT - 51.7, lo1: BB + 27, lo2: BB + 16, edge: BB + 5 };
/** How far the board end of a route laid out with the board's top edge at y 252.5 has moved with the board. */
const BDY = BT - 252.5;
const C24 = 0x2fa7b0, CCPU = 0xe8604f, C12 = 0x6cc45c, CAC = 0xcfcfcf;

function cab(pts: Pt[], c: number, g: THREE.Group = cabG): void {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'catmullrom', 0.25);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 48, 0.016, 6, false), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.35 })));
}

function pcab(pts: Pt[], c: number, r: number, g: THREE.Group): void {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 110, r, 8, false), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: c, emissiveIntensity: 0.14 })));
}

export function buildFanCables(): void {
  scene.add(cabG);
  const c = cab3;
  const mb = modG('mb');
  // Headers on the board (white: fan, violet: ARGB, grey: other).
  const side = (y: number, c: number) => mm(237.5, 240.5, y - 4, y + 4, 14.2, 23.2, c, mb);
  const edge = (x0: number, c: number) => mm(x0, x0 + 10, HDR.edge - 1.5, HDR.edge + 1.5, 14.2, 23.2, c, mb);
  side(HDR.cpu, 0xf2f2f2);
  side(HDR.pump, 0xf2f2f2);
  side(HDR.sys, 0xf2f2f2);
  side(HDR.argb, 0xc79bff);
  side(HDR.lo1, 0xf2f2f2);
  side(HDR.lo2, 0xf2f2f2);
  edge(227, 0xc79bff);
  edge(50, 0xc79bff);
  edge(79, 0xf2f2f2);
  edge(91, 0x9a9a9a);

  cab([[24, 236, 64], [34, 252, 44], [58, 257, 22], [90, 258, 21], [200, 258, 21], [232, 256, 22], [246, 252, 22], [247, 222, 24], [239, HDR.sys, 23.2]], PWM, c.rear);
  cab([[152, 196 + BDY, 62], [152, 232 + BDY, 54], [186, 249 + BDY, 50], [230, 246 + BDY, 36], [243, 228 + BDY, 28], [239, HDR.pump, 23.2]], PWM, c.pump); // from the pump
  cab([[344, 139, 29], [322, 132, 28], [282, 112, 22], [262, 60, 22], [250, HDR.lo2 + 5.5, 24], [239, HDR.lo2, 23.2]], PWM, c.front);
  cab([[303, 34, 44], [284, 36, 30], [254, HDR.lo1 + 1.5, 25], [239, HDR.lo1, 23.2]], PWM, c.psu);
  cab([[22, 232, 70], [30, 254, 48], [56, 260, 22], [90, 260, 18], [205, 260, 16], [232, 258, 17], [250, 254, 18], [251, 214, 22], [239, HDR.argb, 23.2]], ARGB, c.rear);
  cab([[346, 150, 33], [324, 138, 27], [286, 112, 18], [268, 58, 18], [246, HDR.edge + 2.5, 22], [232, HDR.edge, 23.2]], ARGB, c.front);
  cab([[303, 22, 44], [284, 13, 26], [250, HDR.edge - 2.5, 22], [232, HDR.edge, 23.2]], ARGB, c.psu);
}

/**
 * Top fan cables, rebuilt with the fans' place: each leaves its frame's mesh-side face (z ≈ 60 for the 120s, 40 for
 * the 140s) near the front end and runs to the board's top-right headers. dx, dy: how far the 120s stand from the own
 * layout's place (fans x 34…274, y 238…263; config/apply.ts moves them by the AIO layout, or up onto the bracket
 * without the AIO). The 140s exist only on the bracket (parts/fanSet.ts: x from x140, y 265.8…290.8). Illustrations.
 */
export function buildTopCables(top: TopFan, dx: number, dy: number, x140: number): void {
  clr(cab3.topLW);
  clr(cab3.topZB);
  const H: Pt = [239, HDR.cpu, 23.2], A: Pt = [239, HDR.argb, 23.2], at = (x: number, y: number, z: number): Pt => [x + dx, y + dy, z];
  if (top === 'zb240') {
    // One 242 frame: both leads 12 / 18 mm from its front end (clear of a stock PSU block the frame runs up to).
    cab([at(263, 241, 58.5), [258, 246, 44], [244, 241, 32], H], PWM, cab3.topZB);
    cab([at(257, 239, 58.5), [255, 236, 44], [246, 214, 28], A], ARGB, cab3.topZB);
  } else if (top === 'lw120') {
    cab([at(150, 246, 60), [170, 250, 46], [222, 250, 36], [236, 244, 30], H], PWM, cab3.topLW);
    cab([at(262, 246, 60), [256, 248, 44], [244, 242, 32], H], PWM, cab3.topLW);
    cab([at(146, 244, 60), at(200, 246, 57), at(258, 244, 60)], ARGB, cab3.topLW); // daisy chain along the frames
    cab([at(258, 244, 60), [254, 238, 44], [246, 214, 28], A], ARGB, cab3.topLW);
  } else if (top === 'lw140') {
    const x1 = x140 + 140, x2 = x140 + 280;
    cab([[x1 - 4, 276, 40], [x1 + 16, 262, 36], [222, 252, 34], [236, 244, 30], H], PWM, cab3.topLW);
    cab([[x2 - 12, 276, 40], [x2 - 18, 258, 36], [246, 244, 31], H], PWM, cab3.topLW);
    cab([[x1 - 8, 274, 40], [x1 + 60, 276, 37], [x2 - 16, 274, 40]], ARGB, cab3.topLW);
    cab([[x2 - 16, 274, 40], [x2 - 22, 252, 36], [247, 216, 28], A], ARGB, cab3.topLW);
  }
}

/**
 * Bottom fan cables, rebuilt with the option: each leaves its frame's mesh-side face (rules/geom.ts BOT: z0 59.7 for
 * the 120s, 39.7 for the 140s, 58.2 for the ZB-240), PWM near the frame's top edge, ARGB near the floor, and runs
 * over the floor to the headers on the board's bottom edge. Illustrations.
 */
export function buildBotCables(bot: BotFan): void {
  for (const g of [cab3.botZB, cab3.botLW1, cab3.botLW2]) clr(g);
  const b = BOT[bot];
  if (!b.box) return;
  const { y0, y1, z0 } = b.box, mid = (z0 + 28) / 2, E = HDR.edge;
  if (b.zb) {
    cab([[122, y1 - 3, z0], [110, 22, mid + 4], [92, E + 1.5, 28], [84, E, 23.2]], PWM, cab3.botZB);
    cab([[70, y0 + 10, z0], [62, E - 2.5, mid], [55, E, 23.2]], ARGB, cab3.botZB);
    return;
  }
  // Fan 1 (rear): leads near its front end; fan 2: near its rear end.
  const h = b.size / 2, e1 = b.xs[0] + h - 8;
  cab([[e1, y1 - 3, z0], [(e1 + 84) / 2 + 6, 20, mid + 4], [92, E + 1.5, 28], [84, E, 23.2]], PWM, cab3.botLW1);
  cab([[Math.max(b.xs[0] - h + 8, 66), y0 + 6, z0], [60, E - 3.5, mid], [55, E, 23.2]], ARGB, cab3.botLW1);
  if (b.n < 2) return;
  const e2 = b.xs[1] - h + 10;
  cab([[e2, y1 - 3, z0], [(e2 + 96) / 2 + 8, 18, mid + 4], [104, E + 1.5, 28], [96, E, 23.2]], PWM, cab3.botLW2);
  cab([[e2 + 6, y0 + 8, z0], [(e2 + 96) / 2 + 4, 6, mid], [101, E - 2.5, 26], [96, E, 23.2]], ARGB, cab3.botLW2);
}

/** Tower cooler fans → CPU_FAN1: each cable from its frame corner (mm) up over the top VRM heatsink (27 deep at the board's top edge, top
 *  z 46.2) and the RAM (top ramTop) before it reaches them, along past B2 (x ≤ 220.3) to the header, through a
 *  Y-splitter for two (rebuilt with the cooler and the RAM height; route an illustration, the splitter's place an
 *  assumption). */
export function buildCoolerCables(fans: Pt[], ramTop: number, g: THREE.Group): void {
  const y: Pt = [228, 240 + BDY, Math.max(62, ramTop + 4)];
  clr(g);
  for (const [x, fy, z] of fans) {
    const up = Math.max(z, y[2]);
    cab([[x, fy, z], [x + 3, fy + 6, up], [Math.max((x + y[0]) / 2, 223), 236 + BDY, up], y], PWM, g);
  }
  if (fans.length) cab([y, [236, 244 + BDY, 34], [239, HDR.cpu, 23.2]], PWM, g);
}

export function buildPowerCables(): void {
  scene.add(pwrG);
  pwrG.add(pwrA, pwrB, pwrS);
  pwrA.add(own12A);
  pwrB.add(own12B);
  // Plugs: 12V-2x6 on the card, 24-pin and EPS on the board.
  const pl = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) / 100, (y1 - y0) / 100, (z1 - z0) / 100), new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.6 }));
    m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    pwrG.add(m);
    return m;
  };
  // 12V-2x6 plug, Molex 219114 housing per spec (drawing 2191140001-SD): 11.63 deep with the latch × 20.85 wide ×
  // 14.00 high, long side across the card (the 50-series FE socket stands vertical). apply.ts puts the mesh 8 mm
  // over socketAt: the housing is shifted 1 mm down to start there (seated in the header), the 2 mm cap above it
  // meets the cable's end.
  gpuPlug = pl(143.185, 154.815, 58.575, 79.425, 131.2, 145.2);
  gpuPlug.geometry.translate(0, 0, -0.01);
  const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), new THREE.MeshStandardMaterial({ color: C12, roughness: 0.7, emissive: C12, emissiveIntensity: 0.14 }));
  pe.rotation.x = Math.PI / 2;
  pe.position.z = 0.07;
  gpuPlug.add(pe);
  pl(236, 247, P24_Y - 26, P24_Y + 26, 27.2, 40.2);
  pl(58, 73, BT - 12.5, BT - 2.5, 28.2, 40.2);

  // Variant A: 24-pin (teal), CPU 8-pin (red), 12V-2x6 (green), AC (white).
  ownLen.p24A = own([[326.2, 87, 135.8], [326.2, 90, 152], [316, 118, 152], [304, 136, 140], [288, 136, 114], [272, 132, 84], [256, 138, 52], [246, P24_Y - 5, 40], [241.5, P24_Y, 28]], C24, 0.06, pwrA);
  // CPU 8-pin: over the PSU, up the front channel, along the top edge of the tray into the EPS (see TOP_TO_EPS).
  ownLen.cpuA = cpuCable([[340, 84, 135.8], [340, 86, 152], [339, 112, 158], [337, 131, 140], [337, 131, 60], [330, 134, 18], ...UP_FRONT, ...TOP_TO_EPS], pwrA);
  ownLen.acA = own([...AC_IN, [300, 278, 15], [337.5, 240, 12], [344.5, 150, 10], [342.5, 108, 14], [339.5, 102, 32]], CAC, 0.04, pwrA);
  // Variant B.
  ownLen.p24B = own([[315.7, 42, 46], [315.7, 44, 26], [310, 70, 16], [296, 120, 12], [270, 150, 12], [256, P24_Y, 22], [250, P24_Y + 1, 44], [243, P24_Y, 44], [241.5, P24_Y, 28]], C24, 0.06, pwrB);
  ownLen.cpuB = cpuCable([[329.5, 89, 46], [329.5, 91, 28], [318, 112, 12], ...UP_FRONT, ...TOP_TO_EPS], pwrB);
  ownLen.acB = own([...AC_IN, [300, 278, 15], [338, 240, 10], [338, 150, 8], [339, 40, 10], [343, 15, 22], [353, 9, 42], [357, 8, 100], [357, 10, 165], [345, 26, 173], [327.5, 30, 172], [327.5, 30, 149.8]], CAC, 0.04, pwrB);
}

/**
 * Own layouts' CPU 8-pin route: straight up the front channel next to the mesh, under the Velcro straps (manual
 * p. 28), over the top edge of the slanted web (y 271.5, chassis/bay.ts; as the stock route, rules/psuMount.ts), then
 * along the top edge of the tray above the board and down into the EPS from above (p. 12). Not behind the tray: there
 * is no gap there, the tray is flush with the shell and the flat mesh panel lies on it (owner).
 */
const UP_FRONT: Pt[] = [[292, 140, 9], [288, 200, 10], [282, 262, 12], [276, 278, 14], [256, 277.5, 16]];
/** AC extension from the inlet's inside lead (chassis/rear.ts C14_PLUG) into the cable cover at the top of the tray
 *  (chassis/tray.ts), to its front end. */
const AC_IN: Pt[] = [C14_PLUG, [48, 272, 17], [70, 272, 13], [220, 272, 13]];
/** Stock CPU cable of the own PSU, mm. */
const CPU_STOCK = 400;
/** Lengths of the own layouts' cables along their routes, mm (rounded to 5); shown in the PSU note. */
export const ownLen = { p24A: 0, cpuA: 0, acA: 0, p24B: 0, cpuB: 0, acB: 0 };
const len5 = (pts: Pt[]) => Math.round(routeLen(pts) / 5) * 5;
/** Draws a cable of an own layout and returns its length. */
function own(pts: Pt[], c: number, r: number, g: THREE.Group): number {
  pcab(pts, c, r, g);
  return len5(pts);
}
/** Draws an own layout's CPU cable; a white dot marks where the stock cable ends if the route is longer. */
function cpuCable(pts: Pt[], g: THREE.Group): number {
  const len = routeLen(pts);
  pcab(pts, CCPU, 0.03, g);
  if (len > CPU_STOCK) {
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff3020, emissiveIntensity: 0.9 }));
    end.position.copy(curveOf(pts).getPointAt(CPU_STOCK / len));
    g.add(end);
  }
  return len5(pts);
}

// Own layouts: the 12V-2x6 cable follows the card's socket. Routes as measured for the 5070 FE in slot 1
// (socket S0); the stock-length text is that length plus the difference of the route lengths.
const own12A = new THREE.Group(), own12B = new THREE.Group();
const S0: Pt = [149, 69, 131.2];
const HEAD_A: Pt[] = [[340, 105.7, 135.8], [340, 108, 160], [326.5, 96, 171], [282, 82, 173], [222, 73, 171]];
const HEAD_B: Pt[] = [[329.5, 23.3, 46], [329.5, 24, 24], [320, 34, 12], [298, 56, 10], [272, 66, 14], [254, 69, 30], [252, 69, 90], [248, 69, 140], [236, 69, 158], [195, 69, 164]];
/** Route to the socket: the fixed part in front of the card, then down onto the plug (kept inside the glass). */
function route12(head: Pt[], sock: Pt, dx: number, dy: number, dz: number): Pt[] {
  const [sx, sy, sz] = sock, zc = (v: number) => Math.min(v, 175);
  const first: Pt = [sx + dx, sy + dy, zc(sz + dz)];
  return [...head.filter((p) => p[0] > first[0] + 15), first, [sx, sy, zc(sz + 26.8)], [sx, sy, Math.min(sz + 14.8, 177)]];
}
const curveOf = (pts: Pt[]) => new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));
const routeLen = (pts: Pt[]) => curveOf(pts).getLength() * 100;

/** 12V-2x6 of options A and B to the socket; returns their lengths, mm (240 and 360 for the 5070 FE). */
export function buildOwn12v(sock: Pt): { a: number; b: number } {
  const out = { a: 0, b: 0 };
  const defs = [
    [own12A, HEAD_A, 29, 1, 33.8, 240, 'a'],
    [own12B, HEAD_B, 17, 0, 32.8, 360, 'b'],
  ] as const;
  for (const [g, head, dx, dy, dz, base, key] of defs) {
    clr(g);
    const pts = route12(head, sock, dx, dy, dz);
    pcab(pts, C12, 0.055, g);
    out[key] = Math.round((base + routeLen(pts) - routeLen(route12(head, S0, dx, dy, dz))) / 5) * 5;
  }
  return out;
}

/**
 * Power cables for the stock mounts (routes: rules/psuMount.ts stockRoutes): AC extension from the rear inlet along
 * the top to the PSU's inlet (pp. 10, 12; 3.B.1), 24-pin to the board, CPU up the channel under the Velcro straps
 * (p. 28) and along the top edge of the tray into the EPS (p. 12), 12V-2x6 to the card (p. 21). Illustrations.
 * sock: 12V-2x6 socket of the card, mm.
 */
export function buildStockCables(s: Pick<State, 'psu' | 'pos' | 'atxLen' | 'psuFan'>, sock: Pt): void {
  clr(pwrS);
  if (s.psu === 'A' || s.psu === 'B') return;
  const r = stockRoutes(s, sock, AC_IN);
  pcab(r.ac.pts, CAC, r.ac.r / 100, pwrS);
  pcab(r.p24.pts, C24, r.p24.r / 100, pwrS);
  pcab(r.cpu.pts, CCPU, r.cpu.r / 100, pwrS);
  pcab(r.v12.pts, C12, r.v12.r / 100, pwrS);
}
