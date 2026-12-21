// Motherboard (MSI MAG B850M Mortar WiFi) and fixed case parts around it. Bounds in case mm,
// see Z20_PROJECT.md, section 6. Board heights (VRM 32, M.2 and chipset 9, I/O shroud 40) are estimates.
// The board's place in the case: rules/board.ts BOARD (its holes on the standoffs, per the ATX spec). Parts read off
// the board's photo (±1…3 mm) are placed from its top edge (T − …) or its bottom edge (B + …); the PCIe slots are
// where the case's slot openings put the cards (the x16 is 0.1 from the spec's slot 1, 1.57 above hole C), and the
// M.2 and chipset heatsinks and the SATA block are placed between and beside the slots.
import * as THREE from 'three';
import { modG, mm, M, V, tint } from '../core/world';
import { buildBay } from './chassis/bay';
import { buildBaffle } from './chassis/baffle';
import { buildTray, STANDOFFS, TRAY, BOSS_H } from './chassis/tray';
import { BOARD_Z } from '../rules/geom';
import { buildTopBracket } from './chassis/topBracket';
import { buildGlassFrame } from './chassis/glassFrame';
import { C14_IN } from './chassis/rear';
import { BOARD } from '../rules/board';
import { BAY_STEEL } from '../rules/psuMount';

export function buildBoard(): void {
  const mb = modG('mb'), frame = modG('frame');
  buildTray(frame); // motherboard tray, chassis/tray.ts
  buildTopBracket(); // top radiator / fan bracket and the fixed top cable plate, chassis/topBracket.ts
  const T = BOARD.top, B = T - BOARD.size, X1 = BOARD.x0 + BOARD.size;
  mm(BOARD.x0, X1, B, T, 12.6, 14.2, 0x20262a, mb); // PCB 1.6 mm
  mm(3, 39, T - 157, T - 1, 14.2, 54.2, 0x333336, mb); // I/O shroud
  mm(37, 73, T - 150, T - 18, 14.2, 46.2, 0x3d3d40, mb); // VRM heatsink, left
  mm(57, 168, T - 27, T, 14.2, 46.2, 0x3d3d40, mb); // VRM heatsink, top
  mm(37, 73, T - 13, T - 2, 14.2, 28.2, 0x151515, mb); // EPS 2x8-pin
  for (const x of [185.85, 194.95, 204.05, 213.15]) mm(x, x + 6.4, T - 145.6, T - 3.3, 14.2, 19.2, 0x222220, mb); // DIMM A1/A2/B1/B2
  mm(236, X1, T - 122, T - 69, 14.2, 27.2, 0x151515, mb); // 24-pin
  mm(41, 135, 82.2, 89.8, 14.2, 25.45, 0x101010, mb); // PCIe x16
  mm(41, 85, 21.24, 28.84, 14.2, 25.45, 0x101010, mb); // PCIe x4
  mm(17, 139, 29.5, 81.5, 14.2, 23.2, 0x2b2b2e, mb); // M2_1 + M2_2 heatsink
  mm(140, 231, 28.5, 81.5, 14.2, 23.2, 0x2b2b2e, mb); // chipset heatsink
  mm(40.5, 124, 38.8, 60.8, 9.1, 12.6, 0x6a6c20, mb); // M2_3, back of the board
  mm(233, X1, 39.5, 71.5, 14.2, 22.2, 0x151515, mb); // SATA
  mm(15, 235, B + 0.5, B + 9, 14.2, 22.7, 0x1a1a1a, mb); // bottom-edge headers
  mm(47, 129, 59, 80.5, 23.2, 23.5, 0xc8d400, mb); // M.2 heatsink stripes
  mm(47, 129, 31.5, 53.5, 23.2, 23.5, 0x6a6c20, mb);
  mm(102.5, 164, T - 128.5, T - 56, 14.2, 21.8, 0x8a8a8a, mb); // CPU socket

  const c = C14_IN; // C14 inlet body inside the rear wall (outside part: chassis/rear.ts)
  mm(c.x0, c.x1, c.y0, c.y1, c.z0, c.z1, 0x303134, frame);
  mm(c.x1 + 0.2, c.x1 + 1.7, c.y0 + 3, c.y1 - 3, c.z0 + 4, c.z1 - 4, 0x0a0a0a, frame); // lead boot at the exit (C14_PLUG)
  const io = BAY_STEEL.ioModule;
  mm(io.x0, io.x1, io.y0, io.y1, io.z0, io.z1, 0x1f1f20, frame); // front I/O module (rules/psuMount.ts)
  buildBay();
  buildBaffle(); // internal baffle at the front glass side and its floor tab, chassis/baffle.ts
  buildGlassFrame(); // rim along the glass opening's bottom edge, gussets and the lower glass screw bosses, chassis/glassFrame.ts
  // Motherboard standoffs.
  // Motherboard standoffs: from the pressed boss's top to the board's underside (length follows; assumption).
  const sz0 = TRAY.z1 + BOSS_H, sz1 = BOARD_Z - 1.6;
  STANDOFFS.forEach((q) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, (sz1 - sz0) / 100, 12), M(0xb08d3c));
    c.rotation.x = Math.PI / 2;
    c.position.copy(V(q[0], q[1], (sz0 + sz1) / 2));
    frame.add(c);
  });
  // Cable Velcro straps on the mesh side, x 258…364 (manual p. 28, 11.1; carried over from the original model).
  // The top one is removed for the side SSD mount (p. 16).
  const strap = (y0: number) => {
    const m = mm(258, 364, y0, y0 + 18, 2, 3, 0x1a1b1d, modG('straps'));
    tint('strap', m.material as THREE.MeshStandardMaterial); // black; white on the pink case (core/world.ts)
    return m;
  };
  topVelcro = strap(216);
  strap(131);
  strap(38);
}

/** The top of the three Velcro straps: hidden when the SSD is side-mounted (manual p. 16). */
export let topVelcro: THREE.Mesh;
