// Verdict of the model check (check/clash.ts): what is within the model's error.
import { describe, it, expect } from 'vitest';
import { clashVerdict, SOFT } from '../../src/rules/clashVerdict';

describe('model check verdict', () => {
  it('nothing → ok, in or off the table', () => {
    expect(clashVerdict({}, {}, true)).toBe('ok');
    expect(clashVerdict({}, {}, false)).toBe('ok');
  });
  it('fans within 2 mm are soft only where the table allows the position', () => {
    expect(SOFT).toEqual({ cFans: 2, cTopFans: 2, cIo: 3 });
    expect(clashVerdict({ cFans: 2 }, { cFans: 2 }, true)).toBe('soft');
    expect(clashVerdict({ cTopFans: 1.5, cIo: 2.5 }, { cTopFans: 1.5, cIo: 2.5 }, true)).toBe('soft');
    expect(clashVerdict({ cFans: 2 }, { cFans: 2 }, false)).toBe('bad');
    expect(clashVerdict({ cFans: 2.1 }, { cFans: 2.1 }, true)).toBe('bad');
    expect(clashVerdict({ cRad: 0.5 }, { cRad: 0.5 }, true)).toBe('bad'); // no tolerance for the radiator
  });
  it('the I/O module within 3 mm is the model’s error at every position (z does not change with it)', () => {
    // ATX P3 / P4 (off the table): the same 2.5 mm as the 180 at P2, which the table allows.
    expect(clashVerdict({ cIo: 2.5 }, { cIo: 2.5 }, false)).toBe('softIo');
    expect(clashVerdict({ cIo: 2.5 }, { cIo: 2.5 }, true)).toBe('soft');
    expect(clashVerdict({ cIo: 3.5 }, { cIo: 3.5 }, false)).toBe('bad');
    expect(clashVerdict({ cIo: 2.5, cFans: 1 }, { cIo: 2.5, cFans: 1 }, false)).toBe('bad');
  });
  it('a clash only a screw through bracket A makes: that screw can go (p. 15)', () => {
    // SFX at P3 under the ZB-240: the screw head 2.2 into the fans, the plate 1.1.
    expect(clashVerdict({ cFans: 2.2 }, { cFans: 1.1 }, true)).toBe('screw');
    expect(clashVerdict({ cFans: 2.2 }, {}, false)).toBe('screw');
    expect(clashVerdict({ cFans: 2.2 }, { cFans: 1.1 }, false)).toBe('bad'); // fans off the table: a clash anyway
    expect(clashVerdict({ cFans: 9.3 }, { cFans: 9.3 }, true)).toBe('bad');
    expect(clashVerdict({ cFans: 1.5 }, { cFans: 1.1 }, true)).toBe('soft');
  });
});
