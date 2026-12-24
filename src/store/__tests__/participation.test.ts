import { useParticipation } from '../participation';
import { useSession } from '../session';
import { useNotifications } from '../notifications';
import { POINTS } from '@/lib/gamification';
import { addDays, todayISO } from '@/lib/date';
import { makeChallenge, makeProfile } from '@/test-utils/factories';
import { CHALLENGES } from '@/data/seed';

const daysAgo = (n: number) => addDays(todayISO(), -n);

function resetStores(profile = makeProfile()) {
  useParticipation.setState({ participations: [], entries: [], achievements: [] });
  useNotifications.setState({ items: [] });
  useSession.setState({ profile, onboardingComplete: true, userId: null, authKind: 'none' });
}

beforeEach(() => resetStores());

describe('join', () => {
  it('adds a participation and fires the side effects', () => {
    const c = makeChallenge({ categoryId: 'saude' });
    useParticipation.getState().join(c);

    const s = useParticipation.getState();
    expect(s.participations).toHaveLength(1);
    expect(s.participations[0].challengeId).toBe(c.id);
    expect(s.achievements.map((a) => a.achievementId)).toContain('first_challenge');

    expect(useSession.getState().profile!.points).toBe(POINTS.joinChallenge);
    expect(useSession.getState().profile!.categoryCounts.saude).toBe(1);
    expect(useNotifications.getState().items[0].title).toContain('entrou no desafio');
  });

  it('is idempotent for the same challenge', () => {
    const c = makeChallenge();
    useParticipation.getState().join(c);
    useParticipation.getState().join(c);
    expect(useParticipation.getState().participations).toHaveLength(1);
  });

  it('unlocks first_collective for a collective challenge', () => {
    useParticipation.getState().join(makeChallenge({ kind: 'collective' }));
    expect(useParticipation.getState().achievements.map((a) => a.achievementId)).toEqual(
      expect.arrayContaining(['first_challenge', 'first_collective']),
    );
  });

  it('unlocks explorer_novice after 3 distinct categories', () => {
    for (const cat of ['saude', 'aprendizado', 'financas']) {
      useParticipation.getState().join(makeChallenge({ categoryId: cat }));
    }
    expect(useParticipation.getState().achievements.map((a) => a.achievementId)).toContain('explorer_novice');
  });
});

describe('logProgress', () => {
  it('records an entry, updates the streak and awards points', async () => {
    const c = makeChallenge({ cadence: { kind: 'daily', target: 10 } });
    useParticipation.getState().join(c);
    const before = useSession.getState().profile!.points;

    await useParticipation.getState().logProgress({ challenge: c, amount: 10 });

    const s = useParticipation.getState();
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0].amount).toBe(10);
    expect(s.getParticipation(c.id)!.streak).toBe(1);
    // log + met-daily-goal bonus
    expect(useSession.getState().profile!.points).toBe(before + POINTS.logProgress + POINTS.metDailyGoal);
    expect(useSession.getState().profile!.totals['página']).toBe(10);
  });

  it('does not award the daily bonus when the goal is not met', async () => {
    const c = makeChallenge({ cadence: { kind: 'daily', target: 10 } });
    useParticipation.getState().join(c);
    const before = useSession.getState().profile!.points;
    await useParticipation.getState().logProgress({ challenge: c, amount: 4 });
    expect(useSession.getState().profile!.points).toBe(before + POINTS.logProgress);
  });

  it('unlocks streak_7 with bonus points and a notification on the 7th consecutive day', async () => {
    const c = makeChallenge({ cadence: { kind: 'daily', target: 10 }, durationDays: 30 });
    useParticipation.getState().join(c);
    for (let d = 6; d >= 0; d--) {
      await useParticipation.getState().logProgress({ challenge: c, amount: 10, date: daysAgo(d) });
    }
    const s = useParticipation.getState();
    expect(s.getParticipation(c.id)!.streak).toBe(7);
    expect(s.achievements.map((a) => a.achievementId)).toContain('streak_7');
    expect(useNotifications.getState().items.some((n) => n.title.includes('7 dias seguidos'))).toBe(true);
  });

  it('auto-completes a personal challenge when the run finishes', async () => {
    const c = makeChallenge({ cadence: { kind: 'daily', target: 10 }, durationDays: 3 });
    const p = useParticipation.getState().join(c);
    useParticipation.setState({
      participations: [{ ...p, joinedAt: `${daysAgo(3)}T00:00:00.000Z` }],
    });
    for (let d = 2; d >= 0; d--) {
      await useParticipation.getState().logProgress({ challenge: c, amount: 10, date: daysAgo(d) });
    }
    expect(useParticipation.getState().getParticipation(c.id)!.status).toBe('completed');
    expect(useParticipation.getState().achievements.map((a) => a.achievementId)).toContain('completed_first');
  });

  it('adds to the shared pool for a collective challenge', async () => {
    const trees = CHALLENGES.find((x) => x.kind === 'collective')!;
    const before = trees.stats.collectiveProgress ?? 0;
    useParticipation.getState().join(trees);
    await useParticipation.getState().logProgress({ challenge: trees, amount: 3 });
    // repository (in-memory) mutates the seed challenge's pool
    expect((CHALLENGES.find((x) => x.id === trees.id)!.stats.collectiveProgress ?? 0)).toBe(before + 3);
    expect(useParticipation.getState().achievements.map((a) => a.achievementId)).toContain('helped_collective');
  });
});

describe('completeChallenge / leave', () => {
  it('completeChallenge marks status, awards points and unlocks the achievement', () => {
    const c = makeChallenge();
    useParticipation.getState().join(c);
    const before = useSession.getState().profile!.points;

    useParticipation.getState().completeChallenge(c.id);

    expect(useParticipation.getState().getParticipation(c.id)!.status).toBe('completed');
    expect(useSession.getState().profile!.points).toBe(before + POINTS.completedChallenge);
    expect(useParticipation.getState().achievements.map((a) => a.achievementId)).toContain('completed_first');
  });

  it('completeChallenge is a no-op the second time', () => {
    const c = makeChallenge();
    useParticipation.getState().join(c);
    useParticipation.getState().completeChallenge(c.id);
    const points = useSession.getState().profile!.points;
    useParticipation.getState().completeChallenge(c.id);
    expect(useSession.getState().profile!.points).toBe(points);
  });

  it('leave removes the participation and its entries', async () => {
    const c = makeChallenge();
    useParticipation.getState().join(c);
    await useParticipation.getState().logProgress({ challenge: c, amount: 10 });
    useParticipation.getState().leave(c.id);
    const s = useParticipation.getState();
    expect(s.participations).toHaveLength(0);
    expect(s.entries).toHaveLength(0);
  });
});
