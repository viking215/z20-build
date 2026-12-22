// What the side panel has selected. Pure data: imported by the rules (unit-tested) and by the 3D code.
import { GPUS } from '../rules/gpus';
import { DUAL, RAM } from '../rules/geom';

export type PsuMode = 'A' | 'B' | 'ATX' | 'SFXV' | 'SFXS';
export type Pos = 'P1' | 'P2' | 'P3' | 'P4';
export type PsuFanSide = 'out' | 'in';
/** CPU cooling: the AIO 240 on the top bracket, or a single / dual tower air cooler (top bracket then holds fans only). */
export type Cooler = 'aio' | 'air' | 'air2';
export type TopFan = 'zb240' | 'lw120' | 'lw140' | 'none';
export type RearFan = 'zb120' | 'lw120' | 'f92' | 'none';
export type BotFan = 'zb240' | 'lw140x2' | 'lw120x2' | 'lw140' | 'lw120' | 'none';
export type FrontFan = 'lw140' | 'none';
/** Airflow: 'std' — rear fan exhaust; 'rearIn' — rear fan intake through the CPU cooler, top fans exhaust, bottom
 *  intake (the owner's scheme for a PSU at the front). */
export type Airflow = 'std' | 'rearIn';
/** Manual ch. 6–7: 2.5" SSD on the side or on the bottom, 3.5" HDD standard (7.A) or additional (7.B) mode. */
export type Drive = 'none' | 'ssdSide' | 'ssdBot' | 'hddStd' | 'hddAdd';
/** Manual ch. 9: graphics card support bracket, standard (9.A) or low (9.B) position. */
export type GpuSup = 'none' | 'std' | 'low';
/** Colour version of the case (core/world.ts SCHEMES). */
export type CaseColor = 'black' | 'orange' | 'pink';
/** CPU platform: sets the tower cooler limit (manual p. 2: AMD 163, Intel 164). */
export type Cpu = 'amd' | 'intel';
export type Slot = 1 | 2;

export interface State {
  /** A/B: own layouts (SFX on the floor). ATX / SFXV: vertical on the stock bracket (manual 3.A). SFXS: SFX on the side of the bay rails, rear face to the mesh (3.B). */
  psu: PsuMode;
  /** ATX length, mm. */
  atxLen: number;
  pos: Pos;
  /** Stock mounts: does the PSU fan take air from outside the case or from inside. */
  psuFan: PsuFanSide;
  cooler: Cooler;
  /** CPU platform (rules/geom.ts COOLER_MAX). */
  cpu: Cpu;
  /** Tower cooler height, mm (from the CPU). */
  coolerH: number;
  /** Dual tower height, mm (from the CPU; pipe ends included). */
  coolerH2: number;
  /** Dual tower: 1 fan (between the stacks) or 2 (and one on the front stack). */
  coolFans: 1 | 2;
  /** Dual tower: front fan raised on its clips over tall RAM, mm. */
  coolRaise: number;
  /** Dual tower: RAM clearance per the cooler's spec, i.e. the tallest module under the front fan, mm. */
  coolClr: number;
  /** Dual tower: covers on top of the stacks. */
  coolCap: boolean;
  /** RAM module height, mm. */
  ramH: number;
  top: TopFan;
  rear: RearFan;
  bot: BotFan;
  front: FrontFan;
  airflow: Airflow;
  gpu: string;
  /** Case PCIe slot of the card (manual p. 11): 1 = top, 2 = one slot lower. */
  slot: Slot;
  drive: Drive;
  gpuSup: GpuSup;
  caseColor: CaseColor;
  /** Own card ('custom'): length, height, thickness, mm. */
  cL: number;
  cH: number;
  cT: number;
}

export const DEFAULT: State = {
  psu: 'SFXV', // SFX on the stock bracket through adapter S (manual 3.A): the classic layout, at P3 (owner, 21.12.2026; his own layouts are A and B)
  atxLen: 140,
  pos: 'P3',
  psuFan: 'out',
  cooler: 'aio',
  cpu: 'amd', // the owner's Ryzen
  coolerH: 155,
  coolerH2: 155,
  coolFans: 2,
  coolRaise: 0,
  coolClr: DUAL.clr,
  coolCap: true,
  ramH: RAM.h,
  top: 'zb240',
  rear: 'zb120',
  bot: 'zb240',
  front: 'lw140',
  airflow: 'std',
  gpu: 'fe5080',
  slot: 1,
  drive: 'none',
  gpuSup: 'none',
  caseColor: 'black', // the owner's case
  cL: 280,
  cH: 120,
  cT: 50,
};

/** The owner's own build: his PSU layout A (SFX on the floor; position P2 in the stock modes) and the RTX 5070 FE, the
 *  rest as DEFAULT (which it was until 21.12.2026). The unit tests check his build with it. */
