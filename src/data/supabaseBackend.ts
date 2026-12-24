/** Backend impl over Supabase. All queries are RLS-scoped to auth.uid(). */

import { supabase } from '@/lib/supabase';
import { uuidv4 } from '@/lib/id';
import type {
  AppNotification,
  FeedEvent,
  Participation,
  ProgressEntry,
  Profile,
  UserAchievement,
} from './types';
import type { Backend } from './backend';
import { toFeedEvent, toProfile } from './mappers';
import type { Row } from './database.types';


async function uid(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

function toParticipation(r: Row<'participations'>): Participation {
  return {
    id: r.id,
    challengeId: r.challenge_id,
    userId: r.user_id,
    joinedAt: r.joined_at,
    status: r.status,
    personalCadence: { kind: r.personal_cadence_kind, target: Number(r.personal_cadence_target) },
    streak: r.streak,
    bestStreak: r.best_streak,
    completedAt: r.completed_at ?? undefined,
  };
}

function toEntry(r: Row<'progress_entries'>): ProgressEntry {
  return {
    id: r.id,
    challengeId: r.challenge_id,
    participationId: r.participation_id,
    userId: r.user_id,
    date: r.entry_date,
    amount: Number(r.amount),
    note: r.note ?? undefined,
    mood: r.mood ?? undefined,
    createdAt: r.created_at,
  };
}

function profilePatchToRow(patch: Partial<Profile>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.displayName !== undefined) row.display_name = patch.displayName;
  if (patch.avatarEmoji !== undefined) row.avatar_emoji = patch.avatarEmoji;
  if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl;
  if (patch.bio !== undefined) row.bio = patch.bio;
  if (patch.interests !== undefined) row.interests = patch.interests;
  if (patch.points !== undefined) row.points = patch.points;
  if (patch.totals !== undefined) row.totals = patch.totals;
  if (patch.categoryCounts !== undefined) row.category_counts = patch.categoryCounts;
  if (patch.memberSince !== undefined) row.member_since = patch.memberSince;
  return row;
}

class SupabaseBackend implements Backend {
  async getMyProfile() {
    const id = await uid();
    if (!id) return null;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? toProfile(data) : null;
  }

  async initProfile(input: { displayName: string; avatarEmoji: string; interests: string[] }) {
    const id = await uid();
    if (!id) return null;

    // nicer @handle, but keep the trigger's if this one collides
    const wanted = input.displayName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || 'voce';
    await supabase.from('profiles').update({ handle: wanted }).eq('id', id).then(() => undefined, () => undefined);

    const { data, error } = await supabase
      .from('profiles')
      .update({
        display_name: input.displayName.trim() || 'Você',
        avatar_emoji: input.avatarEmoji,
        interests: input.interests,
        member_since: new Date().toISOString().slice(0, 10),
      })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    return data ? toProfile(data) : null;
  }

  async patchProfile(patch: Partial<Profile>) {
    const id = await uid();
    if (!id) return;
    const row = profilePatchToRow(patch);
    if (Object.keys(row).length === 0) return;
    const { error } = await supabase.from('profiles').update(row as any).eq('id', id);
    if (error) throw error;
  }

  async loadParticipation() {
    const id = await uid();
    if (!id) return { participations: [], entries: [], achievements: [] };

    const [parts, entries, achs] = await Promise.all([
      supabase.from('participations').select('*').eq('user_id', id),
      supabase.from('progress_entries').select('*').eq('user_id', id).order('created_at'),
      supabase.from('user_achievements').select('*').eq('user_id', id),
    ]);
    if (parts.error) throw parts.error;
    if (entries.error) throw entries.error;
    if (achs.error) throw achs.error;

    return {
      participations: (parts.data ?? []).map(toParticipation),
      entries: (entries.data ?? []).map(toEntry),
      achievements: (achs.data ?? []).map((a: Row<'user_achievements'>) => ({
        achievementId: a.achievement_id as UserAchievement['achievementId'],
        unlockedAt: a.unlocked_at,
      })),
    };
  }

