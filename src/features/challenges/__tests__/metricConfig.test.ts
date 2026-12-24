import {
  cadenceSummary,
  challengeRowSummary,
  challengeStats,
  metricLabel,
  MOODS,
} from '../metricConfig';
import { makeChallenge, makeCollective } from '@/test-utils/factories';

describe('metricLabel', () => {
  it('check metric', () => {
    expect(metricLabel('check', 'vez', 1)).toBe('Concluído');
    expect(metricLabel('check', 'vez', 3)).toBe('3 vezes');
  });
  it('money and percent are special-cased', () => {
    expect(metricLabel('money', 'R$', 10)).toBe('R$ 10');
    expect(metricLabel('percent', '%', 25)).toBe('25%');
  });
  it('quantity pluralises sensibly', () => {
    expect(metricLabel('quantity', 'página', 1)).toBe('1 página');
    expect(metricLabel('quantity', 'página', 10)).toBe('10 páginas');
    expect(metricLabel('duration', 'min', 20)).toBe('20 min'); // no plural for units
  });
});

describe('cadenceSummary', () => {
  it('renders each cadence kind', () => {
    expect(cadenceSummary('daily', 10, 'página')).toBe('10 página por dia');
    expect(cadenceSummary('weekly', 3, 'treino')).toBe('3x por semana');
    expect(cadenceSummary('total', 1000, 'árvore')).toBe('1000 árvore no total');
  });
});

describe('challengeRowSummary', () => {
  it('personal daily', () => {
    const c = makeChallenge({ durationDays: 7, cadence: { kind: 'daily', target: 20 }, metric: { kind: 'duration', unit: 'min', step: 20 } });
    expect(challengeRowSummary(c)).toBe('7 dias · 20 min/dia');
  });
  it('personal weekly', () => {
    const c = makeChallenge({ durationDays: 28, cadence: { kind: 'weekly', target: 3 }, metric: { kind: 'check', unit: 'treino', step: 1 } });
    expect(challengeRowSummary(c)).toBe('28 dias · 3x/semana');
  });
  it('personal check → "todo dia"', () => {
    const c = makeChallenge({ durationDays: 5, cadence: { kind: 'daily', target: 1 }, metric: { kind: 'check', unit: 'vez', step: 1 } });
    expect(challengeRowSummary(c)).toBe('5 dias · todo dia');
  });
  it('collective mentions the goal', () => {
    const c = makeCollective({ collectiveGoal: { target: 10000, unit: 'árvore', milestones: [] } });
    expect(challengeRowSummary(c)).toContain('Coletivo');
    expect(challengeRowSummary(c)).toContain('10.000');
  });
});

describe('challengeStats', () => {
  it('returns exactly three chips with the duration, per-period and timing', () => {
    const c = makeChallenge({ durationDays: 7, timing: 'Qualquer hora' });
    const s = challengeStats(c);
    expect(s).toHaveLength(3);
    expect(s[0].value).toBe('7 dias');
    expect(s[2].value).toBe('Qualquer hora');
  });
});

describe('MOODS', () => {
  it('has 5 ordered moods with unique keys', () => {
    expect(MOODS).toHaveLength(5);
    expect(new Set(MOODS.map((m) => m.key)).size).toBe(5);
  });
});
