// Jonsbo Z20 build — 1:1 3D model. Entry: build the scene, wire the side panel, run the loop.
import './style.css';
import { Box3 } from 'three';
import { scene, renderer, camera, camUpd, cam, reduce, modG, spins, updRGB, rgbRings, MODS } from './core/world';
import { initControls } from './core/controls';
import { lang, switchLang, t } from './i18n';
import { buildShell, caseG, filters } from './parts/shell';
import { buildBoard } from './parts/board';
import { buildAio } from './parts/aio';
import { buildFanCables, buildPowerCables, cabG, pwrG } from './parts/cables';
import { buildOwnPsu } from './parts/psu';
import { buildRam } from './parts/ram';
import { buildFans } from './parts/fanSet';
import { buildGpuGroups, clashG, partG } from './parts/gpu';
import { coolerG } from './parts/cooler';
import './parts/drives';
import { buildParticles, updParticles, points } from './sim/particles';
import { updLabels, labelsState, labelPos } from './ui/labels';
import * as P from './ui/panel';
import { state, DEFAULT, FAN_SETS, stateFromHash, stateToHash, normalize, type State, type FanSet } from './config/state';
import { update } from './config/apply';

const VERSION = 'v49';

P.fillStatic();
document.documentElement.lang = lang;
(document.getElementById('footer') as HTMLElement).textContent = t('footer').replace('{ver}', VERSION);

buildShell();
buildBoard();
buildAio();
buildFanCables();
buildPowerCables();
buildGpuGroups();
buildOwnPsu();
buildRam();
buildFans();
buildParticles();
initControls();
normalize(Object.assign(state, stateFromHash(location.hash)));
P.buildPanel();
P.syncPanel();
// The 'aio' checkbox holds the CPU cooling: the AIO parts or the tower cooler.
modG('aio').add(modG('aioW'), coolerG);

// Static checkboxes.
const on = (id: string, f: (v: boolean) => void) =>
  (document.getElementById(id) as HTMLInputElement).addEventListener('change', (e) => f((e.target as HTMLInputElement).checked));
on('flowChk', (v) => (points.visible = v));
on('shellChk', (v) => (caseG.visible = v));
on('filtChk', (v) => filters.forEach((m) => (m.visible = v)));
on('cabChk', (v) => (cabG.visible = v));
on('pwrChk', (v) => (pwrG.visible = v));
on('lblChk', (v) => (labelsState.show = v));
document.querySelectorAll<HTMLInputElement>('input[data-mod]').forEach((el) =>
  el.addEventListener('change', () => {
    modG(el.dataset.mod as string).visible = el.checked;
    update();
  }),
);
// Show panel groups: the heading's checkbox switches its group; it shows checked / mixed / clear for the items.
const items = (root: ParentNode) => Array.from(root.querySelectorAll<HTMLInputElement>('.checks input[type=checkbox]'));
const setItem = (el: HTMLInputElement, on: boolean) => {
  if (el.checked !== on) {
    el.checked = on;
    el.dispatchEvent(new Event('change'));
  }
};
const syncGroups = () =>
  document.querySelectorAll<HTMLElement>('#secShow .grp').forEach((grp) => {
    const all = grp.querySelector('.grpAll') as HTMLInputElement, its = items(grp), n = its.filter((el) => el.checked).length;
    all.checked = n === its.length;
    all.indeterminate = n > 0 && n < its.length;
  });
document.querySelectorAll<HTMLElement>('#secShow .grp').forEach((grp) => {
  const all = grp.querySelector('.grpAll') as HTMLInputElement;
  // Read the master once: each item's change re-syncs it (to "mixed" after the first one).
  all.addEventListener('change', () => {
    const on = all.checked;
    items(grp).forEach((el) => setItem(el, on));
    syncGroups();
  });
  items(grp).forEach((el) => el.addEventListener('change', syncGroups));
});
(document.getElementById('allBtn') as HTMLButtonElement).addEventListener('click', () => {
  items(document.getElementById('secShow') as HTMLElement).forEach((el) => setItem(el, true));
});
// Case only: the shell, both side panels, the handle, the removable case parts, the tray and frame; everything else off.
const CASE_ONLY = new Set(['shellChk', 'filtChk', 'lblChk', 'sideR', 'glass', 'handle', 'topBr', 'psuBr', 'baffle', 'pciPlate', 'pciStrip', 'pciCov', 'straps', 'feet', 'frame']);
(document.getElementById('caseBtn') as HTMLButtonElement).addEventListener('click', () => {
  items(document.getElementById('secShow') as HTMLElement).forEach((el) => setItem(el, CASE_ONLY.has(el.id || el.dataset.mod || '')));
});
(document.getElementById('langBtn') as HTMLButtonElement).addEventListener('click', () => switchLang(stateToHash(state)));

