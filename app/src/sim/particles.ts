// Airflow particles: blue (cold) to red (warm) along waypoint paths in three units.
// Groups: bottom intake through the GPU and out the top; front intake (hidden with stock PSU mounts); PSU stream.
import * as THREE from 'three';
import { scene } from '../core/world';

type W = [number, number, number];
interface Particle {
  spd: number;
  off: number;
  alt: boolean;
  grp?: 'front' | 'psu' | 'bottom';
  wp: W[];
  heat: number[];
  /** GPU stream: FE (flow-through) or a regular card. */
  wpFE?: W[];
  wpFE0?: W[];
  heatFE?: number[];
  wpPulse?: W[];
  heatPulse?: number[];
  /** Front stream: its own path and where it crosses a tower cooler's fins (fractions across y and z). */
  wp0?: W[];
  heat0?: number[];
  cool?: [number, number];
}

const N = 100;
const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
const parts: Particle[] = [];
/** Particle groups hidden in the current layout. */
export const PHIDE: { front?: boolean; psu?: boolean; bottom?: boolean; rear?: boolean } = {};
export const points = new THREE.Points();

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wpAround = (rx: number, rz: number): W[] => [[rx, -0.4, rz], [rx, 0.5, rz], [rx * 0.6 - 0.4, 0.88, 0.58 + rz * 0.28], [rx * 0.3 - 0.5, 1.85, 0.2 + rz * 0.3], [-0.45 + rx * 0.15, 2.5, 0.15 + rz * 0.4], [-0.45 + rx * 0.15, 3.7, 0.15 + rz * 0.4]];

