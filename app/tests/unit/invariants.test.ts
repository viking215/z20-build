// Every combination of the panel (with a few extreme own cards): what the model draws red must be
// explained by a ✗ line, and the texts must not promise a red zone that is not there.
import { describe, it, expect } from 'vitest';
import { DEFAULT, CHOICES, type State } from '../../src/config/state';
import { GPUS, type Gpu } from '../../src/rules/gpus';
import { gpuChecks, cardClashes, partClashes, partWarns } from '../../src/rules/gpuCheck';
import { compat } from '../../src/rules/manual';
import { cardBox, overlap, DRIVE, COOLER_IHS, COOLER_MAX, GLASS_Z } from '../../src/rules/geom';

const C = CHOICES as Record<keyof State, (string | number)[]>;
const custom = GPUS.find((g) => g.id === 'custom')!;
const CARDS: Gpu[] = [
  ...GPUS,
  { ...custom, name: 'thick', L: 280, H: 120, T: 90 },
  { ...custom, name: 'narrow', L: 300, H: 40, T: 70 },
  { ...custom, name: 'huge', L: 360, H: 150, T: 75 },
];

function* layouts(): Generator<Partial<State>> {
  for (const psu of C.psu as State['psu'][]) {
    if (psu === 'ATX') for (const pos of C.pos) for (const atxLen of C.atxLen) yield { psu, pos, atxLen } as Partial<State>;
    else if (psu === 'SFXV') for (const pos of C.pos) yield { psu, pos } as Partial<State>;
    else for (const front of C.front) yield { psu, front } as Partial<State>;
  }
}

function* all(): Generator<[State, Gpu]> {
  for (const l of layouts())
    for (const bot of C.bot) for (const drive of C.drive) for (const gpuSup of C.gpuSup) for (const slot of C.slot)
      for (const c of CARDS) yield [{ ...DEFAULT, ...l, bot, drive, gpuSup, slot } as State, c];
}

// Each test walks every combination (×3 for the orange one): tens of seconds under coverage.
describe('invariants over every combination', { timeout: 120_000 }, () => {
  it('a red zone always comes with a ✗ line', () => {
    let n = 0;
    const miss: string[] = [];
    for (const [s, c] of all()) {
      n++;
      if (!cardClashes(s, c).length && !partClashes(s, c).length) continue;
      const bad = [...gpuChecks(s, c).lines, ...compat(s, c)].some((l) => l.lvl === 'bad');
      if (!bad && miss.length < 5) miss.push(JSON.stringify({ ...s, gpu: c.name }));
    }
    expect(n).toBeGreaterThan(40000);
    expect(miss).toEqual([]);
  });
  it('“runs into” in the card text means a red zone on the card', () => {
    for (const [s, c] of all()) {
      const r = gpuChecks(s, c);
      if (r.lines.some((l) => l.k === 'thBad' || l.k === 'drvHit')) expect(cardClashes(s, c).length).toBeGreaterThan(0);
    }
  });
  it('the card text names the drive whenever the card overlaps it', () => {
    for (const [s, c] of all()) {
      if (s.drive === 'none') continue;
      const o = overlap(cardBox(c, s.slot), DRIVE[s.drive]);
      expect(!!o).toBe(gpuChecks(s, c).lines.some((l) => l.k === 'drvHit'));
    }
  });
  it('a tower cooler drawn past the glass: red with a ✗ line over the manual limit, orange with a ! line within it', () => {
    for (const coolerH of [120, 161.7, 161.8, 162, 163, 164, 175]) {
      const s = { ...DEFAULT, cooler: 'air', top: 'lw120', coolerH } as State, L = compat(s, GPUS[0]);
      const red = partClashes(s, GPUS[0]).length > 0, orange = partWarns(s, GPUS[0]).length > 0;
      expect(red || orange).toBe(COOLER_IHS + coolerH > GLASS_Z);
      expect(red).toBe(coolerH > COOLER_MAX);
      expect(red).toBe(L.some((l) => l.k === 'cCoolBad' && l.lvl === 'bad'));
      expect(orange).toBe(L.some((l) => l.k === 'cCoolModel' && l.lvl === 'warn'));
    }
  });
  it('an orange zone exactly when there is a ! line for it', () => {
    for (const [s, c] of all())
      for (const t of [s, { ...s, cooler: 'aio', ramH: 50 } as State, { ...s, cooler: 'air', top: 'lw120', coolerH: 163 } as State])
        expect(partWarns(t, c).length > 0).toBe(compat(t, c).some((l) => l.lvl === 'warn' && (l.k === 'cCoolModel' || l.k === 'cRamTop')));
  });
});
