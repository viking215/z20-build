// Apply the panel state to the scene and the notes. update() is the single entry point: every panel
// change calls it. The rules (what the manual allows, clearances) live in src/rules and are unit-tested;
// this file only draws their results.
import * as THREE from 'three';
import { modG, reduce, V, toMm, setCaseColor } from '../core/world';
import { t, tf, nf, type Key } from '../i18n';
import { state, isStock, isAir, fanSetOf, stateToHash } from './state';
import { PSG, buildStockPsu } from '../parts/psu';
import { psuGeom, cardBox, DRIVE, DUAL, RAM, dualBoxes, type Box } from '../rules/geom';
import { cab3, pwrA, pwrB, gpuPlug, buildStockCables, buildOwn12v, ownLen, buildCoolerCables, buildTopCables, buildBotCables } from '../parts/cables';
import { layoutAio, type AioLayout } from '../parts/aio';
import { fanX0, AIR_LIFT, aioLayout as layoutOf, cornerOverlap, fansIntoPsu, endsSoft, CLASH_MIN, REAR_FAN } from '../rules/topMount';
import { rearFans, topG, rearG, botG, TOP_OPTS, REAR_OPTS, BOT_OPTS, setRearIntake as turnRearFans } from '../parts/fanSet';
import { curGpu, buildGpu, socketAt } from '../parts/gpu';
import { buildCooler, buildCooler2, coolerFlow, coolerG, coolerLabelAt, setCoolerForward } from '../parts/cooler';
import { buildDrive } from '../parts/drives';
import { setRamH } from '../parts/ram';
import { topVelcro } from '../parts/board';
import { setSlotCovers } from '../parts/chassis/rear';
import { setBaffleScrews } from '../parts/chassis/baffle';
import { baffleScrews } from '../rules/psuMount';
import { PHIDE, setGpuFlow, setCoolerFlow, updParticles, setRearIntake } from '../sim/particles';
import { lblEls, labelPos, labelsState, lblMod, LBL } from '../ui/labels';
import { notes, rows, frontHint, custBox, topSel, setSel, coolH } from '../ui/panel';
import { psuClash } from '../check/clash';
import { gpuChecks, cardClashes, partClashes, partWarns } from '../rules/gpuCheck';
import { compat, inTable, okPos, topRow, ROW_KEY, type Param } from '../rules/manual';
import { wiring } from '../rules/wiring';

const checked = (mod: string) => (document.querySelector(`input[data-mod=${mod}]`) as HTMLInputElement).checked;

/** Text of a rules line. A {k} parameter is a key; its own placeholders are filled one level deep
 *  (e.g. lenOk → {why} = wTbl → {row}, {slot}). */
export function render(k: Key, p?: Record<string, Param>): string {
  if (!p) return t(k);
  const flat: Record<string, number | string> = {}, keys: Record<string, Key> = {};
  for (const n in p) {
    const v = p[n];
    if (typeof v === 'object') {
      keys[n] = v.k;
      flat[n] = t(v.k);
    } else flat[n] = v;
  }
  const o = { ...flat };
  for (const n in keys) o[n] = tf(keys[n], flat);
  return tf(k, o);
}

const GPU_LBL_Y = 0.84;
let pumpTxt = '';
let pumpPos: ReturnType<typeof V> | null = null;

