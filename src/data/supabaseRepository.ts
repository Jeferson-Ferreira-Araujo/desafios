/** Repository backed by Supabase (Postgres + PostgREST + RLS). */

import { supabase } from '@/lib/supabase';
import type { Challenge } from './types';
import type { ChallengeQuery, FeedTab, Repository } from './repository';
import {
  toCategory,
  toChallenge,
  toCollectiveActivity,
  toFeedEvent,
  toProfile,
} from './mappers';


const NIL_UUID = '00000000-0000-0000-0000-000000000000';

class SupabaseRepository implements Repository {
  async getCategories() {
    const { data, error } = await supabase.from('categories').select('*').order('sort_order');
    if (error) throw error;
    return (data ?? []).map(toCategory);
  }

  async listChallenges(query: ChallengeQuery = {}) {
    let q: any = supabase.from('challenges').select('*');
    if (query.categoryId) q = q.eq('category_id', query.categoryId);
    if (query.kind) q = q.eq('kind', query.kind);
    if (query.search) q = q.ilike('title', `%${query.search.trim()}%`);

    if (query.sort === 'participants') q = q.order('participants_count', { ascending: false });
    else if (query.sort === 'new') q = q.order('created_at', { ascending: false });
    else if (query.sort === 'almost_done')
      q = q.eq('kind', 'collective').order('collective_progress', { ascending: false });
    else q = q.order('active_today_count', { ascending: false });

    if (query.limit) q = q.limit(query.limit);

    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map(toChallenge);
  }

  async getChallenge(id: string) {
    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data ? toChallenge(data) : null;
  }

  async getChallenges(ids: string[]) {
    if (ids.length === 0) return [];
    const { data, error } = await supabase.from('challenges').select('*').in('id', ids);
    if (error) throw error;
    return (data ?? []).map(toChallenge);
  }

  async createChallenge(input: Omit<Challenge, 'id' | 'createdAt' | 'stats'>) {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) throw new Error('Faça login para criar um desafio.');

    const { data, error } = await supabase
      .from('challenges')
      .insert({
        kind: input.kind,
        title: input.title,
        description: input.description ?? null,
        emoji: input.emoji,
        icon: input.icon,
        category_id: input.categoryId,
        visibility: input.visibility,
        metric_kind: input.metric.kind,
        metric_unit: input.metric.unit,
        metric_step: input.metric.step,
        cadence_kind: input.cadence.kind,
        cadence_target: input.cadence.target,
        cadence_days_of_week: input.cadence.daysOfWeek ?? null,
        duration_days: input.durationDays ?? null,
        timing: input.timing ?? null,
        benefits: input.benefits ?? [],
        collective_target: input.collectiveGoal?.target ?? null,
        collective_unit: input.collectiveGoal?.unit ?? null,
        collective_milestones: input.collectiveGoal?.milestones ?? null,
        collective_about: input.collectiveGoal?.about ?? null,
        created_by: uid,
      })
      .select('*')
      .single();
    if (error) throw error;
    return toChallenge(data);
  }

  async getFeed(tab: FeedTab = 'activity', friendIds: string[] = []) {
    let q: any = supabase.from('feed_events').select('*');
    if (tab === 'friends') q = q.in('actor_id', friendIds.length ? friendIds : [NIL_UUID]);
    q =
      tab === 'popular'
        ? q.order('reactions_count', { ascending: false })
        : q.order('created_at', { ascending: false });
    const { data, error } = await q.limit(50);
    if (error) throw error;
    return (data ?? []).map(toFeedEvent);
  }

  async getProfiles(ids: string[]) {
    if (ids.length === 0) return [];
    const { data, error } = await supabase.from('profiles').select('*').in('id', ids);
    if (error) throw error;
    return (data ?? []).map(toProfile);
  }

  async getCollectiveActivity(challengeId: string) {
    const [{ data: ch }, { data: auth }] = await Promise.all([
      supabase.from('challenges').select('collective_unit').eq('id', challengeId).maybeSingle(),
      supabase.auth.getUser(),
    ]);
    const unit = ch?.collective_unit ?? 'unidade';
    const { data, error } = await supabase
      .from('progress_entries')
      .select('*, profiles(display_name, avatar_url)')
      .eq('challenge_id', challengeId)
      .order('created_at', { ascending: false })
      .limit(12);
    if (error) throw error;
    return (data ?? []).map((r: any) => toCollectiveActivity(r, unit, auth.user?.id));
  }

  async addCollectiveContribution(challengeId: string, amount: number) {
    const { data, error } = await supabase.rpc('contribute_to_collective', {
      p_challenge_id: challengeId,
      p_amount: amount,
    });
    if (error) throw error;
    const result = data as { progress: number } | null;
    return Number(result?.progress ?? 0);
  }
}

export const supabaseRepository: Repository = new SupabaseRepository();
