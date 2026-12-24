/** Minimal domain object builders for tests. */

import type { Challenge, Participation, ProgressEntry, Profile } from '@/data/types';
import { uuidv4 } from '@/lib/id';

export function makeProfile(over: Partial<Profile> = {}): Profile {
  return {
    id: 'me',
    handle: 'me',
    displayName: 'Eu',
    avatarEmoji: '🙂',
    interests: [],
    memberSince: '2026-08-01',
    createdAt: '2026-08-01T00:00:00.000Z',
    points: 0,
    totals: {},
    categoryCounts: {},
    ...over,
  };
}

export function makeChallenge(over: Partial<Challenge> = {}): Challenge {
  return {
    id: over.id ?? uuidv4(),
    kind: 'personal',
    title: 'Test challenge',
    emoji: '🎯',
    icon: 'flag',
    categoryId: 'saude',
    visibility: 'public',
    metric: { kind: 'quantity', unit: 'página', step: 10 },
    cadence: { kind: 'daily', target: 10 },
    durationDays: 7,
    benefits: [],
    createdBy: 'system',
    createdAt: '2026-08-01T00:00:00.000Z',
    stats: { participants: 1, activeToday: 0 },
    ...over,
  };
}

export function makeCollective(over: Partial<Challenge> = {}): Challenge {
  return makeChallenge({
    kind: 'collective',
    metric: { kind: 'quantity', unit: 'árvore', step: 1 },
    cadence: { kind: 'total', target: 100 },
    durationDays: undefined,
    collectiveGoal: { target: 100, unit: 'árvore', milestones: [25, 50, 75, 100] },
    stats: { participants: 1, activeToday: 0, collectiveProgress: 0 },
    ...over,
  });
}

export function makeParticipation(challenge: Challenge, over: Partial<Participation> = {}): Participation {
  return {
    id: over.id ?? uuidv4(),
    challengeId: challenge.id,
    userId: 'me',
    joinedAt: over.joinedAt ?? '2026-08-01T00:00:00.000Z',
    status: 'active',
    personalCadence: challenge.cadence,
    streak: 0,
    bestStreak: 0,
    ...over,
  };
}

export function makeEntry(
  challenge: Challenge,
  participation: Participation,
  date: string,
  amount: number,
): ProgressEntry {
  return {
    id: uuidv4(),
    challengeId: challenge.id,
    participationId: participation.id,
    userId: 'me',
    date,
    amount,
    createdAt: `${date}T12:00:00.000Z`,
  };
}