/** Fan slots: groups, cables, labels, particles, wiring note. */
function applyFans(): void {
  const s = state, air = isAir(), stock = isStock();
  for (const o of TOP_OPTS) if (o !== 'none') topG(o).visible = modG('fanT').visible && s.top === o;
  for (const o of REAR_OPTS) if (o !== 'none') rearG(o).visible = modG('fanR').visible && s.rear === o;
  for (const o of BOT_OPTS) if (o !== 'none') botG(o).visible = modG('fanB').visible && s.bot === o;
  // The front 140 sits where the stock mounts go: hidden together with its airflow.
  modG('fanF').visible = checked('fanF') && !stock && s.front === 'lw140';
  frontHint.style.display = stock ? '' : 'none';

  cab3.topZB.visible = s.top === 'zb240';
  cab3.topLW.visible = s.top === 'lw120' || s.top === 'lw140';
  cab3.rear.visible = s.rear !== 'none';
  cab3.front.visible = s.front === 'lw140' && !stock;
  cab3.botZB.visible = s.bot === 'zb240';
  cab3.botLW1.visible = s.bot !== 'zb240' && s.bot !== 'none';
  cab3.botLW2.visible = s.bot === 'lw140x2' || s.bot === 'lw120x2';
  cab3.pump.visible = !air;
  cab3.cooler.visible = s.cooler === 'air';
  cab3.cooler2.visible = s.cooler === 'air2';
  cab3.psu.visible = !stock;

  const hide = labelsState.hide;
  const name = { zb240: 'nZB240', lw120: 'nLW120x2', lw140: 'nLW140x2' } as const;
  let top = '';
  if (!air && s.top === 'zb240') top = t('lblTopC');
  else if (!air && s.top === 'lw120') top = t('lblTopN');
  else if (!air && s.top === 'none') top = t('lblTopAioNone');
  else if (s.top !== 'none') top = tf(air ? 'lblTopAir' : 'lblTopAio', { f: t(name[s.top]) });
  lblEls[LBL.top].textContent = top;
  lblMod[LBL.top] = air ? 'fanT' : 'aio';
  if (top) hide.delete(LBL.top);
  else hide.add(LBL.top);
  const rearK: Record<string, Key> = { zb120: 'lblRearC', lw120: 'lblRearN', f92: 'lblRear92' };
  lblEls[LBL.rear].textContent = s.rear === 'none' ? '' : s.airflow === 'rearIn' ? t(rearK[s.rear]).replace(t('exhaustW'), t('intakeW')) : t(rearK[s.rear]);
  if (s.rear === 'none') hide.add(LBL.rear);
  else hide.delete(LBL.rear);
  const botK: Record<string, Key> = { zb240: 'lblBotC', lw140x2: 'lblBotN', lw120x2: 'lblBot120x2', lw140: 'lblBot140', lw120: 'lblBot120' };
  lblEls[LBL.bottom].textContent = s.bot === 'none' ? '' : t(botK[s.bot]);
  if (s.bot === 'none') hide.add(LBL.bottom);
  else hide.delete(LBL.bottom);

  PHIDE.front = stock || s.front === 'none';
  PHIDE.rear = s.rear === 'none';
  const rearIn = s.airflow === 'rearIn';
  setRearIntake(rearIn);
  turnRearFans(rearIn);
  setCoolerFlow(coolerFlow(s), !PHIDE.front);
  PHIDE.bottom = s.bot === 'none';
  const wired = wiring(s)
    .map((w, i) => (i ? (i > 1 ? ' · ' : ' ') : '') + render(w.k, w.p))
    .join('');
  notes.fanNote.textContent = wired + (rearIn ? (wired.endsWith('.') ? '' : '.') + t('flowRearNote') : '');

  setSel.value = fanSetOf(s);
  (topSel.querySelector('option[value=lw140]') as HTMLOptionElement).disabled = !air;
}

/** CPU cooler: the AIO or a single / dual tower cooler (all in the checkbox module 'aio'). */
function applyCooler(): void {
  const c = state.cooler, air = isAir();
  modG('aioW').visible = !air;
  coolerG.visible = air;
  setCoolerForward(state.airflow === 'rearIn');
  const one = c === 'air' ? buildCooler(state.coolerH) : [];
  // Fan cables over the RAM (rebuilt with its height).
  buildCoolerCables(one, RAM.z0 + state.ramH, cab3.cooler);
  buildCoolerCables(c === 'air2' ? buildCooler2(state) : [], RAM.z0 + state.ramH, cab3.cooler2);
  setRamH(state.ramH);
  // One height field for the tower in use (the single and the dual tower keep their own heights).
  rows.coolH.style.display = air ? '' : 'none';
  rows.cpu.style.display = air ? '' : 'none'; // the platform only sets the tower cooler's limit
  coolH.min = String(c === 'air2' ? DUAL.hMin : 60);
  if (document.activeElement !== coolH) coolH.value = String(c === 'air2' ? state.coolerH2 : state.coolerH);
  rows.coolFans.style.display = c === 'air2' ? '' : 'none';
  rows.coolClr.style.display = c === 'air2' ? '' : 'none';
  rows.coolCap.style.display = c === 'air2' ? '' : 'none';
  rows.coolRaise.style.display = c === 'air2' && state.coolFans === 2 && state.airflow !== 'rearIn' ? '' : 'none'; // the raise is the front fan's, over the RAM
  lblEls[LBL.ram].textContent = state.ramH === RAM.h ? t('lblRam') : tf('lblRamH', { h: state.ramH });
}

function applyDrive(): void {
  const d = state.drive;
  buildDrive(d);
  topVelcro.visible = d !== 'ssdSide';
  const hide = labelsState.hide;
  if (d === 'none') {
    hide.add(LBL.drive);
    return;
  }
  hide.delete(LBL.drive);
  const b = DRIVE[d], k: Record<string, Key> = { ssdSide: 'lblSsdSide', ssdBot: 'lblSsdBot', hddStd: 'lblHddStd', hddAdd: 'lblHddAdd' };
  lblEls[LBL.drive].textContent = t(k[d]);
  labelPos[LBL.drive].copy(V((b.x0 + b.x1) / 2, b.y1 + 8, (b.z0 + b.z1) / 2));
}

