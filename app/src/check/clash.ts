// Model check: does the stock-mount PSU (block, its fan, bracket A / adapter S with their screws) collide with the radiator, its fittings,
// the top fans, the AIO tubes (sampled along the route, with radius), the rear or the bottom fans, or the front I/O module?
// The verdict (what is within the model's error): rules/clashVerdict.ts.
import * as THREE from 'three';
import { scene, modG, V } from '../core/world';
import { PSG, BRG } from '../parts/psu';
import { aioParts } from '../parts/aio';
import { state, isStock } from '../config/state';
import { inTable as inTableRule } from '../rules/manual';
import { BAY_STEEL } from '../rules/psuMount';
import { clashVerdict, type ClashKey, type Hits } from '../rules/clashVerdict';
import type { Box } from '../rules/geom';
import { t, tf } from '../i18n';

/** Boxes of the solid meshes; the PSU body (the block with its fan well, parts/psu.ts) counts as one box. Meshes of
 *  the screws through bracket A (groups 'aScrew') are flagged a. */
function boxes(root: THREE.Object3D): { b: THREE.Box3; a: boolean }[] {
  const r: { b: THREE.Box3; a: boolean }[] = [];
  root.updateMatrixWorld(true);
  const walk = (o: THREE.Object3D, a: boolean): void => {
    if (o.name === 'psuBody') return void r.push({ b: new THREE.Box3().setFromObject(o), a });
    const m = o as THREE.Mesh, sa = a || o.name === 'aScrew';
    if (m.isMesh && m.geometry && !((m.material as THREE.Material)?.depthWrite === false)) r.push({ b: new THREE.Box3().setFromObject(m), a: sa });
    o.children.forEach((c) => walk(c, sa));
  };
  walk(root, false);
  return r;
}
const only = (bs: { b: THREE.Box3 }[]) => bs.map((q) => q.b);
const box3 = (b: Box) => new THREE.Box3(V(b.x0, b.y0, b.z0), V(b.x1, b.y1, b.z1));

/** Penetration depth of two boxes, mm (smallest overlap over the three axes). */
function depth(a: THREE.Box3, b: THREE.Box3): number {
  const d = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const e = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const f = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  return Math.min(d, e, f) * 100;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export function psuClash(): string {
  if (!isStock()) return '';
  scene.updateMatrixWorld(true);
  const P = [...boxes(PSG), ...boxes(BRG)], res: string[] = [], all: Hits = {}, bare: Hits = {};
  const { radBox, fitParts, tubeAlt } = aioParts();
  // m: deepest overlap of all parts, mb: without the screws through A.
  const note = (key: ClashKey, m: number, mb: number) => {
    if (mb > 0.3) bare[key] = mb;
    if (m <= 0.3) return;
    all[key] = m;
    res.push(t(key) + ' ' + tf('cMm', { d: r1(m) }));
  };
  const chk = (key: ClashKey, bs: THREE.Box3[]) => {
    let m = 0, mb = 0;
    for (const b of bs)
      for (const p of P) {
        const d = depth(b, p.b);
        m = Math.max(m, d);
        if (!p.a) mb = Math.max(mb, d);
      }
    note(key, m, mb);
  };
  const aio = state.cooler === 'aio';
  if (aio) {
    chk('cRad', [new THREE.Box3().setFromObject(radBox)]);
    chk('cFit', fitParts.map((o) => new THREE.Box3().setFromObject(o)));
  }
  if (state.top !== 'none') chk(aio ? 'cFans' : 'cTopFans', only(boxes(modG('fanT_' + state.top))));
  let tm = 0, tb = 0;
  if (aio)
    for (const tube of tubeAlt.children as THREE.Mesh<THREE.TubeGeometry>[]) {
      const pa = tube.geometry.parameters, r = pa.radius;
      for (const v of pa.path.getPoints(400)) {
        const w = (v as THREE.Vector3).clone().applyMatrix4(tube.matrixWorld);
        for (const { b: p, a } of P) {
          const d = Math.min(w.x - (p.min.x - r), p.max.x + r - w.x, w.y - (p.min.y - r), p.max.y + r - w.y, w.z - (p.min.z - r), p.max.z + r - w.z) * 100;
          tm = Math.max(tm, d);
          if (!a) tb = Math.max(tb, d);
        }
      }
    }
  note('cTubes', tm, tb);
  if (state.rear !== 'none') chk('cRear', only(boxes(modG('fanR_' + state.rear))));
  if (state.bot !== 'none') chk('cBot', only(boxes(modG('fanB_' + state.bot))));
  chk('cIo', [BAY_STEEL.ioWall, BAY_STEEL.ioTop, BAY_STEEL.ioModule].map(box3));
  const list = res.join(', '), v = clashVerdict(all, bare, inTableRule(state));
  if (v === 'soft') return tf('clSoft', { list });
  if (v === 'softIo') return tf('clSoftIo', { list });
  if (v === 'screw') {
    const rest = (Object.entries(bare) as [ClashKey, number][]).map(([k, d]) => t(k) + ' ' + tf('cMm', { d: r1(d) }));
    return tf('clScrew', { list, bare: rest.length ? rest.join(', ') : t('clNone') });
  }
  return (v === 'bad' ? tf('clBad', { list }) : t(aio ? 'clOk' : 'clOkAir')) + t('clNote');
}
