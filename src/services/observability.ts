/**
 * Crash & error reporting facade (Sentry).
 *
 * Off unless `EXPO_PUBLIC_SENTRY_DSN` is set. The native SDK is loaded lazily so
 * that a build without a DSN — and the test runner — never touch it. In Expo Go
 * only the JS layer runs (native crash handling needs a dev/production build).
 *
 * Call sites use `captureException` / `addBreadcrumb` / `identifyUser` and never
 * import `@sentry/react-native` directly.
 */
import { appEnv, isExpoGo, releaseName } from '@/lib/appEnv';

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';

/** True when a DSN is configured and reporting should be live. */
export const OBSERVABILITY_ENABLED = DSN.length > 0;

type SentryModule = typeof import('@sentry/react-native');

let sentry: SentryModule | null = null;
let started = false;

function load(): SentryModule | null {
  if (sentry) return sentry;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    sentry = require('@sentry/react-native') as SentryModule;
    return sentry;
  } catch {
    return null;
  }
}

/** Initialise Sentry once, at app start. No-op when disabled or already started. */
export function initObservability(): void {
  if (started || !OBSERVABILITY_ENABLED) return;
  started = true;

  const S = load();
  if (!S) return;

  S.init({
    dsn: DSN,
    environment: appEnv,
    release: releaseName,
    // Native crash handling is unavailable in Expo Go.
    enableNativeCrashHandling: !isExpoGo,
    // Keep traces cheap in production; full sampling in dev.
    tracesSampleRate: appEnv === 'production' ? 0.2 : 1.0,
    // We drive breadcrumbs from analytics; keep console noise out of prod issues.
    enableCaptureFailedRequests: true,
    attachStacktrace: true,
  });
}

interface IdentifyInput {
  id: string;
  handle?: string;
  authKind?: string;
}

/** Attach (or clear) the current user on all future events. */
export function identifyUser(user: IdentifyInput | null): void {
  if (!OBSERVABILITY_ENABLED) return;
  const S = load();
  if (!S) return;
  S.setUser(user ? { id: user.id, username: user.handle, authKind: user.authKind } : null);
}

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  if (!OBSERVABILITY_ENABLED) {
    if (__DEV__) console.error('[observability]', error, context ?? '');
    return;
  }
  const S = load();
  if (!S) return;
  S.captureException(error, context ? { extra: context } : undefined);
}

export function captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info'): void {
  if (!OBSERVABILITY_ENABLED) {
    if (__DEV__) console.log('[observability]', level, message);
    return;
  }
  const S = load();
  if (!S) return;
  S.captureMessage(message, level);
}

export function addBreadcrumb(breadcrumb: {
  category?: string;
  message: string;
  data?: Record<string, unknown>;
  level?: 'info' | 'warning' | 'error';
}): void {
  if (!OBSERVABILITY_ENABLED) return;
  const S = load();
  if (!S) return;
  S.addBreadcrumb({ level: 'info', ...breadcrumb });
}