/** Graphics card: clearance checks, red overlap zones, its plug and the stock power cables. */
function applyGpu(): void {
  const c = curGpu();
  if (c.id === 'custom') {
    c.L = state.cL;
    c.H = state.cH;
    c.T = state.cT;
    c.name = t('custom').replace('…', '');
  }
  custBox.style.display = c.id === 'custom' ? '' : 'none';
  const r = gpuChecks(state, c);
  notes.gpuNote.textContent = [...r.lines.map((l) => render(l.k, l.p)), t(r.verdict)].join('\n');
  buildGpu(c, r.glassBad, cardClashes(state, c), partClashes(state, c), partWarns(state, c));
  const cb = cardBox(c, state.slot);
  setSlotCovers(cb.y0, cb.y1); // blank covers on the slots the card's bracket leaves free
  lblEls[LBL.gpu].textContent = c.fe ? tf('lblFe', { name: c.short as string, L: c.L }) : c.name + ' · ' + nf(c.L) + ' ' + t('mmU');
  labelPos[LBL.gpu].y = GPU_LBL_Y - (cardBox(c, 1).y1 - cardBox(c, state.slot).y1) / 100;
  setGpuFlow(!!c.fe, c.fe ? (c.L - 242) / 200 + 0.65 * (c.L / 242 - 1) : 0);
  const sock = socketAt(c);
  gpuPlug.visible = !!c.fe;
  gpuPlug.position.copy(V(sock[0], sock[1], sock[2] + 8));
  buildStockCables(state, sock);
  // Own layouts: the 12V-2x6 goes to this card's socket; its length is in the PSU note.
  const len = { ...buildOwn12v(sock), ...ownLen };
  if (!isStock()) notes.varNote.textContent = tf('own', { v: state.psu, cab: tf(state.psu === 'A' ? 'pwrA' : 'pwrB', len) });
  if (reduce) updParticles(0.35);
}

const aioLayout = (): AioLayout => layoutOf(state);

/** AIO layout for the PSU mount: radiator, fittings, tubes, top fans; the rear 120 becomes 15 mm with rear tubes. */
function applyAio(): void {
  const air = isAir();
  const L = aioLayout(), own = L === 'own';
  const gap = layoutAio(L, RAM.z0 + state.ramH);
  const dx = fanX0(air ? 'air' : L) - fanX0('own'), dy = air ? AIR_LIFT : 0;
  for (const g of [topG('lw120'), topG('zb240')]) {
    // On the radiator's pattern for the layout, or without it on the bracket (rules/topMount.ts), screws shown there.
    g.position.x = dx / 100;
    g.position.y = dy / 100;
    g.getObjectByName('airScrews')!.visible = air;
  }
  // Fan cables from where the frames now stand.
  buildTopCables(state.top, dx, dy, fanX0('air', 140));
  buildBotCables(state.bot);
  const slim = !air && L === 'rear';
  for (const r of rearFans) {
    r.o.scale.z = slim ? 15 / r.t : 1;
    r.o.position.x = slim ? (REAR_FAN.x0 + 7.5) / 100 - 1.85 : r.x0;
  }
  if (slim && (state.rear === 'zb120' || state.rear === 'lw120')) lblEls[LBL.rear].textContent += t('slim');
  if (!pumpTxt) {
    pumpTxt = lblEls[LBL.pump].textContent!;
    pumpPos = labelPos[LBL.pump].clone();
  }
  if (air) {
    const d = state.cooler === 'air2' ? dualBoxes(state) : null, h = d ? d.top : state.coolerH;
    lblEls[LBL.pump].textContent = d ? tf('lblCooler2', { h: d.h, n: state.coolFans }) : tf('lblCooler', { h });
    labelPos[LBL.pump].copy(coolerLabelAt(h));
  } else {
    lblEls[LBL.pump].textContent = L === 'rear' ? t('pumpRear') : pumpTxt;
    labelPos[LBL.pump].copy(pumpPos!);
  }
  notes.aioNote.textContent = air || own ? '' : L === 'rear' ? tf('aioRear', { g: Math.floor(gap as number) }) : t('aioFront');
  notes.aioNote.textContent += aioClash();
  // Top fans against the rear fan at the rear top corner: their frames, whatever the panel shows.
  const corner = cornerOverlap(state);
  if (corner > CLASH_MIN) notes.aioNote.textContent += tf('clRearTop', { d: Math.round(corner * 10) / 10 });
}

