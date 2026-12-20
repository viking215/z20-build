// XPG Lancer Blade RGB DDR5-6000 CL30, black, in A2 and B2. 133.35 × 40 × 7.86 per spec; heatsink and
// diffuser heights, fin angle and fin zone from review photos (estimate). No logos. Another height from the panel
// (state.ramH) stretches the same module from its bottom edge.
import * as THREE from 'three';
import { modG, V, rgbRings } from '../core/world';
import { RAM } from '../rules/geom';

/** Modules drawn 40 mm tall, scaled along z about their bottom edge. */
const stretch = new THREE.Group();

/** Module height, mm (rules/geom.ts RAM: the same boxes the rules check). */
export function setRamH(h: number): void {
  stretch.scale.z = h / RAM.h;
}

export function buildRam(): void {
  const g = new THREE.Group(), Y0 = RAM.y0, Y1 = RAM.y1; // places and the 40 mm height shared with the rules (rules/geom.ts RAM)
  const hsM = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.45, metalness: 0.55 });
  const rbM = new THREE.MeshStandardMaterial({ color: 0x303036, roughness: 0.3, metalness: 0.6 });
  const pcbM = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.8 });
  const segM = new THREE.MeshBasicMaterial({ color: 0x8e8e96 });
  const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mt: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) / 100, (y1 - y0) / 100, (z1 - z0) / 100), mt);
    m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    g.add(m);
    return m;
  };
  const stick = (xc: number) => {
    bx(xc - 0.6, xc + 0.6, Y0, Y1, RAM.z0, 22, pcbM);
    bx(xc - 3.6, xc + 3.6, Y0, Y1, 21, 49.6, hsM);
    // 8 slanted fins per side at 32°.
    const a = (32 * Math.PI) / 180, z0 = 22.5, z1 = 48, L = (z1 - z0) / Math.sin(a);
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < 8; i++) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.0033, L / 100, 0.022), rbM);
        r.position.copy(V(xc + sd * 3.765, 190 + i * 4.5, (z0 + z1) / 2));
        r.rotation.x = a;
        g.add(r);
      }
      // LED marks on the diffuser edge.
      for (let k = 0; k < 4; k++) {
        const y = Y0 + 14 + k * 31;
        if (sd > 0) bx(xc + 3.93, xc + 3.97, y, y + 9, 52.9, 53.9, segM);
        else bx(xc - 3.97, xc - 3.93, y, y + 9, 52.9, 53.9, segM);
      }
    });
    // Milky ARGB diffuser along the whole stick.
    const dm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    bx(xc - RAM.half, xc + RAM.half, Y0, Y1, 49.6, RAM.z0 + RAM.h, dm);
    rgbRings.push({ mat: dm, phase: 0.33, dh: 0, s: 0.55, l: 0.72 });
  };
  for (const x of RAM.xs) stick(x);
  // Pivot at the bottom edge: the group sits at z = RAM.z0, the modules relative to it.
  stretch.position.z = V(0, 0, RAM.z0).z;
  g.position.z = -stretch.position.z;
  stretch.add(g);
  modG('ram').add(stretch);
}
