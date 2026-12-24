import { compactPoints, levelFor, POINTS } from '../gamification';

describe('levelFor', () => {
  it('level 1 at zero points', () => {
    const l = levelFor(0);
    expect(l.level).toBe(1);
    expect(l.name).toBe('Iniciante');
    expect(l.current).toBe(0);
    expect(l.ratio).toBe(0);
  });

  it('advances a level exactly at each threshold', () => {
    expect(levelFor(100).level).toBe(2);
    expect(levelFor(99).level).toBe(1);
    expect(levelFor(300).level).toBe(3);
    expect(levelFor(600).name).toBe('Persistente');
  });

  it('reports progress within the current level', () => {
    const l = levelFor(150); // level 2 spans 100..300
    expect(l.level).toBe(2);
    expect(l.current).toBe(50);
    expect(l.span).toBe(200);
    expect(l.ratio).toBeCloseTo(0.25);
    expect(l.pointsToNext).toBe(150);
  });

  it('caps at the last level with infinite span and ratio 1', () => {
    const l = levelFor(999_999);
    expect(l.name).toBe('Lenda');
    expect(l.span).toBe(Infinity);
    expect(l.ratio).toBe(1);
    expect(l.pointsToNext).toBe(0);
  });
});

describe('compactPoints', () => {
  it('keeps small numbers exact and abbreviates thousands', () => {
    expect(compactPoints(0)).toBe('0');
    expect(compactPoints(999)).toBe('999');
    expect(compactPoints(2100)).toBe('2,1k');
    expect(compactPoints(2000)).toBe('2k');
  });
});

describe('POINTS table', () => {
  it('every reward is a positive integer', () => {
    for (const v of Object.values(POINTS)) {
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThan(0);
    }
  });
});
