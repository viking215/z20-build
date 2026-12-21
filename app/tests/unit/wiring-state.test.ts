import { describe, it, expect } from 'vitest';
import { wiring } from '../../src/rules/wiring';
import { DEFAULT, OWNER, FAN_SETS, fanSetOf, isStock, stateFromHash, stateToHash, normalize, type State } from '../../src/config/state';

const S = (o: Partial<State> = {}): State => ({ ...OWNER, ...o });
const ks = (s: State) => wiring(s).map((w) => w.k);

describe('wiring', () => {
  it('owner’s sets keep their full texts', () => {
    expect(ks(S())).toEqual(['fanNoteC']);
    expect(ks(S(FAN_SETS.N))).toEqual(['fanNoteN']);
  });
  it('air cooler: cooler on CPU_FAN1, top fans on the free pump header', () => {
    const w = wiring(S({ cooler: 'air' }));
    expect(w.map((x) => x.k)).toEqual(['wHead', 'wCooler', 'wTopZB', 'wRearZB', 'wFront', 'wBotZB', 'wPsu']);
    expect(w[2].p).toEqual({ h: 'PUMP_SYS1' });
  });
  it('mixed slots', () => {
    const w = wiring(S({ top: 'lw120', bot: 'lw120x2', rear: 'f92' }));
    expect(w.map((x) => x.k)).toEqual(['wHead', 'wTopLW', 'wRear92', 'wFront', 'wBotLW2', 'wPsu']);
    expect(w[1].p).toEqual({ s: 120, h: 'CPU_FAN1' });
    expect(w[4].p).toEqual({ s: 120 });
    expect(wiring(S({ cooler: 'air', top: 'lw140', bot: 'lw140x2', rear: 'lw120' })).find((x) => x.k === 'wTopLW')?.p).toEqual({ s: 140, h: 'PUMP_SYS1' });
    expect(wiring(S({ bot: 'lw140', rear: 'lw120' })).find((x) => x.k === 'wBotLW1')?.p).toEqual({ s: 140 });
    expect(wiring(S({ bot: 'lw120' })).find((x) => x.k === 'wBotLW1')?.p).toEqual({ s: 120 });
    expect(ks(S({ bot: 'lw140x2', rear: 'none' }))).toContain('wBotLW2');
    expect(ks(S({ rear: 'lw120', bot: 'none' }))).toEqual(['wHead', 'wTopZB', 'wRearLW', 'wFront', 'wPsu']);
  });
  it('stock mounts: no front fan, no PSU fan header', () => {
    expect(ks(S({ psu: 'ATX', top: 'none', rear: 'none', bot: 'none' }))).toEqual(['wHead']);
  });
});

describe('state', () => {
  it('fan set detection', () => {
    expect(fanSetOf(DEFAULT)).toBe('C');
    expect(fanSetOf({ ...DEFAULT, ...FAN_SETS.N })).toBe('N');
    expect(fanSetOf({ ...DEFAULT, top: 'none' })).toBe('');
  });
  it('stock mounts', () => {
    expect(isStock({ psu: 'A' })).toBe(false);
    expect(isStock({ psu: 'SFXS' })).toBe(true);
    expect(isStock()).toBe(true); // the default: SFX on the stock bracket
    expect(isStock(OWNER)).toBe(false);
    expect([DEFAULT.psu, DEFAULT.pos, DEFAULT.gpu, OWNER.psu, OWNER.pos, OWNER.gpu]).toEqual(['SFXV', 'P3', 'fe5080', 'A', 'P2', 'fe5070']);
  });
  it('configuration from the address', () => {
    const h = (o: unknown) => '#s=' + encodeURIComponent(JSON.stringify(o));
    expect(stateFromHash(h({ psu: 'ATX', atxLen: 160, slot: 2, gpu: 'fe5090' }))).toEqual({ psu: 'ATX', atxLen: 160, slot: 2, gpu: 'fe5090' });
    expect(stateFromHash(h({ psu: 'XL', atxLen: 145, slot: '2', foo: 1, coolerH: -5 }))).toEqual({});
    expect(stateFromHash(h({ coolerH: 150 }))).toEqual({ coolerH: 150 });
    expect(stateFromHash('#s=%7Bbroken')).toEqual({});
    expect(stateFromHash(h(null))).toEqual({});
    expect(stateFromHash('#other')).toEqual({});
    expect(stateFromHash('')).toEqual({});
    expect(stateFromHash(h({ gpu: 'xyz' }))).toEqual({});
    expect(stateFromHash(h({ airflow: 'rearIn' }))).toEqual({ airflow: 'rearIn' });
    expect(stateFromHash(h({ airflow: 'up' }))).toEqual({});
    expect(stateFromHash(h({ gpu: 'custom', cL: 300, cH: 130, cT: 60 }))).toEqual({ gpu: 'custom', cL: 300, cH: 130, cT: 60 });
  });
  it('configuration to the address and back', () => {
    expect(stateToHash(DEFAULT)).toBe('');
    const s = { ...DEFAULT, psu: 'ATX', pos: 'P1', gpu: 'custom', cT: 61.5 } as const;
    expect(stateToHash(s)).toBe('#s=' + encodeURIComponent('{"psu":"ATX","pos":"P1","gpu":"custom","cT":61.5}'));
    expect({ ...DEFAULT, ...stateFromHash(stateToHash(s)) }).toEqual(s);
  });
  it('the 240 AIO takes 120 fans only', () => {
    expect(normalize({ ...DEFAULT, top: 'lw140' }).top).toBe('lw120');
    expect(normalize({ ...DEFAULT, cooler: 'air', top: 'lw140' }).top).toBe('lw140');
  });
});
