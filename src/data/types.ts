/**
 * Domain model — deliberately unified so one screen/logic path serves both
 * "desafio pessoal compartilhado" and "desafio coletivo".
 *
 * The only structural fork is `Challenge.kind`:
 *   - 'personal'   -> every participant has their OWN target (metric + cadence).
 *   - 'collective' -> ONE shared target; every ProgressEntry adds to the pool.
 */

export type ID = string;
export type ISODate = string; // 'YYYY-MM-DD'
export type ISODateTime = string;

/* ------------------------------------------------------------------ metric */

export type MetricKind =
  | 'check' // "completei hoje" (boolean -> 1)
  | 'quantity' // páginas, ações, árvores
  | 'duration' // minutos
  | 'distance' // km
  | 'money' // R$
  | 'percent'; // 0-100

export interface Metric {
  kind: MetricKind;
  /** singular unit label, e.g. "página", "min", "km", "R$", "árvore". */
  unit: string;
  /** default increment offered in the quick-log sheet. */
  step: number;
}

/* ------------------------------------------------------------------ cadence */

export type CadenceKind = 'daily' | 'weekly' | 'specific_days' | 'total';

export interface Cadence {
  kind: CadenceKind;
  /** target amount per period (per day / per week / total). */
  target: number;
  daysOfWeek?: number[];
}

/* ---------------------------------------------------------------- challenge */

export type ChallengeKind = 'personal' | 'collective';
export type ChallengeVisibility = 'public' | 'unlisted' | 'private';

export interface CollectiveGoal {
  target: number;
  unit: string;
  milestones: number[];
  /** short line under "Saiba mais sobre o projeto". */
  about?: string;
}

export interface Challenge {
  id: ID;
  kind: ChallengeKind;
  title: string;
  description?: string;
  emoji: string;
  /** ionicons name used in tinted tiles / hero chip. */
  icon: string;
  categoryId: ID;
  visibility: ChallengeVisibility;

  metric: Metric;
  cadence: Cadence;
  durationDays?: number;

  /** free-time challenge -> "Qualquer hora"; otherwise a hint like "De manhã". */
  timing?: string;
  /** short benefit tags shown on the challenge screen. */
  benefits?: string[];

  collectiveGoal?: CollectiveGoal;

  createdBy: ID;
  createdAt: ISODateTime;

  /** denormalised community counters (server-maintained later). */
  stats: {
    participants: number;
    activeToday: number;
    collectiveProgress?: number;
  };
}

/* ------------------------------------------------------------- participation */

export type ParticipationStatus = 'active' | 'completed' | 'abandoned';

export interface Participation {
  id: ID;
  challengeId: ID;
  userId: ID;
  joinedAt: ISODateTime;
  status: ParticipationStatus;
  personalCadence: Cadence;
  streak: number;
  bestStreak: number;
  completedAt?: ISODateTime;
}

/* --------------------------------------------------------------- progress */

export type Mood = 'great' | 'good' | 'ok' | 'hard' | 'very_hard';

export interface ProgressEntry {
  id: ID;
  challengeId: ID;
  participationId: ID;
  userId: ID;
  date: ISODate;
  amount: number;
  note?: string;
  mood?: Mood;
  createdAt: ISODateTime;
}

/* -------------------------------------------------------------- categories */

export interface Category {
  id: ID;
  label: string;
  icon: string; // ionicons name
  color: string;
}

/* ------------------------------------------------------------ achievements */

export type AchievementId =
  | 'first_challenge'
  | 'streak_7'
  | 'streak_30'
  | 'logs_100'
  | 'first_collective'
  | 'helped_collective'
  | 'social_10'
  | 'explorer_novice'
  | 'completed_5'
  | 'completed_first';

export interface Achievement {
  id: AchievementId;
  label: string;
  emoji: string;
  icon: string;
  color: string;
  description: string;
}

export interface UserAchievement {
  achievementId: AchievementId;
  unlockedAt: ISODateTime;
}

/* --------------------------------------------------------------- profile */

export interface Profile {
  id: ID;
  handle: string;
  displayName: string;
  avatarEmoji: string;
  avatarUrl?: string;
  bio?: string;
  interests: ID[]; // category ids
  memberSince: ISODate;
  createdAt: ISODateTime;
  /** gamification */
  points: number;
  /** lifetime rollups shown on the profile, e.g. { 'página': 420 }. */
  totals: Record<string, number>;
  /** how many times the user participated per category id. */
  categoryCounts: Record<string, number>;
}

/* ----------------------------------------------------------------- feed */

export type FeedEventKind =
  | 'progress_logged'
  | 'streak_milestone'
  | 'joined'
  | 'collective_milestone'
  | 'challenge_completed'
  | 'community_post';

export type PostMedia = 'text' | 'photo' | 'audio' | 'feeling';

export interface FeedEvent {
  id: ID;
  kind: FeedEventKind;
  challengeId?: ID;
  actorId: ID;
  createdAt: ISODateTime;
  data: {
    amount?: number;
    unit?: string;
    day?: number;
    totalDays?: number;
    streak?: number;
    milestone?: number;
    collectiveProgress?: number;
    collectiveTarget?: number;
    /** community_post */
    text?: string;
    media?: PostMedia;
    photoUrl?: string;
    mood?: Mood;
    friendsOnly?: boolean;
  };
  reactions: number;
  commentCount: number;
  reactedByMe?: boolean;
  savedByMe?: boolean;
}

export interface Comment {
  id: ID;
  feedEventId: ID;
  userId: ID;
  text: string;
  createdAt: ISODateTime;
}

/* ------------------------------------------------- collective activity feed */

export interface CollectiveActivity {
  id: ID;
  challengeId: ID;
  actorId: ID;
  actorName: string;
  amount: number;
  unit: string;
  createdAt: ISODateTime;
  isMe?: boolean;
}

/* --------------------------------------------------------- notifications */

export interface AppNotification {
  id: ID;
  title: string;
  body: string;
  createdAt: ISODateTime;
  read: boolean;
  route?: string;
}
