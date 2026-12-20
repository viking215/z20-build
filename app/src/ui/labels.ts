// Floating labels projected from 3D points. Each label hides with its module group.
import * as THREE from 'three';
import { wrap, camera, MODS } from '../core/world';
import { t, type Key } from '../i18n';

export const LBL = { top: 0, rear: 1, front: 2, gpu: 3, bottom: 4, psu: 5, mb: 6, pump: 7, ram: 8, ssd: 9, drive: 10 } as const;

const DEFS: [number, number, number, Key, string][] = [
  [-0.15, 3.42, 0.27, 'lblTopN', 'aio'],
  [-1.72, 2.62, 0.29, 'lblRearN', 'fanR'],
  [1.7, 2.98, 0.02, 'lblFront', 'fanF'],
  [-0.55, 0.84, 0.45, 'lblGpu', 'gpu'],
  [-0.44, 0.14, 0.92, 'lblBotN', 'fanB'],
  [1.49, 1.52, -0.07, 'lblPsuOwn', 'psu'],
  [-1.3, 0.45, -0.7, 'lblMb', 'mb'],
  [-0.52, 2.2, -0.1, 'lblPump', 'aio'],
  [0.26, 2.52, -0.35, 'lblRam', 'ram'],
  [-0.97, 0.7, -0.69, 'lblSsd', 'mb'],
  [1.3, 0.5, 0.0, 'lblSsdBot', 'drive'],
];

export const labelPos: THREE.Vector3[] = DEFS.map((d) => new THREE.Vector3(d[0], d[1], d[2]));
export const lblEls: HTMLDivElement[] = DEFS.map((d) => {
  const el = document.createElement('div');
  el.className = 'lbl3d';
  el.textContent = t(d[3]);
  wrap.appendChild(el);
  return el;
});

/** hide: labels of empty slots (no fan, no drive) and parts not in the configuration. */
export const labelsState = { show: true, hide: new Set<number>() };
/** Checkbox module each label follows (the top label: 'aio' with the AIO, 'fanT' with a tower cooler). */
export const lblMod: string[] = DEFS.map((d) => d[4]);
const lblOn = (i: number) => labelsState.show && !labelsState.hide.has(i) && (!MODS[lblMod[i]] || MODS[lblMod[i]].visible);

const pv = new THREE.Vector3();
export function updLabels(): void {
  const wd = wrap.clientWidth, ht = wrap.clientHeight;
  for (let i = 0; i < DEFS.length; i++) {
    pv.copy(labelPos[i]).project(camera);
    const el = lblEls[i];
    if (pv.z < 1 && lblOn(i)) {
      el.style.display = '';
      el.style.left = (pv.x * 0.5 + 0.5) * wd + 'px';
      el.style.top = (-pv.y * 0.5 + 0.5) * ht + 'px';
    } else el.style.display = 'none';
  }
}
