// Fan wiring note: the owner's two sets in the own layouts keep their full texts; anything else is composed per slot.
// Headers of the MSI MAG B850M Mortar WiFi (Z20_PROJECT.md, section 9). Pure, unit-tested.
import { fanSetOf, isStock, type State } from '../config/state';
import type { Key } from '../i18n/ru';
import type { Param } from './manual';

export interface Seg { k: Key; p?: Record<string, Param> }

export function wiring(s: State): Seg[] {
  const set = fanSetOf(s);
  if (set && s.cooler === 'aio' && !isStock(s)) return [{ k: set === 'N' ? 'fanNoteN' : 'fanNoteC' }];
  const out: Seg[] = [{ k: 'wHead' }];
  const head = s.cooler === 'aio' ? 'CPU_FAN1' : 'PUMP_SYS1';
  if (s.cooler !== 'aio') out.push({ k: s.cooler === 'air2' && s.coolFans === 2 ? 'wCooler2' : 'wCooler' });
  if (s.top === 'zb240') out.push({ k: 'wTopZB', p: { h: head } });
  else if (s.top !== 'none') out.push({ k: 'wTopLW', p: { s: s.top === 'lw140' ? 140 : 120, h: head } });
  if (s.rear === 'zb120') out.push({ k: 'wRearZB' });
  else if (s.rear === 'lw120') out.push({ k: 'wRearLW' });
  else if (s.rear === 'f92') out.push({ k: 'wRear92' });
  if (s.front === 'lw140' && !isStock(s)) out.push({ k: 'wFront' });
  if (s.bot === 'zb240') out.push({ k: 'wBotZB' });
  else if (s.bot === 'lw140x2' || s.bot === 'lw120x2') out.push({ k: 'wBotLW2', p: { s: s.bot === 'lw140x2' ? 140 : 120 } });
  else if (s.bot !== 'none') out.push({ k: 'wBotLW1', p: { s: s.bot === 'lw140' ? 140 : 120 } });
  if (!isStock(s)) out.push({ k: 'wPsu' });
  return out;
}
