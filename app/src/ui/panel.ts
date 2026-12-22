// Side panel: PSU, cooling (CPU cooler and every fan slot), graphics card (slot, support bracket), drives.
// Static checkboxes and buttons live in index.html.
import { t, nf, type Key } from '../i18n';
import { state, type PsuMode } from '../config/state';
import { GPUS } from '../rules/gpus';
import { DUAL, RAM } from '../rules/geom';
import { TOP_OPTS, REAR_OPTS, BOT_OPTS } from '../parts/fanSet';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>, txt?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (txt !== undefined) e.textContent = txt;
  return e;
}
function sel(id: string, opts: [string | number, string][], val: string | number): HTMLSelectElement {
  const s = el('select', { id });
  for (const o of opts) {
    const op = el('option', { value: String(o[0]) }, o[1]);
    if (o[0] == val) op.selected = true;
    s.appendChild(op);
  }
  return s;
}
/** Labelled row in the panel. */
function fld(label: Key, ...ctl: HTMLElement[]): HTMLLabelElement {
  const l = el('label', { class: 'fld' });
  l.append(el('span', {}, t(label)), ...ctl);
  return l;
}

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const notes = {
  varNote: byId<HTMLDivElement>('varNote'),
  aioNote: byId<HTMLDivElement>('aioNote'),
  gpuNote: byId<HTMLDivElement>('gpuNote'),
  cfgNote: byId<HTMLDivElement>('cfgNote'),
  fanNote: byId<HTMLDivElement>('fanNote'),
};

const PSU_MODES: PsuMode[] = ['A', 'B', 'ATX', 'SFXV', 'SFXS'];
const O = (k: Key) => t(k);
export const psuSel = sel('psuSel', PSU_MODES.map((k) => [k, t(('m' + k) as Key)]), state.psu);
export const lenSel = sel('atxLen', [130, 140, 150, 160, 170, 180].map((v) => [v, (v === 130 ? '≤' : '') + v / 10 + ' ' + t('cm')]), state.atxLen);
export const posSel = sel('psuPos', ['P1', 'P2', 'P3', 'P4'].map((v) => [v, v]), state.pos);
export const pfSel = sel('psuFan', [['out', t('pfOutS')], ['in', t('pfInS')]], state.psuFan);

export const coolSel = sel('coolSel', [['aio', O('coolAio')], ['air', O('coolAir')], ['air2', O('coolAir2')]], state.cooler);
export const cpuSel = sel('cpuSel', [['amd', O('cpuAmd')], ['intel', O('cpuIntel')]], state.cpu);
export const coolH = el('input', { id: 'coolH', type: 'number', min: '60', max: '200', step: '1', value: String(state.cooler === 'air2' ? state.coolerH2 : state.coolerH) });
export const fansSel = sel('coolFans', [[1, O('cf1')], [2, O('cf2')]], state.coolFans);
export const capSel = sel('coolCap', [['1', O('capOn')], ['0', O('capOff')]], state.coolCap ? '1' : '0');
export const raiseIn = el('input', { id: 'coolRaise', type: 'number', min: '0', max: String(DUAL.raiseMax), step: '1', value: String(state.coolRaise) });
export const clrIn = el('input', { id: 'coolClr', type: 'number', min: String(DUAL.clrMin), max: String(DUAL.clrMax), step: '1', value: String(state.coolClr) });
export const ramIn = el('input', { id: 'ramH', type: 'number', min: String(RAM.hMin), max: String(RAM.hMax), step: '0.5', value: String(state.ramH) });
export const setSel = sel('setSel', [['C', O('fanC')], ['N', O('fanN')], ['', O('setX')]], 'C');
const TOP_TXT: Record<string, Key> = { zb240: 'oZB240', lw120: 'oLW120x2', lw140: 'oLW140x2', none: 'oNone' };
const REAR_TXT: Record<string, Key> = { zb120: 'oZB120', lw120: 'oLW120', f92: 'oF92', none: 'oNoneFilter' };
const BOT_TXT: Record<string, Key> = { zb240: 'oZB240BR', lw140x2: 'oLW140x2R', lw120x2: 'oLW120x2', lw140: 'oLW140R', lw120: 'oLW120b', none: 'oNone' };
export const topSel = sel('topSel', TOP_OPTS.map((o) => [o, O(TOP_TXT[o])]), state.top);
export const rearSel = sel('rearSel', REAR_OPTS.map((o) => [o, O(REAR_TXT[o])]), state.rear);
export const botSel = sel('botSel', BOT_OPTS.map((o) => [o, O(BOT_TXT[o])]), state.bot);
export const frontSel = sel('frontSel', [['lw140', O('oLW140F')], ['none', O('oNone')]], state.front);
export const flowSel = sel('flowSel', [['std', O('flowStd')], ['rearIn', O('flowRear')]], state.airflow);
export const frontHint = el('div', { class: 'sub' }, t('frontStock'));

