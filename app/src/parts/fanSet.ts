// Case fans per slot (manual p. 13: top 2×120 / 2×140 / 240 AIO, rear 120 / 92, bottom 2×120 / 2×140).
// Every option is its own group fan<T|R|B>_<option>; the checkbox modules fanT / fanR / fanB / fanF hold
// the slot on or off. The owner's sets: current Jonsbo ZB (ZB-240, ZB-120, ZB-240BR) and planned
// be quiet! Light Wings (2×120 top, 120 rear, 2×140 Reverse bottom); the front 140 is the owner's own
// mount and exists only in the own PSU layouts.
import * as THREE from 'three';
import { modG, spins, mm, V } from '../core/world';
import { makeFan, makeZB, LW_HALF, ZB_HALF } from './fans';
import { topScrews } from './chassis/topBracket';
import { FAN_ZC, FAN_TOP, AIR_LIFT, fanX0, fanHoles, REAR_FAN } from '../rules/topMount';
import { FAN120, FAN92 } from './chassis/rear';
import type { TopFan, RearFan, BotFan } from '../config/state';
import { BOT, screwHoles, FAN_SCREW, type BotSpec } from '../rules/geom';

export interface RearFan3 { o: THREE.Object3D; t: number; x0: number }
/** Rear fans that the 'rear' AIO layout squeezes to 15 mm (thickness in mm). The 92 clears the tubes. */
export const rearFans: RearFan3[] = [];
/** Rear fans turned round in place for intake (State.airflow), and their hub dots (own materials, recoloured). */
const rearYaw: THREE.Object3D[] = [], rearDots: THREE.Material[] = [];
export function setRearIntake(on: boolean): void {
  for (const o of rearYaw) o.rotation.y = on ? -Math.PI / 2 : Math.PI / 2;
  for (const m of rearDots) (m as THREE.MeshBasicMaterial).color.setHex(on ? 0x378add : 0xd85a30);
}

export const TOP_OPTS: TopFan[] = ['zb240', 'lw120', 'lw140', 'none'];
export const REAR_OPTS: RearFan[] = ['zb120', 'lw120', 'f92', 'none'];
export const BOT_OPTS: BotFan[] = ['zb240', 'lw140x2', 'lw120x2', 'lw140', 'lw120', 'none'];

export const topG = (o: TopFan) => modG('fanT_' + o);
export const rearG = (o: RearFan) => modG('fanR_' + o);
export const botG = (o: BotFan) => modG('fanB_' + o);

/** Dark screw-hole markers at (±a, ±a) in a fan's plane, through its thickness t (three units). */
function holes(a: number, t: number): THREE.Mesh[] {
  const geo = new THREE.CylinderGeometry(0.022, 0.022, t, 10), mat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = Math.PI / 2;
    m.position.set(u * a, v * a, 0);
    return m;
  });
}

const lw = (r: number, sem: 'in' | 'out', reverse = false) => makeFan(r, { style: 'lw', blades: 7, reverse, sem, phase: 0.33 });

/** Fan screws under the floor (rules/geom.ts FAN_SCREW): pan head below the outer face y 0 and the shank up
 *  through the slot into the fan's corner hole. None under a foot: the rear fan of a pair has three (geom.ts PAIR_X). */
const screwMat = new THREE.MeshStandardMaterial({ color: 0xa9acb2, roughness: 0.35, metalness: 0.6, emissive: 0x3c3f44 }); // lit from below too
const headGeo = new THREE.CylinderGeometry(FAN_SCREW.head / 200, FAN_SCREW.head / 200, FAN_SCREW.headH / 100, 20);
const shankGeo = new THREE.CylinderGeometry(FAN_SCREW.r / 100, FAN_SCREW.r / 100, 0.045, 12);
function botScrews(o: BotFan, g: THREE.Group): void {
  for (const [x, z] of screwHoles(BOT[o])) {
    const head = new THREE.Mesh(headGeo, screwMat), shank = new THREE.Mesh(shankGeo, screwMat);
    head.position.copy(V(x, -FAN_SCREW.headH / 2, z));
    shank.position.copy(V(x, 2.25, z)); // y 0…4.5: the 2 mm floor and 2.5 mm into the fan
    head.name = shank.name = 'botScrew';
    g.add(head, shank);
  }
}
/**
 * Put a drawn bottom fan into its rule box (rules/geom.ts BOT): parts/fans.ts draws a Light Wings 27.8 mm thick
 * (25 mm frame, 0.8 mm bevel per face, pads) and the ZB 30.4 (28 + bevels, hub rings); scaled along its axis to the
 * spec thickness BOT_T and stood on the floor's inner face (y 2): drawn y 2…BOT.h, as the rules check. In plan the
 * frames stay as fans.ts draws them (bevel 0.8 mm outside the spec size; 140 corner holes 125 apart, spec 124.5).
 */
