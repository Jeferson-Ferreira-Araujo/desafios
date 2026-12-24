import { addDays, compact, daysBetween, grouped, relativeTime, todayISO, weekKey } from '../date';
import { setDayOffset } from '@/dev/runtimeFlags';

afterEach(() => setDayOffset(0));

describe('todayISO', () => {
  it('formats a given date as YYYY-MM-DD', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(todayISO(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('with no argument returns the simulated today', () => {
    const real = todayISO(new Date());
    expect(todayISO()).toBe(real);
  });

  it('respects the dev day offset', () => {
    const base = new Date();
    setDayOffset(3);
    expect(todayISO()).toBe(todayISO(new Date(base.getTime() + 3 * 86_400_000)));
    setDayOffset(-1);
    expect(todayISO()).toBe(todayISO(new Date(base.getTime() - 86_400_000)));
  });
});

describe('daysBetween', () => {
  it('counts whole days, signed', () => {
    expect(daysBetween('2026-01-01', '2026-01-10')).toBe(9);
    expect(daysBetween('2026-01-10', '2026-01-01')).toBe(-9);
    expect(daysBetween('2026-01-01', '2026-01-01')).toBe(0);
  });

  it('handles month and year boundaries', () => {
    expect(daysBetween('2026-01-30', '2026-02-02')).toBe(3);
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1);
  });
});

describe('addDays', () => {
  it('shifts forward and backward', () => {
    expect(addDays('2026-01-01', 5)).toBe('2026-01-06');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('weekKey', () => {
  it('groups the same ISO week under one key', () => {
    // 2026-08-24 is a Monday; the week should be stable Mon–Sun
    const mon = weekKey('2026-08-24');
    expect(weekKey('2026-08-25')).toBe(mon);
    expect(weekKey('2026-08-30')).toBe(mon); // Sunday
    expect(weekKey('2026-08-31')).not.toBe(mon); // next Monday
  });

  it('produces the YYYY-Www shape', () => {
    expect(weekKey('2026-08-24')).toMatch(/^\d{4}-W\d{2}$/);
  });
});

describe('relativeTime', () => {
  const now = new Date('2026-08-28T12:00:00Z');
  it('bucket labels', () => {
    expect(relativeTime('2026-08-28T11:59:30Z', now)).toBe('agora');
    expect(relativeTime('2026-08-28T11:30:00Z', now)).toBe('30 min');
    expect(relativeTime('2026-08-28T09:00:00Z', now)).toBe('3 h');
    expect(relativeTime('2026-08-27T12:00:00Z', now)).toBe('ontem');
    expect(relativeTime('2026-08-24T12:00:00Z', now)).toBe('4 dias');
    expect(relativeTime('2026-08-10T12:00:00Z', now)).toBe('2 sem');
  });
});

describe('compact / grouped', () => {
  it('compact abbreviates thousands', () => {
    expect(compact(999)).toBe('999');
    expect(compact(1284)).toBe('1,3k');
    expect(compact(12482)).toBe('12k');
    expect(compact(2_400_000)).toBe('2,4M');
  });

  it('grouped uses pt-BR thousands separators', () => {
    expect(grouped(7832)).toBe('7.832');
    expect(grouped(1000000)).toBe('1.000.000');
  });
});