  async createParticipation(p: Participation) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase.from('participations').insert({
      id: p.id,
      challenge_id: p.challengeId,
      user_id: id,
      joined_at: p.joinedAt,
      status: p.status,
      personal_cadence_kind: p.personalCadence.kind,
      personal_cadence_target: p.personalCadence.target,
      streak: p.streak,
      best_streak: p.bestStreak,
    });
    if (error && error.code !== '23505') throw error; // ignore "already joined"
  }

  async updateParticipation(id: string, patch: Partial<Participation>) {
    const row: Record<string, unknown> = {};
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.streak !== undefined) row.streak = patch.streak;
    if (patch.bestStreak !== undefined) row.best_streak = patch.bestStreak;
    if (patch.completedAt !== undefined) row.completed_at = patch.completedAt;
    if (Object.keys(row).length === 0) return;
    const { error } = await supabase.from('participations').update(row as any).eq('id', id);
    if (error) throw error;
  }

  async deleteParticipation(challengeId: string) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase
      .from('participations')
      .delete()
      .eq('challenge_id', challengeId)
      .eq('user_id', id);
    if (error) throw error;
  }

  async createProgressEntry(e: ProgressEntry) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase.from('progress_entries').insert({
      id: e.id,
      challenge_id: e.challengeId,
      participation_id: e.participationId,
      user_id: id,
      entry_date: e.date,
      amount: e.amount,
      note: e.note ?? null,
      mood: e.mood ?? null,
      created_at: e.createdAt,
    });
    if (error) throw error;
  }

  async unlockAchievement(achievementId: string) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase
      .from('user_achievements')
      .upsert({ user_id: id, achievement_id: achievementId }, { onConflict: 'user_id,achievement_id' });
    if (error) throw error;
  }

  async loadCommunity() {
    const id = await uid();
    if (!id) return { myPosts: [], likedIds: [], savedIds: [] };
    const [posts, likes, saves] = await Promise.all([
      supabase
        .from('feed_events')
        .select('*')
        .eq('actor_id', id)
        .eq('kind', 'community_post')
        .order('created_at', { ascending: false }),
      supabase.from('reactions').select('feed_event_id').eq('user_id', id),
      supabase.from('bookmarks').select('feed_event_id').eq('user_id', id),
    ]);
    if (posts.error) throw posts.error;
    return {
      myPosts: (posts.data ?? []).map(toFeedEvent),
      likedIds: (likes.data ?? []).map((r: any) => r.feed_event_id),
      savedIds: (saves.data ?? []).map((r: any) => r.feed_event_id),
    };
  }

  async createPost(p: FeedEvent) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase.from('feed_events').insert({
      id: p.id,
      kind: 'community_post',
      challenge_id: p.challengeId ?? null,
      actor_id: id,
      data: p.data as any,
      friends_only: !!p.data.friendsOnly,
      created_at: p.createdAt,
    });
    if (error) throw error;
  }

  async setReaction(feedEventId: string, on: boolean) {
    const id = await uid();
    if (!id) return;
    const { error } = on
      ? await supabase.from('reactions').upsert({ feed_event_id: feedEventId, user_id: id }, { onConflict: 'feed_event_id,user_id' })
      : await supabase.from('reactions').delete().eq('feed_event_id', feedEventId).eq('user_id', id);
    if (error) throw error;
  }

  async setBookmark(feedEventId: string, on: boolean) {
    const id = await uid();
    if (!id) return;
    const { error } = on
      ? await supabase.from('bookmarks').upsert({ feed_event_id: feedEventId, user_id: id }, { onConflict: 'feed_event_id,user_id' })
      : await supabase.from('bookmarks').delete().eq('feed_event_id', feedEventId).eq('user_id', id);
    if (error) throw error;
  }

  async loadNotifications() {
    const id = await uid();
    if (!id) return [];
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []).map((n: Row<'notifications'>) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      route: n.route ?? undefined,
      read: n.read,
      createdAt: n.created_at,
    }));
  }

  async createNotification(n: AppNotification) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase.from('notifications').insert({
      id: n.id,
      user_id: id,
      title: n.title,
      body: n.body,
      route: n.route ?? null,
      read: n.read,
      created_at: n.createdAt,
    });
    if (error) throw error;
  }

  async markNotificationsRead() {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', id)
      .eq('read', false);
    if (error) throw error;
  }

  async savePushToken(token: string, platform: string) {
    const id = await uid();
    if (!id) return;
    const { error } = await supabase
      .from('push_tokens')
      .upsert({ user_id: id, token, platform }, { onConflict: 'token' });
    if (error) throw error;
  }

  /** one-shot upload of pre-existing local data on first sign-in. */
  async pushInitialState(state: {
    participations: Participation[];
    entries: ProgressEntry[];
    achievements: UserAchievement[];
  }) {
    const id = await uid();
    if (!id) return;

    // remap non-uuid local ids -> uuid
    const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
    const partIdMap = new Map<string, string>();
    for (const p of state.participations) {
      partIdMap.set(p.id, isUuid(p.id) ? p.id : uuidv4());
    }

    if (state.participations.length) {
      const { error } = await supabase.from('participations').insert(
        state.participations.map((p) => ({
          id: partIdMap.get(p.id)!,
          challenge_id: p.challengeId,
          user_id: id,
          joined_at: p.joinedAt,
          status: p.status,
          personal_cadence_kind: p.personalCadence.kind,
          personal_cadence_target: p.personalCadence.target,
          streak: p.streak,
          best_streak: p.bestStreak,
          completed_at: p.completedAt ?? null,
        })),
      );
      if (error && error.code !== '23505') throw error;
    }

    if (state.entries.length) {
      const { error } = await supabase.from('progress_entries').insert(
        state.entries.map((e) => ({
          id: isUuid(e.id) ? e.id : uuidv4(),
          challenge_id: e.challengeId,
          participation_id: partIdMap.get(e.participationId) ?? e.participationId,
          user_id: id,
          entry_date: e.date,
          amount: e.amount,
          note: e.note ?? null,
          mood: e.mood ?? null,
          created_at: e.createdAt,
        })),
      );
      if (error) throw error;
    }

    if (state.achievements.length) {
      await supabase.from('user_achievements').upsert(
        state.achievements.map((a) => ({ user_id: id, achievement_id: a.achievementId })),
        { onConflict: 'user_id,achievement_id' },
      );
    }
  }
}

export const supabaseBackend = new SupabaseBackend();