export const OWNER: State = { ...DEFAULT, psu: 'A', pos: 'P2', gpu: 'fe5070' };

export const state: State = { ...DEFAULT };

/** The owner's two fan sets: C = current Jonsbo ZB, N = planned be quiet! Light Wings. */
export const FAN_SETS = {
  C: { top: 'zb240', rear: 'zb120', bot: 'zb240', front: 'lw140' },
  N: { top: 'lw120', rear: 'lw120', bot: 'lw140x2', front: 'lw140' },
} as const satisfies Record<string, Pick<State, 'top' | 'rear' | 'bot' | 'front'>>;
export type FanSet = keyof typeof FAN_SETS;

/** Which of the owner's sets the slots match, or '' for a mixed choice. */
export function fanSetOf(s: Pick<State, 'top' | 'rear' | 'bot' | 'front'>): FanSet | '' {
  for (const k of Object.keys(FAN_SETS) as FanSet[]) {
    const f = FAN_SETS[k];
    if (f.top === s.top && f.rear === s.rear && f.bot === s.bot && f.front === s.front) return k;
  }
  return '';
}

export const isStock = (s: Pick<State, 'psu'> = state) => s.psu !== 'A' && s.psu !== 'B';
/** A tower cooler (single or dual) instead of the AIO. */
export const isAir = (s: Pick<State, 'cooler'> = state) => s.cooler !== 'aio';

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
/** Combinations the panel does not allow: the 240 AIO takes 120 fans only (manual p. 13); a dual tower no lower
 *  than DUAL.hMin, its front fan raised within its clips, clearance and RAM height within the panel ranges
 *  (rules/geom.ts DUAL, RAM; a clearance the height cannot take is kept, the model uses clrTop and says so). Fixes s
 *  in place. */
export function normalize(s: State): State {
  if (s.cooler === 'aio' && s.top === 'lw140') s.top = 'lw120';
  s.coolerH2 = Math.max(s.coolerH2, DUAL.hMin);
  s.coolRaise = clamp(s.coolRaise, 0, DUAL.raiseMax);
  s.coolClr = clamp(s.coolClr, DUAL.clrMin, DUAL.clrMax);
  s.ramH = clamp(s.ramH, RAM.hMin, RAM.hMax);
  return s;
}

/** The configuration as an address part: only the fields that differ from DEFAULT; '' for DEFAULT. */
export function stateToHash(s: State): string {
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(DEFAULT) as (keyof State)[]) if (s[k] !== DEFAULT[k]) o[k] = s[k];
  return Object.keys(o).length ? '#s=' + encodeURIComponent(JSON.stringify(o)) : '';
}

/** Read a configuration from the address (#s={"psu":"ATX",...}); unknown keys and wrong types are ignored. */
export function stateFromHash(hash: string): Partial<State> {
  const m = /^#s=(.*)$/.exec(hash);
  if (!m) return {};
  let o: unknown;
  try {
    o = JSON.parse(decodeURIComponent(m[1]));
  } catch {
    return {};
  }
  const out: Partial<State> = {};
  if (o && typeof o === 'object')
    for (const [k, v] of Object.entries(o)) {
      if (!(k in DEFAULT) || typeof v !== typeof DEFAULT[k as keyof State]) continue;
      const allowed = CHOICES[k as keyof State];
      if (allowed && !allowed.includes(v as never)) continue;
      if (typeof v === 'number' && !(v > 0 && v < 1000)) continue;
      (out as Record<string, unknown>)[k] = v;
    }
  return out;
}

/** Allowed values of the choice fields. */
export const CHOICES: Partial<Record<keyof State, readonly (string | number)[]>> = {
  psu: ['A', 'B', 'ATX', 'SFXV', 'SFXS'],
  atxLen: [130, 140, 150, 160, 170, 180],
  pos: ['P1', 'P2', 'P3', 'P4'],
  psuFan: ['out', 'in'],
  cooler: ['aio', 'air', 'air2'],
  cpu: ['amd', 'intel'],
  coolFans: [1, 2],
  top: ['zb240', 'lw120', 'lw140', 'none'],
  rear: ['zb120', 'lw120', 'f92', 'none'],
  bot: ['zb240', 'lw140x2', 'lw120x2', 'lw140', 'lw120', 'none'],
  front: ['lw140', 'none'],
  airflow: ['std', 'rearIn'],
  slot: [1, 2],
  drive: ['none', 'ssdSide', 'ssdBot', 'hddStd', 'hddAdd'],
  gpuSup: ['none', 'std', 'low'],
  caseColor: ['black', 'orange', 'pink'],
  gpu: GPUS.map((g) => g.id),
};
