/**
 * Backend — persistence for the CURRENT USER's own data (profile, participations,
 * progress, posts, reactions, bookmarks, notifications).
 *
 * Split from `repository` (which serves the shared catalog) because this layer
 * needs an authenticated session.
 *
 *   - localBackend    — no-ops. Local mode relies on zustand-persist / AsyncStorage.
 *   - supabaseBackend — reads/writes the user's rows (RLS-scoped to auth.uid()).
 *
 * Stores call `backend.*` write-through on every mutation, and `backend.load*`
 * once after sign-in. Guard hydration with BACKEND_ENABLED so local data is
 * never clobbered by an empty local backend.
 */

import type {
  AppNotification,
  FeedEvent,
  Participation,
  ProgressEntry,
  Profile,
  UserAchievement,
} from './types';
import { REPOSITORY_BACKEND } from './repository';

export interface Backend {
  getMyProfile(): Promise<Profile | null>;
  /** apply chosen name/avatar/interests to the row the signup trigger created. */
  initProfile(input: { displayName: string; avatarEmoji: string; interests: string[] }): Promise<Profile | null>;
  patchProfile(patch: Partial<Profile>): Promise<void>;

  loadParticipation(): Promise<{
    participations: Participation[];
    entries: ProgressEntry[];
    achievements: UserAchievement[];
  }>;
  createParticipation(p: Participation): Promise<void>;
  updateParticipation(id: string, patch: Partial<Participation>): Promise<void>;
  deleteParticipation(challengeId: string): Promise<void>;
  createProgressEntry(e: ProgressEntry): Promise<void>;
  unlockAchievement(id: string): Promise<void>;

  loadCommunity(): Promise<{ myPosts: FeedEvent[]; likedIds: string[]; savedIds: string[] }>;
  createPost(p: FeedEvent): Promise<void>;
  setReaction(feedEventId: string, on: boolean): Promise<void>;
  setBookmark(feedEventId: string, on: boolean): Promise<void>;

  loadNotifications(): Promise<AppNotification[]>;
  createNotification(n: AppNotification): Promise<void>;
  markNotificationsRead(): Promise<void>;

  /** upsert the device's Expo push token so the server can reach this user. */
  savePushToken(token: string, platform: string): Promise<void>;

  /** one-shot upload of pre-existing local data right after first sign-in. */
  pushInitialState(state: {
    participations: Participation[];
    entries: ProgressEntry[];
    achievements: UserAchievement[];
  }): Promise<void>;
}

const noop = async () => {};
const empty = async () => ({ participations: [], entries: [], achievements: [] });

export const localBackend: Backend = {
  getMyProfile: async () => null,
  initProfile: async () => null,
  patchProfile: noop,
  loadParticipation: empty,
  createParticipation: noop,
  updateParticipation: noop,
  deleteParticipation: noop,
  createProgressEntry: noop,
  unlockAchievement: noop,
  loadCommunity: async () => ({ myPosts: [], likedIds: [], savedIds: [] }),
  createPost: noop,
  setReaction: noop,
  setBookmark: noop,
  loadNotifications: async () => [],
  createNotification: noop,
  markNotificationsRead: noop,
  savePushToken: noop,
  pushInitialState: noop,
};

export const BACKEND_ENABLED = REPOSITORY_BACKEND === 'supabase';

// Lazily require the Supabase impl so local builds never touch it.
export const backend: Backend = BACKEND_ENABLED
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('./supabaseBackend').supabaseBackend as Backend)
  : localBackend;