export const gpuSel = sel('gpuSel', GPUS.map((c) => [c.id, c.id === 'custom' ? t('custom') : c.name + ' · ' + nf(c.L) + '×' + nf(c.H) + '×' + nf(c.T)]), state.gpu);
export const custBox = el('div', { class: 'fld' });
export const cIn = {} as Record<'cL' | 'cH' | 'cT', HTMLInputElement>;
export const slotSel = sel('slotSel', [[1, O('slot1')], [2, O('slot2')]], state.slot);
export const supSel = sel('supSel', [['none', O('supNone')], ['std', O('supStd')], ['low', O('supLow')]], state.gpuSup);
export const caseSel = sel('caseSel', [['black', O('caseBlack')], ['orange', O('caseOrange')], ['pink', O('casePink')]], state.caseColor);
export const driveSel = sel('driveSel', [['none', O('drvNone')], ['ssdSide', O('drvSsdSide')], ['ssdBot', O('drvSsdBot')], ['hddStd', O('drvHddStd')], ['hddAdd', O('drvHddAdd')]], state.drive);

/** Rows that show or hide with the choice. */
export const rows = {} as Record<'len' | 'pos' | 'pf' | 'cpu' | 'coolH' | 'coolFans' | 'coolCap' | 'coolClr' | 'coolRaise' | 'front', HTMLElement>;

export function buildPanel(): void {
  rows.len = fld('len', lenSel);
  rows.pos = fld('pos', posSel);
  rows.pf = fld('fPfan', pfSel);
  byId('secPsu').append(fld('fMode', psuSel), rows.len, rows.pos, rows.pf);

  rows.cpu = fld('fCpu', cpuSel);
  rows.coolH = fld('fCoolH', coolH);
  rows.coolFans = fld('fCoolFans', fansSel);
  rows.coolCap = fld('fCoolCap', capSel);
  rows.coolClr = fld('fCoolClr', clrIn);
  rows.coolRaise = fld('fCoolRaise', raiseIn);
  rows.front = fld('fFront', frontSel);
  byId('secCool').append(fld('fCooler', coolSel), rows.cpu, rows.coolH, rows.coolFans, rows.coolCap, rows.coolClr, rows.coolRaise, fld('fRamH', ramIn), fld('fSet', setSel), fld('fTop', topSel), fld('fRear', rearSel), fld('fBot', botSel), rows.front, frontHint, fld('fFlow', flowSel));

  const dims = el('div', { class: 'dims' });
  (['cL', 'cH', 'cT'] as const).forEach((k) => {
    const i = el('input', { type: 'number', min: '1', max: '400', step: '0.5', value: String(state[k]), title: t(k), 'aria-label': t(k), placeholder: t(k) });
    cIn[k] = i;
    dims.appendChild(i);
  });
  custBox.append(el('span', {}, t('cL') + ' × ' + t('cH') + ' × ' + t('cT') + ', ' + t('mmU')), dims);
  byId('secGpu').append(fld('fCard', gpuSel), custBox, fld('fSlot', slotSel), fld('fSup', supSel));
  byId('secDrive').append(fld('fDrive', driveSel));
  byId('secCase').append(fld('fCase', caseSel));
}

/** Fill static texts marked with data-t="key". */
export function fillStatic(): void {
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t as Key)));
  document.title = t('title');
}

/** Put the state into the controls (after loading it from the address or a preset). */
export function syncPanel(): void {
  const pairs: [HTMLSelectElement | HTMLInputElement, string | number][] = [
    [psuSel, state.psu], [lenSel, state.atxLen], [posSel, state.pos], [pfSel, state.psuFan], [coolSel, state.cooler], [cpuSel, state.cpu],
    [coolH, state.cooler === 'air2' ? state.coolerH2 : state.coolerH], [fansSel, state.coolFans], [capSel, state.coolCap ? '1' : '0'], [raiseIn, state.coolRaise], [clrIn, state.coolClr], [ramIn, state.ramH],
    [topSel, state.top], [rearSel, state.rear], [botSel, state.bot], [frontSel, state.front], [flowSel, state.airflow], [gpuSel, state.gpu], [slotSel, state.slot],
    [supSel, state.gpuSup], [driveSel, state.drive], [caseSel, state.caseColor], [cIn.cL, state.cL], [cIn.cH, state.cH], [cIn.cT, state.cT],
  ];
  for (const [e, v] of pairs) e.value = String(v);
}
