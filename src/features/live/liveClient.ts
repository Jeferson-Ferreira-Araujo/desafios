import { REPOSITORY_BACKEND } from '@/data/repository';
import { localLiveClient } from './localLiveClient';
import { supabaseLiveClient } from './supabaseLiveClient';
import type { LiveClient } from './types';

/** Same local/supabase switch as the data repository. */
export const liveClient: LiveClient =
  REPOSITORY_BACKEND === 'supabase' ? supabaseLiveClient : localLiveClient;

export const LIVE_VIDEO_ENABLED =
  process.env.EXPO_PUBLIC_LIVE_VIDEO_PROVIDER != null &&
  process.env.EXPO_PUBLIC_LIVE_VIDEO_PROVIDER !== '';

export * from './types';