// Side panel: every control writes its state field and redraws.
function bind<K extends keyof State>(el: HTMLSelectElement | HTMLInputElement, key: K, conv: (v: string) => State[K]): void {
  el.addEventListener(el instanceof HTMLInputElement ? 'input' : 'change', () => {
    state[key] = conv(el.value);
    update();
  });
}
const str = (v: string) => v as never;
bind(P.psuSel, 'psu', str);
bind(P.lenSel, 'atxLen', Number);
bind(P.posSel, 'pos', str);
bind(P.pfSel, 'psuFan', str);
bind(P.flowSel, 'airflow', str);
bind(P.cpuSel, 'cpu', str);
bind(P.coolSel, 'cooler', (v) => {
  // The 240 AIO takes 120 fans only (manual p. 13).
  state.top = normalize({ ...state, cooler: v as State['cooler'] }).top;
  P.topSel.value = state.top;
  return v as State['cooler'];
});
// One height field: the single tower's or the dual tower's own height.
P.coolH.addEventListener('input', () => {
  state[state.cooler === 'air2' ? 'coolerH2' : 'coolerH'] = +P.coolH.value || 0;
  update();
});
bind(P.fansSel, 'coolFans', (v) => (+v === 1 ? 1 : 2));
bind(P.capSel, 'coolCap', (v) => v === '1');
bind(P.raiseIn, 'coolRaise', (v) => +v || 0);
bind(P.clrIn, 'coolClr', (v) => +v || 0);
bind(P.ramIn, 'ramH', (v) => +v || 0);
// Numbers stay as typed while editing; on commit they are brought into range.
for (const e of [P.coolH, P.raiseIn, P.clrIn, P.ramIn])
  e.addEventListener('change', () => {
    normalize(state);
    P.syncPanel();
    update();
  });
bind(P.topSel, 'top', str);
bind(P.rearSel, 'rear', str);
bind(P.botSel, 'bot', str);
bind(P.frontSel, 'front', str);
bind(P.gpuSel, 'gpu', str);
bind(P.slotSel, 'slot', (v) => (+v === 2 ? 2 : 1));
bind(P.supSel, 'gpuSup', str);
bind(P.driveSel, 'drive', str);
bind(P.caseSel, 'caseColor', str);
bind(P.cIn.cL, 'cL', (v) => +v || 0);
bind(P.cIn.cH, 'cH', (v) => +v || 0);
bind(P.cIn.cT, 'cT', (v) => +v || 0);
P.setSel.addEventListener('change', () => {
  const f = FAN_SETS[P.setSel.value as FanSet];
  if (!f) return;
  Object.assign(state, f);
  P.topSel.value = f.top;
  P.rearSel.value = f.rear;
  P.botSel.value = f.bot;
  P.frontSel.value = f.front;
  update();
});

update();

if (reduce) {
  updParticles(0);
  updRGB(0.35);
}
let last = performance.now(), T = 0.35;
function frame(now: number): void {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // never negative (headless clocks can step back)
  last = now;
  if (cam.auto) cam.theta += dt * 0.12;
  if (!reduce) {
    T += dt;
    for (const s of spins) s.bl.rotation.z += s.spd * dt;
    updParticles(T);
    updRGB(T);
  }
  camUpd();
  renderer.render(scene, camera);
  updLabels();
  requestAnimationFrame(frame);
}
camUpd();
requestAnimationFrame(frame);

// Test hook (used by the headless check and the README renders; harmless for visitors).
(window as unknown as { __z20: unknown }).__z20 = { THREE: { Box3 }, scene, state, DEFAULT, FAN_SETS, update, labelPos, clashG, partG, MODS, caseG, cam, renderer, cabG, pwrG, points, spins, rgbRings };
