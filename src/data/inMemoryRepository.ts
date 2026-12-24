/** Offline repository backed by static seed data (src/data/seed.ts). */

import type { Challenge } from './types';
import type { ChallengeQuery, FeedTab, Repository } from './repository';
import { CATEGORIES, CHALLENGES, COLLECTIVE_ACTIVITY, FEED, PEOPLE } from './seed';

const delay = <T>(value: T, ms = 90): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

function score(c: Challenge, sort: ChallengeQuery['sort']): number {
  switch (sort) {
    case 'participants':
      return c.stats.participants;
    case 'new':
      return new Date(c.createdAt).getTime();
    case 'almost_done':
      if (c.kind !== 'collective' || !c.collectiveGoal) return -1;
      return (c.stats.collectiveProgress ?? 0) / c.collectiveGoal.target;
    case 'trending':
    default:
      return c.stats.activeToday;
  }
}

class InMemoryRepository implements Repository {
  private challenges: Challenge[] = [...CHALLENGES];

  async getCategories() {
    return delay(CATEGORIES);
  }

  async listChallenges(query: ChallengeQuery = {}) {
    let list = [...this.challenges];
    if (query.categoryId) list = list.filter((c) => c.categoryId === query.categoryId);
    if (query.kind) list = list.filter((c) => c.kind === query.kind);
    if (query.search) {
      const q = query.search.toLowerCase().trim();
      list = list.filter(
        (c) => c.title.toLowerCase().includes(q) || (c.description ?? '').toLowerCase().includes(q),
      );
    }
    if (query.sort === 'almost_done') list = list.filter((c) => c.kind === 'collective');
    list.sort((a, b) => score(b, query.sort) - score(a, query.sort));
    if (query.limit) list = list.slice(0, query.limit);
    return delay(list);
  }

  async getChallenge(id: string) {
    return delay(this.challenges.find((c) => c.id === id) ?? null);
  }

  async getChallenges(ids: string[]) {
    const set = new Set(ids);
    return delay(this.challenges.filter((c) => set.has(c.id)));
  }

  async createChallenge(input: Omit<Challenge, 'id' | 'createdAt' | 'stats'>) {
    const challenge: Challenge = {
      ...input,
      id: `c_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: new Date().toISOString(),
      stats: {
        participants: 1,
        activeToday: 0,
        collectiveProgress: input.kind === 'collective' ? 0 : undefined,
      },
    };
    this.challenges = [challenge, ...this.challenges];
    return delay(challenge);
  }

  async getFeed(tab: FeedTab = 'activity', friendIds: string[] = []) {
    let list = [...FEED];
    if (tab === 'popular') list.sort((a, b) => b.reactions - a.reactions);
    else if (tab === 'friends') list = list.filter((e) => friendIds.includes(e.actorId));
    else list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    return delay(list);
  }

  async getProfiles(ids: string[]) {
    const set = new Set(ids);
    return delay(PEOPLE.filter((p) => set.has(p.id)));
  }

  async getCollectiveActivity(challengeId: string) {
    return delay(COLLECTIVE_ACTIVITY.filter((a) => a.challengeId === challengeId));
  }

  async addCollectiveContribution(challengeId: string, amount: number) {
    const c = this.challenges.find((x) => x.id === challengeId);
    if (!c || c.kind !== 'collective') throw new Error('not a collective challenge');
    c.stats.collectiveProgress = (c.stats.collectiveProgress ?? 0) + amount;
    return delay(c.stats.collectiveProgress);
  }
}

export const inMemoryRepository: Repository = new InMemoryRepository();
