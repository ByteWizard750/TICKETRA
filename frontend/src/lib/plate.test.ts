import { describe, expect, it } from 'vitest';
import { plateParams } from './plate';

describe('plateParams', () => {
  it('returns deterministic values within spec bounds and varies by event code', () => {
    const a1 = plateParams('EVT-0042');
    const a2 = plateParams(' evt-0042 ');
    const b = plateParams('CON-0099');

    expect(a1).toEqual(a2);
    expect(a1).not.toEqual(b);

    expect(a1.pitch).toBeGreaterThanOrEqual(10);
    expect(a1.pitch).toBeLessThanOrEqual(18);
    expect(a1.angle).toBeGreaterThanOrEqual(30);
    expect(a1.angle).toBeLessThanOrEqual(60);
    expect(a1.cx).toBeGreaterThanOrEqual(20);
    expect(a1.cx).toBeLessThanOrEqual(80);
    expect(a1.cy).toBeGreaterThanOrEqual(20);
    expect(a1.cy).toBeLessThanOrEqual(80);
  });
});
