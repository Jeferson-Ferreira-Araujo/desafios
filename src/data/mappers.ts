/** Row (snake_case, from Supabase) -> domain object (camelCase, used by the app). */

import type { Row } from './database.types';
import type {
  Challenge,
  Category,
  CollectiveActivity,
  FeedEvent,
  Profile,
} from './types';

export function toCategory(r: Row<'categories'>): Category {
  return { id: r.id, label: r.label, icon: r.icon, color: r.color };
}

export function toChallenge(r: Row<'challenges'>): Challenge {
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    description: r.description ?? undefined,
    emoji: r.emoji,
    icon: r.icon,
    categoryId: r.category_id,
    visibility: r.visibility,
    metric: { kind: r.metric_kind, unit: r.metric_unit, step: Number(r.metric_step) },
    cadence: {
      kind: r.cadence_kind,
      target: Number(r.cadence_target),
      daysOfWeek: r.cadence_days_of_week ?? undefined,
    },
    durationDays: r.duration_days ?? undefined,
    timing: r.timing ?? undefined,
    benefits: r.benefits ?? [],
    collectiveGoal:
      r.kind === 'collective' && r.collective_target != null
        ? {
            target: Number(r.collective_target),
            unit: r.collective_unit ?? '',
            milestones: (r.collective_milestones ?? []).map(Number),
            about: r.collective_about ?? undefined,
          }
        : undefined,
    createdBy: r.created_by ?? 'system',
    createdAt: r.created_at,
    stats: {
      participants: r.participants_count,
      activeToday: r.active_today_count,
      collectiveProgress: r.kind === 'collective' ? Number(r.collective_progress) : undefined,
    },
  };
}

export function toProfile(r: Row<'profiles'>): Profile {
  return {
    id: r.id,
    handle: r.handle,
    displayName: r.display_name,
    avatarEmoji: r.avatar_emoji,
    avatarUrl: r.avatar_url ?? undefined,
    bio: r.bio ?? undefined,
    interests: r.interests ?? [],
    memberSince: r.member_since,
    createdAt: r.created_at,
    points: r.points,
    totals: (r.totals as Record<string, number>) ?? {},
    categoryCounts: (r.category_counts as Record<string, number>) ?? {},
  };
}

export function toFeedEvent(r: Row<'feed_events'>): FeedEvent {
  return {
    id: r.id,
    kind: r.kind,
    challengeId: r.challenge_id ?? undefined,
    actorId: r.actor_id,
    createdAt: r.created_at,
    data: (r.data as FeedEvent['data']) ?? {},
    reactions: r.reactions_count,
    commentCount: r.comment_count,
  };
}

type ProgressWithProfile = Row<'progress_entries'> & {
  profiles: Pick<Row<'profiles'>, 'display_name' | 'avatar_url'> | null;
};

export function toCollectiveActivity(
  r: ProgressWithProfile,
  unit: string,
  meId?: string,
): CollectiveActivity {
  return {
    id: r.id,
    challengeId: r.challenge_id,
    actorId: r.user_id,
    actorName: r.profiles?.display_name ?? 'Alguém',
    amount: Number(r.amount),
    unit,
    createdAt: r.created_at,
    isMe: meId ? r.user_id === meId : undefined,
  };
}