function seat(o: THREE.Object3D, b: BotSpec, x: number, flip: boolean): void {
  const bb = new THREE.Box3().setFromObject(o); // fresh from fans.ts, untransformed: local z is the fan axis
  o.scale.z = (b.h - b.box!.y0) / 100 / (bb.max.z - bb.min.z);
  o.rotation.x = flip ? -Math.PI / 2 : Math.PI / 2; // −π/2: local +z up (intake from below for a reverse fan)
  o.position.copy(V(x, 0, b.z));
  o.updateMatrixWorld(true);
  o.position.y += V(0, b.box!.y0, 0).y - new THREE.Box3().setFromObject(o).min.y;
}

export function buildFans(): void {
  // Bottom (rules/geom.ts BOT): fans on the floor, centred between their slot rows, screwed from below.
  const bottomLW = (o: 'lw140x2' | 'lw140' | 'lw120x2' | 'lw120', reverse: boolean) => {
    const b = BOT[o], g = botG(o);
    for (const x of b.xs) {
      const f = lw(b.size === 140 ? 0.63 : 0.53, 'in', reverse);
      seat(f.g, b, x, reverse);
      spins.push({ bl: f.bl, spd: 5 });
      g.add(f.g);
    }
    botScrews(o, g);
  };
  bottomLW('lw140x2', true); // the owner's Light Wings 140 Reverse
  bottomLW('lw140', true);
  bottomLW('lw120x2', false);
  bottomLW('lw120', false);
  const zb = BOT.zb240, zbB = makeZB(2, 1.23, { reverse: true, sem: 'in', spd: 5 });
  seat(zbB, zb, (zb.xs[0] + zb.xs[1]) / 2, true);
  botG('zb240').add(zbB);
  botScrews('zb240', botG('zb240'));

  // Top: under the radiator, on its 120 pattern (rows C / G of the bracket, rules/topMount.ts); the group moves with
  // the AIO layout, and up by AIR_LIFT onto the bracket without the AIO (its screws then show on the bracket).
  // Half thickness over the pads / frame lights (fans.ts): Light Wings 12.65, ZB 14.15.
  const LW_H = LW_HALF, ZB_H = ZB_HALF, x0 = fanX0('own'), zc = FAN_ZC[120];
  const airScrews = (g: THREE.Group, holes: [number, number][], lift: number) => {
    const s = topScrews(holes, FAN_TOP.air - 4.5); // shank 4 mm into the frame's corner hole
    s.name = 'airScrews';
    s.position.y = -lift / 100;
    g.add(s);
  };
  for (const cx of [x0 + 60, x0 + 180]) {
    const f = lw(0.53, 'out');
    f.g.rotation.x = Math.PI / 2;
    f.g.position.copy(V(cx, FAN_TOP.aio - LW_H, zc));
    spins.push({ bl: f.bl, spd: 4.5 });
    topG('lw120').add(f.g);
  }
  airScrews(topG('lw120'), fanHoles(120, 2, x0, zc), AIR_LIFT);
  const zbT = makeZB(2, 1.23, { sem: 'out', spd: -4.5 });
  zbT.rotation.x = -Math.PI / 2;
  zbT.position.copy(V(x0 + 120, FAN_TOP.aio - ZB_H, zc)); // one 242 frame on the 2 × 120 pattern (assumption)
  topG('zb240').add(zbT);
  airScrews(topG('zb240'), fanHoles(120, 2, x0, zc), AIR_LIFT);
  // 2×140 on the bracket, air cooler only: rows A / G, x in the middle of the range where all 8 screws find a slot.
  const x140 = fanX0('air', 140), z140 = FAN_ZC[140];
  for (const cx of [x140 + 70, x140 + 210]) {
    const f = lw(0.63, 'out');
    f.g.rotation.x = Math.PI / 2;
    f.g.position.copy(V(cx, FAN_TOP.air - LW_H, z140));
    spins.push({ bl: f.bl, spd: 4.5 });
    topG('lw140').add(f.g);
  }
  airScrews(topG('lw140'), fanHoles(140, 2, x140, z140), 0);

  // Front 140 (own layouts): against the glass-side face of the front bay rail (bay.ts RAIL_Z 25 + 1 mm sheet,
  // 0.5 mm gap), the owner's call: frame z 26.5…166.5, centre z 96.5; centre x 353.9 (rules/geom.ts FRONT_FAN).
  const f3 = lw(0.63, 'in');
  f3.g.rotation.y = Math.PI / 2;
  f3.g.position.set(1.689, 2.2, 0.035);
  spins.push({ bl: f3.bl, spd: 4 });
  modG('fanF').add(f3.g);

  // Rear: centres on the wall's fan slots (chassis/rear.ts: z from the maker's straight rear view E1, y from figs
  // 8.B.1 / 1.4.1), frames from the wall's inner face (rules/topMount.ts REAR_FAN.x0).
  const f4 = lw(0.53, 'out');
  f4.g.rotation.y = Math.PI / 2;
  f4.g.position.copy(V(REAR_FAN.x0 + 13.3, FAN120.y, FAN120.z)); // its rubber pads 0.2 mm off the wall
  spins.push({ bl: f4.bl, spd: 4 });
  rearG('lw120').add(f4.g);
  const zbR = makeZB(1, 1.2, { sem: 'out', spd: 4 });
  zbR.rotation.y = Math.PI / 2;
  // Hub ring from x 0.3; frame 121.8 wide, so 0.2 toward the mesh side to keep 0.3 off the glass (slots 4.4 wide).
  zbR.position.copy(V(REAR_FAN.x0 + 14.5, FAN120.y, FAN120.z - 0.2));
  zbR.add(...holes(0.525, 0.296)); // 105 mm pattern (per spec); the ZB model draws none
  rearG('zb120').add(zbR);
  // 92 mm, generic (25 deep from the wall's inner face), holes 82.5 apart (per spec) on the 120's left slots and the 92 slots.
  const g92 = rearG('f92');
  const b = 46; // half of 92
  mm(REAR_FAN.x0, REAR_FAN.x0 + 25, FAN92.y - b, FAN92.y + b, FAN92.z - b, FAN92.z + b, 0x232323, g92).material = new THREE.MeshStandardMaterial({ color: 0x232323, roughness: 0.8, transparent: true, opacity: 0.35 });
  const h92 = new THREE.Group();
  h92.rotation.y = Math.PI / 2;
  h92.position.copy(V(REAR_FAN.x0 + 12.5, FAN92.y, FAN92.z));
  h92.add(...holes(0.4125, 0.258));
  g92.add(h92);
  const f92 = makeFan(0.4, { style: 'plain', blades: 7 });
  f92.g.rotation.y = Math.PI / 2;
  f92.g.position.copy(V(REAR_FAN.x0 + 13, FAN92.y, FAN92.z));
  spins.push({ bl: f92.bl, spd: 4 });
  g92.add(f92.g);

  // Holders for the checkboxes.
  modG('fanB');
  modG('fanT');
  modG('fanR');

  rearFans.push({ o: f4.g, t: 25, x0: f4.g.position.x }, { o: zbR, t: 28, x0: zbR.position.x });
  rearYaw.push(f4.g, zbR, f92.g);
  for (const o of [f4.g, zbR])
    o.traverse((m) => {
      const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (mat && !Array.isArray(mat) && mat.color && mat.color.getHex() === 0xd85a30) {
        (m as THREE.Mesh).material = mat.clone();
        rearDots.push((m as THREE.Mesh).material as THREE.Material);
      }
    });
}
