/**
 * Runtime environment facts, resolved once. Used by observability / analytics /
 * push to decide what can safely run where.
 *
 * - Expo Go can't load custom native modules, so Sentry native crash reporting
 *   and remote push tokens are unavailable there (JS-only Sentry + local
 *   notifications still work).
 * - `appEnv` tags events/releases so dev noise doesn't pollute production dashboards.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export type AppEnv = 'development' | 'preview' | 'production';

/** True when running inside the Expo Go sandbox (no custom native modules). */
export const isExpoGo = Constants.executionEnvironment === 'storeClient';

/** development | preview | production — from EXPO_PUBLIC_ENV, else inferred. */
export const appEnv: AppEnv = (() => {
  const raw = process.env.EXPO_PUBLIC_ENV;
  if (raw === 'production' || raw === 'preview' || raw === 'development') return raw;
  return __DEV__ ? 'development' : 'production';
})();

/** App version, e.g. "0.1.0" — used as the Sentry/PostHog release. */
export const appVersion =
  Constants.expoConfig?.version ?? (Constants.manifest2 as { version?: string } | undefined)?.version ?? '0.0.0';

/** Stable release identifier: "desafios@0.1.0". */
export const releaseName = `desafios@${appVersion}`;

export const platformTag = `${Platform.OS}`;
