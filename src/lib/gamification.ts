/**
 * Points & levels. Pure functions — the store just calls `awardPoints` and reads
 * `levelFor`. Tuned to feel rewarding early and slow down gently.
 */

export const POINTS = {
  logProgress: 10,
  metDailyGoal: 5,
  streak7: 50,
  streak30: 150,
  completedChallenge: 100,
  collectiveContribution: 10,
  firstPost: 15,
  joinChallenge: 5,
} as const;

const LEVELS: { at: number; name: string }[] = [
  { at: 0, name: 'Iniciante' },
  { at: 100, name: 'Aprendiz' },
  { at: 300, name: 'Constante' },
  { at: 600, name: 'Persistente' },
  { at: 1000, name: 'Dedicado' },
  { at: 1600, name: 'Imparável' },
  { at: 2500, name: 'Veterano' },
  { at: 4000, name: 'Mestre' },
  { at: 6500, name: 'Lenda' },
];

export interface LevelInfo {
  level: number;
  name: string;
  /** points into the current level. */
  current: number;
  /** points span of the current level (Infinity at max). */
  span: number;
  /** 0..1 progress to next level. */
  ratio: number;
  pointsToNext: number;
}

export function levelFor(points: number): LevelInfo {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].at) idx = i;
  }
  const base = LEVELS[idx];
  const next = LEVELS[idx + 1];
  if (!next) {
    return { level: idx + 1, name: base.name, current: points - base.at, span: Infinity, ratio: 1, pointsToNext: 0 };
  }
  const span = next.at - base.at;
  const current = points - base.at;
  return {
    level: idx + 1,
    name: base.name,
    current,
    span,
    ratio: Math.min(1, current / span),
    pointsToNext: next.at - points,
  };
}

/** compact "2.1k" style for the points stat. */
export function compactPoints(n: number): string {
  if (n < 1000) return `${n}`;
  return `${(n / 1000).toFixed(1).replace('.0', '').replace('.', ',')}k`;
}