/** The stock PSU's solid parts as boxes, case mm: its meshes but the rotors and the drawn zones (check/clash.ts counts
 *  the same parts). */
function psuSolid(): Box[] {
  const out: Box[] = [];
  PSG.updateMatrixWorld(true);
  const walk = (o: THREE.Object3D): void => {
    if (o.userData.rotor) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.material as THREE.Material).depthWrite !== false) {
      const b = new THREE.Box3().setFromObject(m), [x0, y0, z0] = toMm(b.min), [x1, y1, z1] = toMm(b.max);
      out.push({ x0, x1, y0, y1, z0, z1 });
    }
    o.children.forEach(walk);
  };
  walk(PSG);
  return out;
}

/** Model check of the stock PSU (check/clash.ts). Where the manual's table allows the position and the top fans'
 *  frames clear the PSU within the radiator's unmeasured end lengths (rules/topMount.ts endsSoft), their clash is a
 *  '!' with that reason, provided nothing else collides; otherwise the check as it is. */
function aioClash(): string {
  const s = state;
  if (!isStock() || s.cooler !== 'aio' || (s.top !== 'zb240' && s.top !== 'lw120')) return psuClash();
  const f = fansIntoPsu(s.top, aioLayout(), psuSolid());
  if (!endsSoft(inTable(s), f)) return psuClash();
  const top = s.top;
  s.top = 'none'; // the same check without the top fans
  const rest = psuClash();
  s.top = top;
  if (rest !== t('clOk') + t('clNote')) return psuClash();
  return tf('clEnds', { d: Math.round(f.now * 10) / 10, s: f.need as number }) + t('clNote');
}

/** Manual compatibility note. */
function applyCompat(): void {
  const L = compat(state, curGpu()).map((l) => render(l.k, l.p));
  if (state.slot === 2) L.push(t('slot2Note'));
  notes.cfgNote.textContent = L.length ? t('cHead') + '\n' + L.join('\n') : '';
}

/** Everything. */
export function update(): void {
  const { psu, pos } = state, stock = isStock(), on = modG('psu').visible;
  modG('psuA').visible = on && psu === 'A';
  modG('psuB').visible = on && psu === 'B';
  PSG.visible = on && stock;
  pwrA.visible = psu === 'A';
  pwrB.visible = psu === 'B';
  PHIDE.psu = stock;
  buildStockPsu();
  setBaffleScrews(baffleScrews(state)); // the pair at bracket A's row screws into its tab (owner)
  const mode = t(('m' + psu) as Key).split(' (')[0];
  const fanSide = t(state.psuFan === 'out' ? 'fanOut' : 'fanIn');
  const psuLbl = lblEls[LBL.psu];
  if (!stock) {
    labelPos[LBL.psu].set(1.49, 1.52, -0.07);
    psuLbl.textContent = t(psu === 'A' ? 'lblPsuA' : 'lblPsuB');
  } else {
    const g = psuGeom(state);
    labelPos[LBL.psu].copy(V((g.x0 + g.x1) / 2, g.y1 + 12, (g.z0 + g.z1) / 2));
    psuLbl.textContent = psu === 'SFXS' ? t('lblPsuSide') : tf('lblPsuS', { mode: psu === 'ATX' ? 'ATX ' + state.atxLen / 10 + ' ' + t('cm') : 'SFX', pos });
    if (psu === 'SFXS') notes.varNote.textContent = tf('stockS', { mode }) + t(state.psuFan === 'out' ? 'fanOutS' : 'fanInS');
    else {
      const row = t(ROW_KEY[topRow(state)]);
      notes.varNote.textContent =
        tf('stock', { mode, top: Math.round(g.y1), pos }) + (inTable(state) ? tf('tblOk', { row }) : tf('tblBad', { row, ok: okPos(state), pos })) + fanSide;
    }
  }
  rows.len.style.display = psu === 'ATX' ? '' : 'none';
  rows.pos.style.display = psu === 'ATX' || psu === 'SFXV' ? '' : 'none';
  rows.pf.style.display = stock ? '' : 'none';
  setCaseColor(state.caseColor); // before the GPU support, which is rebuilt in its colour
  applyCooler();
  applyFans();
  applyDrive();
  applyGpu();
  applyAio();
  applyCompat();
  writeHash();
}

/** Keep the configuration in the address: a link to share, and it survives the language switch. */
function writeHash(): void {
  const h = stateToHash(state);
  if (h === location.hash || (!h && !location.hash)) return;
  try {
    history.replaceState(null, '', location.pathname + location.search + h);
  } catch {
    location.replace(h || '#');
  }
}
