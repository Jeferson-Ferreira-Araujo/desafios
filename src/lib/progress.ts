/**
 * Pure progress math. No React, no store — easy to unit-test and reuse on a
 * server later. Given a challenge + a participation + that user's entries,
 * derive everything the UI needs.
 */

import type { Challenge, Participation, ProgressEntry } from '@/data/types';
import { simulatedNow } from '@/dev/runtimeFlags';
import { daysBetween, todayISO, weekKey } from './date';

export interface PersonalProgress {
  /** 1-based day index within the challenge duration. */
  currentDay: number;
  totalDays: number;
  /** amount logged for the current period (day or week). */
  periodAmount: number;
  /** target for the current period. */
  periodTarget: number;
  /** current period goal met? */
  metThisPeriod: boolean;
  /** consecutive completed periods ending today/this week. */
  streak: number;
  /** 0..1 overall completion. */
  ratio: number;
  completed: boolean;
  /** lifetime total in the metric unit for this challenge. */
  lifetimeAmount: number;
}

function periodBucket(challenge: Challenge, date: string): string {
  return challenge.cadence.kind === 'weekly' ? weekKey(date) : date;
}

export function computePersonalProgress(
  challenge: Challenge,
  participation: Participation,
  entries: ProgressEntry[],
): PersonalProgress {
  const today = todayISO();
  const totalDays = challenge.durationDays ?? 30;
  const currentDay = Math.min(
    totalDays,
    Math.max(1, daysBetween(participation.joinedAt.slice(0, 10), today) + 1),
  );

  const byBucket = new Map<string, number>();
  let lifetimeAmount = 0;
  for (const e of entries) {
    lifetimeAmount += e.amount;
    const k = periodBucket(challenge, e.date);
    byBucket.set(k, (byBucket.get(k) ?? 0) + e.amount);
  }

  const cadence = participation.personalCadence;
  const periodTarget = cadence.target;

  if (challenge.cadence.kind === 'total') {
    const target = cadence.target || totalDays;
    const ratio = Math.min(1, lifetimeAmount / target);
    return {
      currentDay,
      totalDays,
      periodAmount: lifetimeAmount,
      periodTarget: target,
      metThisPeriod: lifetimeAmount >= target,
      streak: participation.streak,
      ratio,
      completed: lifetimeAmount >= target,
      lifetimeAmount,
    };
  }

  const currentKey = periodBucket(challenge, today);
  const periodAmount = byBucket.get(currentKey) ?? 0;
  const completedPeriods = [...byBucket.values()].filter((v) => v >= periodTarget).length;
  const ratio = Math.min(1, completedPeriods / totalDays);

  return {
    currentDay,
    totalDays,
    periodAmount,
    periodTarget,
    metThisPeriod: periodAmount >= periodTarget,
    streak: participation.streak,
    ratio,
    completed: currentDay >= totalDays && completedPeriods >= totalDays,
    lifetimeAmount,
  };
}

export interface CollectiveProgress {
  current: number;
  target: number;
  ratio: number;
  /** the next unreached milestone, or null when the goal is done. */
  nextMilestone: number | null;
  /** milestones already reached. */
  reached: number[];
  completed: boolean;
}

export function computeCollectiveProgress(challenge: Challenge): CollectiveProgress {
  const goal = challenge.collectiveGoal!;
  const current = challenge.stats.collectiveProgress ?? 0;
  const reached = goal.milestones.filter((m) => current >= m);
  const nextMilestone = goal.milestones.find((m) => current < m) ?? null;
  return {
    current,
    target: goal.target,
    ratio: Math.min(1, current / goal.target),
    nextMilestone,
    reached,
    completed: current >= goal.target,
  };
}

/**
 * Global "dias seguidos" — consecutive days (ending today or yesterday) with at
 * least one progress entry in ANY challenge.
 */
export function globalStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  const cursor = simulatedNow();
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const iso = todayISO(cursor);
    if (set.has(iso)) {
      streak++;
    } else if (i === 0) {
      // today not logged yet — keep counting from yesterday
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** recompute a streak after adding today's entry (daily/weekly cadence). */
export function recomputeStreak(
  challenge: Challenge,
  entries: ProgressEntry[],
  personalTarget: number,
): number {
  if (challenge.cadence.kind === 'total') return 0;
  const byBucket = new Map<string, number>();
  for (const e of entries) {
    const k = periodBucket(challenge, e.date);
    byBucket.set(k, (byBucket.get(k) ?? 0) + e.amount);
  }
  const met = new Set([...byBucket.entries()].filter(([, v]) => v >= personalTarget).map(([k]) => k));

  const step = challenge.cadence.kind === 'weekly' ? 7 : 1;
  let streak = 0;
  const cursor = simulatedNow();
  for (let i = 0; i < 400; i++) {
    const iso = todayISO(cursor);
    const key = periodBucket(challenge, iso);
    if (met.has(key)) {
      streak++;
    } else if (i === 0) {
      // today not done yet — streak continues from yesterday
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - step);
  }
  return streak;
}
