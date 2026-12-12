import { describe, expect, it } from 'vitest';
import {
  validateEmail,
  validateEventCode,
  validateEventText,
  validateFilterRanges,
  validateLoginPassword,
  validateName,
  validateRegisterPassword,
  validateSeatsAdd,
  validateSeatsCreate,
  validateTicketPrice,
  validateTickets,
} from './validation';

describe('validation helpers', () => {
  it('validates auth fields matching backend DTO limits', () => {
    expect(validateEmail('alice@example.com')).toBeNull();
    expect(validateEmail('   ')).not.toBeNull();
    expect(validateEmail('bad-email')).not.toBeNull();
    expect(validateEmail(`${'a'.repeat(250)}@b.com`)).not.toBeNull();

    expect(validateRegisterPassword('1234567')).not.toBeNull();
    expect(validateRegisterPassword('12345678')).toBeNull();
    expect(validateRegisterPassword('a'.repeat(129))).not.toBeNull();

    expect(validateLoginPassword('')).not.toBeNull();
    expect(validateLoginPassword('x')).toBeNull();

    expect(validateName('   ')).not.toBeNull();
    expect(validateName('Alice')).toBeNull();
    expect(validateName('a'.repeat(101))).not.toBeNull();
  });

  it('validates tickets, seats, event fields, and filter ranges', () => {
    expect(validateTickets(1)).toBeNull();
    expect(validateTickets(0)).not.toBeNull();
    expect(validateTickets(1.5)).not.toBeNull();
    expect(validateTickets(1_000_001)).not.toBeNull();

    expect(validateSeatsCreate(0)).toBeNull();
    expect(validateSeatsCreate(-1)).not.toBeNull();
    expect(validateSeatsAdd(0)).not.toBeNull();
    expect(validateSeatsAdd(1)).toBeNull();

    expect(validateEventCode(' evt-1 ')).toBeNull();
    expect(validateEventCode('')).not.toBeNull();
    expect(validateEventCode('A'.repeat(33))).not.toBeNull();

    expect(validateEventText('Hall', 'Venue')).toBeNull();
    expect(validateEventText('  ', 'Venue')).not.toBeNull();

    expect(validateTicketPrice(0)).toBeNull();
    expect(validateTicketPrice(49.99)).toBeNull();
    expect(validateTicketPrice(49.999)).not.toBeNull();
    expect(validateTicketPrice(-1)).not.toBeNull();

    expect(validateFilterRanges({ minPrice: '100', maxPrice: '50' })).not.toBeNull();
    expect(
      validateFilterRanges({ dateFrom: '2026-12-20', dateTo: '2026-12-10' }),
    ).not.toBeNull();
    expect(
      validateFilterRanges({
        minPrice: '50',
        maxPrice: '100',
        dateFrom: '2026-12-10',
        dateTo: '2026-12-20',
      }),
    ).toBeNull();
  });
});
