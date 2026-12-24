/**
 * Repository — the ONLY place the app talks to "the backend".
 *
 * Two implementations behind one interface:
 *   - inMemoryRepository  — static seed data, always works offline (default).
 *   - supabaseRepository  — live Postgres via Supabase.
 *
 * Selection is controlled by env (see .env / .env.example):
 *   EXPO_PUBLIC_USE_SUPABASE=true  + EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY
 *
 * No screen or store imports seed data directly (except pure config constants
 * like CATEGORIES / ACHIEVEMENTS).
 */

import type { Challenge, Category, CollectiveActivity, FeedEvent, Profile } from './types';
import { SUPABASE_ENABLED } from '@/lib/supabase';
import { inMemoryRepository } from './inMemoryRepository';
import { supabaseRepository } from './supabaseRepository';

export interface ChallengeQuery {
  categoryId?: string;
  kind?: Challenge['kind'];
  search?: string;
  sort?: 'trending' | 'participants' | 'new' | 'almost_done';
  limit?: number;
}

export type FeedTab = 'activity' | 'popular' | 'friends';

export interface Repository {
  getCategories(): Promise<Category[]>;
  listChallenges(query?: ChallengeQuery): Promise<Challenge[]>;
  getChallenge(id: string): Promise<Challenge | null>;
  getChallenges(ids: string[]): Promise<Challenge[]>;
  createChallenge(input: Omit<Challenge, 'id' | 'createdAt' | 'stats'>): Promise<Challenge>;
  getFeed(tab?: FeedTab, friendIds?: string[]): Promise<FeedEvent[]>;
  getProfiles(ids: string[]): Promise<Profile[]>;
  getCollectiveActivity(challengeId: string): Promise<CollectiveActivity[]>;
  addCollectiveContribution(challengeId: string, amount: number): Promise<number>;
}

const useSupabase = SUPABASE_ENABLED && process.env.EXPO_PUBLIC_USE_SUPABASE === 'true';

export const repository: Repository = useSupabase ? supabaseRepository : inMemoryRepository;
export const REPOSITORY_BACKEND: 'supabase' | 'local' = useSupabase ? 'supabase' : 'local';
