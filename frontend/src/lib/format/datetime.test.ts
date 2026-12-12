import { describe, expect, it } from 'vitest';
import {
  endOfLocalDayIso,
  formatDatelineDate,
  formatEventDate,
  formatEventTime,
  isoToLocalInput,
  startOfLocalDayIso,
  toIsoInstant,
} from './datetime';

describe('datetime helpers', () => {
  it('round-trips local datetime-local input to ISO instant and back', () => {
    const localInput = '2026-12-19T19:30';
    const iso = toIsoInstant(localInput);
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(isoToLocalInput(iso)).toBe(localInput);
  });

  it('produces local start-of-day and end-of-day ISO instants', () => {
    const startIso = startOfLocalDayIso('2026-12-19');
    const endIso = endOfLocalDayIso('2026-12-19');
    const start = new Date(startIso);
    const end = new Date(endIso);

    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(19);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);

    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);
    expect(end.getSeconds()).toBe(59);
    expect(end.getTime()).toBeGreaterThan(start.getTime());
  });

  it('formats event date and time with zone abbreviation', () => {
    const iso = '2026-12-19T14:00:00.000Z';
    expect(formatEventDate(iso).length).toBeGreaterThan(5);
    expect(formatEventTime(iso)).toMatch(/\d{2}:\d{2}/);
    expect(formatDatelineDate(new Date(iso))).toContain('2026');
  });
});
