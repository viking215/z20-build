// 2.5" SSD and 3.5" HDD in the manual's mounting modes (pp. 16–19). Places are read off the pictures.
import * as THREE from 'three';
import { modG, mm, clr, M } from '../core/world';
import { DRIVE } from '../rules/geom';
import { U_PLATE, U_FEET, U_FOOT_D } from '../rules/hddPlate';
import type { Drive } from '../config/state';

export const driveG = modG('drive');

export function buildDrive(d: Drive): void {
  clr(driveG);
  if (d === 'none') return;
  const b = DRIVE[d], br = 0x3a3b3f;
  if (d === 'ssdSide') {
    // Bracket T against the front frame, the SSD in front of it (see DRIVE: drawn 4 mm thick).
    mm(b.x0, b.x0 + 1, b.y0 - 4, b.y1 + 4, b.z0 - 6, b.z1 + 6, br, driveG);
    mm(b.x0 + 1, b.x1, b.y0, b.y1, b.z0, b.z1, 0x2f4a6b, driveG);
    return;
  }
  if (d === 'ssdBot') {
    mm(b.x0 - 3, b.x1 + 3, b.y0 + 8, b.y0 + 10, b.z0 - 4, b.z1 + 4, br, driveG); // bracket on silicone washers
    mm(b.x0, b.x1, b.y0 + 10, b.y1 - 3, b.z0, b.z1, 0x2f4a6b, driveG);
    return;
  }
  if (d === 'hddAdd') {
    // Plate U on its four feet over the floor holes it is screwed to from below (rules/hddPlate.ts, 7.B). The feet
    // run 0.5 mm into the plate (same part), so their tops are not coplanar with its underside.
    const p = U_PLATE, top = p.y0 + 0.5;
    mm(p.x0, p.x1, p.y0, p.y1, p.z0, p.z1, br, driveG);
    const ft = new THREE.CylinderGeometry(U_FOOT_D / 200, U_FOOT_D / 200, (top - 2.2) / 100, 24), mat = M(br);
    for (const [x, z] of U_FEET) {
      const f = new THREE.Mesh(ft, mat);
      f.position.set(x / 100 - 1.85, (2.2 + top) / 200 + 0.15, z / 100 - 0.93);
      driveG.add(f);
    }
  }
  mm(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, 0x8b8d92, driveG);
  mm(b.x0 + 4, b.x1 - 4, b.y1, b.y1 + 0.4, b.z0 + 4, b.z1 - 4, 0xb5b7bb, driveG); // label plate
}
