import { toCategory, toChallenge, toFeedEvent, toProfile } from '../mappers';
import type { Row } from '../database.types';

describe('toChallenge', () => {
  const base: Row<'challenges'> = {
    id: 'c1',
    kind: 'personal',
    title: 'Ler 10 páginas',
    description: 'desc',
    emoji: '📚',
    icon: 'book',
    category_id: 'aprendizado',
    visibility: 'public',
    metric_kind: 'quantity',
    metric_unit: 'página',
    metric_step: 10,
    cadence_kind: 'daily',
    cadence_target: 10,
    cadence_days_of_week: null,
    duration_days: 7,
    timing: 'De manhã',
    benefits: ['Foco'],
    collective_target: null,
    collective_unit: null,
    collective_milestones: null,
    collective_about: null,
    collective_progress: 0,
    created_by: null,
    created_at: '2026-08-01T00:00:00Z',
    participants_count: 1834,
    active_today_count: 640,
  };

  it('maps a personal challenge to the domain shape', () => {
    const c = toChallenge(base);
    expect(c).toMatchObject({
      id: 'c1',
      kind: 'personal',
      categoryId: 'aprendizado',
      metric: { kind: 'quantity', unit: 'página', step: 10 },
      cadence: { kind: 'daily', target: 10 },
      durationDays: 7,
      benefits: ['Foco'],
      createdBy: 'system',
      stats: { participants: 1834, activeToday: 640 },
    });
    expect(c.collectiveGoal).toBeUndefined();
    expect(c.stats.collectiveProgress).toBeUndefined();
  });

  it('builds collectiveGoal only for collective challenges', () => {
    const c = toChallenge({
      ...base,
      kind: 'collective',
      cadence_kind: 'total',
      cadence_target: 10000,
      duration_days: null,
      collective_target: 10000,
      collective_unit: 'árvore',
      collective_milestones: [1000, 5000, 10000],
      collective_about: 'sobre',
      collective_progress: 7832,
    });
    expect(c.collectiveGoal).toEqual({
      target: 10000,
      unit: 'árvore',
      milestones: [1000, 5000, 10000],
      about: 'sobre',
    });
    expect(c.stats.collectiveProgress).toBe(7832);
  });

  it('coerces numeric strings from postgres', () => {
    const c = toChallenge({ ...base, metric_step: '10' as unknown as number, cadence_target: '10' as unknown as number });
    expect(c.metric.step).toBe(10);
    expect(c.cadence.target).toBe(10);
  });
});

describe('toCategory', () => {
  it('drops sort_order', () => {
    const c = toCategory({ id: 'saude', label: 'Saúde', icon: 'heart', color: '#2EA65A', sort_order: 0 });
    expect(c).toEqual({ id: 'saude', label: 'Saúde', icon: 'heart', color: '#2EA65A' });
  });
});

describe('toProfile', () => {
  it('renames snake_case columns and defaults json fields', () => {
    const p = toProfile({
      id: 'u1',
      handle: 'jeferson',
      display_name: 'Jeferson',
      avatar_emoji: '🙂',
      avatar_url: null,
      bio: null,
      category_counts: { saude: 3 },
      created_at: '2026-08-01T00:00:00Z',
      interests: ['saude'],
      member_since: '2026-08-01',
      points: 120,
      totals: { 'página': 420 },
    });
    expect(p).toMatchObject({
      id: 'u1',
      displayName: 'Jeferson',
      avatarEmoji: '🙂',
      points: 120,
      totals: { 'página': 420 },
      categoryCounts: { saude: 3 },
    });
    expect(p.avatarUrl).toBeUndefined();
  });
});

describe('toFeedEvent', () => {
  it('passes the jsonb data through and renames counters', () => {
    const e = toFeedEvent({
      id: 'f1',
      kind: 'community_post',
      challenge_id: 'c1',
      actor_id: 'u1',
      created_at: '2026-08-27T20:00:00Z',
      data: { text: 'oi', media: 'text' },
      reactions_count: 5,
      comment_count: 2,
      friends_only: false,
    });
    expect(e).toMatchObject({
      id: 'f1',
      kind: 'community_post',
      challengeId: 'c1',
      actorId: 'u1',
      data: { text: 'oi', media: 'text' },
      reactions: 5,
      commentCount: 2,
    });
  });
});
