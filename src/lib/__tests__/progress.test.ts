import {
  computeCollectiveProgress,
  computePersonalProgress,
  globalStreak,
  recomputeStreak,
} from '../progress';
import { addDays, todayISO } from '../date';
import { setDayOffset } from '@/dev/runtimeFlags';
import { makeChallenge, makeCollective, makeEntry, makeParticipation } from '@/test-utils/factories';

afterEach(() => setDayOffset(0));

const today = () => todayISO();
const daysAgo = (n: number) => addDays(today(), -n);

describe('recomputeStreak — daily cadence', () => {
  const challenge = makeChallenge({ cadence: { kind: 'daily', target: 10 } });
  const part = makeParticipation(challenge);

  it('is 0 with no entries', () => {
    expect(recomputeStreak(challenge, [], 10)).toBe(0);
  });

  it('counts consecutive days that met the target, ending today', () => {
    const entries = [0, 1, 2].map((n) => makeEntry(challenge, part, daysAgo(n), 10));
    expect(recomputeStreak(challenge, entries, 10)).toBe(3);
  });

  it('does not break when today has no entry yet (counts from yesterday)', () => {
    const entries = [1, 2, 3].map((n) => makeEntry(challenge, part, daysAgo(n), 10));
    expect(recomputeStreak(challenge, entries, 10)).toBe(3);
  });

  it('breaks on a gap', () => {
    const entries = [makeEntry(challenge, part, daysAgo(0), 10), makeEntry(challenge, part, daysAgo(2), 10)];
    expect(recomputeStreak(challenge, entries, 10)).toBe(1);
  });

  it('requires the daily target to be met (sums same-day entries)', () => {
    const entries = [
      makeEntry(challenge, part, daysAgo(0), 4),
      makeEntry(challenge, part, daysAgo(0), 6),
      makeEntry(challenge, part, daysAgo(1), 3),
    ];
    // today = 10 (met), yesterday = 3 (not met) -> streak 1
    expect(recomputeStreak(challenge, entries, 10)).toBe(1);
  });

  it('returns 0 for total-cadence challenges', () => {
    const total = makeChallenge({ cadence: { kind: 'total', target: 100 } });
    expect(recomputeStreak(total, [], 100)).toBe(0);
  });
});

describe('globalStreak', () => {
  it('counts consecutive days with any entry', () => {
    expect(globalStreak([daysAgo(0), daysAgo(1), daysAgo(2)])).toBe(3);
  });
  it('tolerates a missing today', () => {
    expect(globalStreak([daysAgo(1), daysAgo(2)])).toBe(2);
  });
  it('breaks on a gap and dedupes', () => {
    expect(globalStreak([daysAgo(0), daysAgo(0), daysAgo(3)])).toBe(1);
  });
  it('is 0 when empty', () => {
    expect(globalStreak([])).toBe(0);
  });
});

describe('computePersonalProgress — daily', () => {
  const challenge = makeChallenge({ durationDays: 7, cadence: { kind: 'daily', target: 10 } });

  it('reports current day from joinedAt', () => {
    const part = makeParticipation(challenge, { joinedAt: `${daysAgo(3)}T00:00:00.000Z` });
    const pr = computePersonalProgress(challenge, part, []);
    expect(pr.currentDay).toBe(4);
    expect(pr.totalDays).toBe(7);
  });

  it('clamps current day to duration', () => {
    const part = makeParticipation(challenge, { joinedAt: `${daysAgo(30)}T00:00:00.000Z` });
    expect(computePersonalProgress(challenge, part, []).currentDay).toBe(7);
  });

  it('tracks today amount and whether the goal is met', () => {
    const part = makeParticipation(challenge);
    const entries = [makeEntry(challenge, part, today(), 7)];
    let pr = computePersonalProgress(challenge, part, entries);
    expect(pr.periodAmount).toBe(7);
    expect(pr.metThisPeriod).toBe(false);

    entries.push(makeEntry(challenge, part, today(), 5));
    pr = computePersonalProgress(challenge, part, entries);
    expect(pr.periodAmount).toBe(12);
    expect(pr.metThisPeriod).toBe(true);
  });

  it('ratio = completed periods / duration', () => {
    const part = makeParticipation(challenge);
    const entries = [0, 1, 2].map((n) => makeEntry(challenge, part, daysAgo(n), 10));
    expect(computePersonalProgress(challenge, part, entries).ratio).toBeCloseTo(3 / 7);
  });

  it('is completed only after the full run of met days', () => {
    const part = makeParticipation(challenge, { joinedAt: `${daysAgo(7)}T00:00:00.000Z` });
    const entries = Array.from({ length: 7 }, (_, i) => makeEntry(challenge, part, daysAgo(i), 10));
    const pr = computePersonalProgress(challenge, part, entries);
    expect(pr.completed).toBe(true);
  });
});

describe('computePersonalProgress — total cadence', () => {
  it('ratio and completion track the accumulated amount', () => {
    const challenge = makeChallenge({
      cadence: { kind: 'total', target: 100 },
      metric: { kind: 'quantity', unit: 'km', step: 1 },
      durationDays: 30,
    });
    const part = makeParticipation(challenge, { personalCadence: { kind: 'total', target: 100 } });
    const entries = [makeEntry(challenge, part, daysAgo(1), 40), makeEntry(challenge, part, today(), 20)];
    const pr = computePersonalProgress(challenge, part, entries);
    expect(pr.lifetimeAmount).toBe(60);
    expect(pr.ratio).toBeCloseTo(0.6);
    expect(pr.completed).toBe(false);
  });
});

describe('computeCollectiveProgress', () => {
  const challenge = makeCollective({
    collectiveGoal: { target: 1000, unit: 'árvore', milestones: [100, 250, 500, 750, 1000] },
    stats: { participants: 1, activeToday: 0, collectiveProgress: 684 },
  });

  it('computes ratio, reached milestones and the next one', () => {
    const cp = computeCollectiveProgress(challenge);
    expect(cp.current).toBe(684);
    expect(cp.ratio).toBeCloseTo(0.684);
    expect(cp.reached).toEqual([100, 250, 500]);
    expect(cp.nextMilestone).toBe(750);
    expect(cp.completed).toBe(false);
  });

  it('caps ratio at 1 and marks completed when the goal is reached', () => {
    const done = makeCollective({
      collectiveGoal: { target: 1000, unit: 'árvore', milestones: [1000] },
      stats: { participants: 1, activeToday: 0, collectiveProgress: 1200 },
    });
    const cp = computeCollectiveProgress(done);
    expect(cp.ratio).toBe(1);
    expect(cp.nextMilestone).toBeNull();
    expect(cp.completed).toBe(true);
  });
});
