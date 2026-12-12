import { describe, expect, it } from 'vitest';
import { formatInr, formatPaise, toPaise, totalPaise } from './money';

describe('money helpers', () => {
  it('converts rupees to integer paise without floating point drift', () => {
    expect(toPaise(19.99)).toBe(1999);
    expect(toPaise(49.5)).toBe(4950);
    expect(toPaise(0)).toBe(0);
  });

  it('computes exact ticket totals in paise and formats as INR', () => {
    expect(totalPaise(19.99, 3)).toBe(5997);
    expect(formatPaise(totalPaise(19.99, 3))).toBe('₹59.97');
    expect(formatPaise(totalPaise(49.5, 2))).toBe('₹99.00');
    expect(formatInr(1200)).toBe('₹1,200.00');
  });
});