export function buildParticles(): void {
  for (let i = 0; i < N; i++) {
    const r1 = Math.random(), r2 = Math.random();
    const p: Particle = { spd: 0.1 + Math.random() * 0.06, off: Math.random(), alt: false, wp: [], heat: [] };
    if (i < 30) {
      p.wp = wpAround(lerp(-1.7, 0.9, r1), lerp(-0.4, 0.8, r2));
      p.heat = [0, 0.1, 0.5, 0.8, 1, 1];
      p.grp = 'bottom';
    } else if (i < 44) {
      const rx2 = lerp(0.0, 0.55, r1), rz2 = lerp(-0.4, 0.3, r2);
      p.alt = true;
      p.wpPulse = wpAround(lerp(-1.0, 0.5, r1), lerp(0.0, 0.85, r2));
      p.heatPulse = [0, 0.1, 0.5, 0.8, 1, 1];
      p.wpFE = [[rx2, -0.4, rz2], [rx2, 0.5, rz2 * 0.7 - 0.1], [0.05 + (rx2 - 0.05) * 0.5, 0.9, -0.16 + rz2 * 0.3], [0.05, 1.35, -0.16 + rz2 * 0.3], [-0.1, 2.45, 0.2 + rz2 * 0.2], [-0.3, 3.7, 0.27 + rz2 * 0.2]];
      p.heatFE = [0, 0.1, 0.5, 0.85, 1, 1];
      p.wpFE0 = p.wpFE.map((w) => [...w] as W);
      p.wp = p.wpPulse;
      p.heat = p.heatPulse;
    } else if (i < 68) {
      const ry = lerp(1.55, 2.75, r1), rz = lerp(-0.5, 0.5, r2);
      p.grp = 'front';
      p.wp = [[2.55, ry, 0.17 + rz], [1.15, ry, 0.17 + rz * 0.9], [0.0, 0.9 + ry * 0.45, 0.2 + rz * 0.6], [-1.05, 1.92, 0.27 + rz * 0.25], [-1.72, 1.92, 0.29 + rz * 0.15], [-2.55, 1.95, 0.29 + rz * 0.15]];
      p.heat = [0, 0.05, 0.35, 0.7, 0.9, 1];
      p.wp0 = p.wp;
      p.heat0 = p.heat;
      p.cool = [r1, Math.random()];
    } else if (i < 84) {
      const ry = lerp(1.55, 2.6, r1), rz = lerp(-0.55, 0.55, r2);
      p.grp = 'front';
      p.wp = [[2.55, ry, 0.17 + rz], [1.05, ry, 0.17 + rz * 0.8], [0.1, 1.85, 0.2 + rz * 0.5], [-0.3, 2.4, 0.27 + rz * 0.3], [-0.3, 2.8, 0.27 + rz * 0.3], [-0.3, 3.7, 0.27 + rz * 0.3]];
      p.heat = [0, 0.05, 0.4, 0.75, 1, 1];
    } else {
      const ry = lerp(0.45, 1.25, r1), rz = lerp(-0.45, 0.25, r2);
      p.grp = 'psu';
      p.wp = [[0.55 + r1 * 0.35, -0.4, 0.17 + rz], [0.6 + r1 * 0.3, 0.5, 0.15 + rz * 0.8], [0.95, ry, rz], [1.45, ry, rz * 0.6 - 0.1], [1.48, ry, -0.78], [1.48, ry + 0.1, -1.55]];
      p.heat = [0, 0.05, 0.3, 0.6, 0.85, 1];
    }
    parts.push(p);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  points.geometry = geo;
  points.material = new THREE.PointsMaterial({ size: 0.085, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
  scene.add(points);
}

/** Flow-through FE cards push air up through the card; regular cards blow it to the sides.
 *  dx: how far the FE flow-through fan sits further to the front than on the 5070 FE (three units). */
export function setGpuFlow(fe: boolean, dx = 0): void {
  for (const p of parts)
    if (p.alt) {
      p.wpFE = (p.wpFE0 as W[]).map((w, i) => [w[0] + (i < 3 ? dx : dx * 0.5), w[1], w[2]] as W);
      p.wp = (fe ? p.wpFE : p.wpPulse) as W[];
      p.heat = (fe ? p.heatFE : p.heatPulse) as number[];
    }
}

/** A tower cooler is on: its stream shows even when the front intake is hidden. */
let coolOn = false;
/** Rear fan on intake (State.airflow 'rearIn'): the front-to-rear stream runs the other way, in through the rear fan,
 *  forward through the cooler and up out of the top; it shows whenever there is a rear fan (PHIDE.rear). */
let rearIn = false;
export function setRearIntake(on: boolean): void {
  rearIn = on;
}
const HEAT_REAR = [0, 0.05, 0.35, 0.75, 0.95, 1];
/** Tower cooler (fin box in case mm, null for the AIO): the first front stream enters its front face and leaves the
 *  rear face on the way to the rear fan; without the front intake (stock PSU mounts, no front fan) the cooler's fans
 *  draw it from the case in front of the cooler, above the card. */
export function setCoolerFlow(b: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number } | null, fromFront = true): void {
  const T = (x: number, y: number, z: number): W => [x / 100 - 1.85, y / 100 + 0.15, z / 100 - 0.93];
  coolOn = !!b;
  for (const p of parts) {
    if (!p.cool || !p.wp0) continue;
    p.heat = (rearIn ? HEAT_REAR : p.heat0) as number[];
    if (rearIn) {
      const w = p.wp0, z = w[4][2];
      if (!b) p.wp = [w[5], w[4], [-0.9, 1.95, z], [-0.6, 2.4, z], [-0.5, 2.95, z], [-0.5, 3.7, z]];
      else {
        const y = lerp(b.y0 + 8, b.y1 - 8, p.cool[0]), zc = lerp(b.z0 + 8, b.z1 - 8, p.cool[1]);
        p.wp = [w[5], w[4], T(b.x0 - 6, y, zc), T(b.x1 + 10, y, zc), T(b.x1 + 25, 280, zc), T(b.x1 + 30, 340, zc)];
      }
      continue;
    }
    if (!b) {
      p.wp = p.wp0;
      continue;
    }
    const y = lerp(b.y0 + 8, b.y1 - 8, p.cool[0]), z = lerp(b.z0 + 8, b.z1 - 8, p.cool[1]);
    const inlet: W[] = fromFront ? [p.wp0[0], p.wp0[1]] : [T(b.x1 + 40, y - 15, z), T(b.x1 + 22, y - 4, z)];
    p.wp = [...inlet, T(b.x1 + 10, y, z), T(b.x0 - 6, y, z), p.wp0[4], p.wp0[5]];
  }
}

const cold = new THREE.Color(0x4f9be0), warm = new THREE.Color(0xe8693c), tmp = new THREE.Color();
export function updParticles(T: number): void {
  for (let i = 0; i < N; i++) {
    const p = parts[i];
    if (p.cool && rearIn ? PHIDE.rear : p.grp && PHIDE[p.grp] && !(p.cool && coolOn)) {
      pos[i * 3] = 0;
      pos[i * 3 + 1] = -60;
      pos[i * 3 + 2] = 0;
      continue;
    }
    const u = (T * p.spd + p.off) % 1, s = u * 5, k = Math.min(4, Math.floor(s)), f = s - k;
    const a = p.wp[k], b = p.wp[k + 1];
    pos[i * 3] = lerp(a[0], b[0], f);
    pos[i * 3 + 1] = lerp(a[1], b[1], f);
    pos[i * 3 + 2] = lerp(a[2], b[2], f);
    tmp.copy(cold).lerp(warm, lerp(p.heat[k], p.heat[k + 1], f));
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }
  const g = points.geometry;
  g.attributes.position.needsUpdate = true;
  g.attributes.color.needsUpdate = true;
}
