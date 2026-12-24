/**
 * Analytics facade. Event taxonomy is action-first (brief §37): we care about
 * what people DO.
 *
 * Sink resolution:
 *   - `EXPO_PUBLIC_POSTHOG_KEY` set  -> PostHog
 *   - otherwise (and in dev)         -> console
 * Tests inject their own sink via `analytics.setSink`.
 *
 * Call sites use `analytics.track` / `identify` / `reset` and never import the
 * PostHog SDK directly.
 */
import { appEnv, releaseName } from '@/lib/appEnv';

export type AnalyticsEvent =
  | { name: 'onboarding_completed'; interests: number }
  | { name: 'challenge_viewed'; challengeId: string; kind: string }
  | { name: 'challenge_joined'; challengeId: string; kind: string }
  | { name: 'challenge_created'; kind: string; metric: string; cadence: string }
  | { name: 'progress_logged'; challengeId: string; amount: number; kind: string }
  | { name: 'challenge_completed'; challengeId: string }
  | { name: 'collective_milestone'; challengeId: string; milestone: number }
  | { name: 'feed_reaction'; feedEventId: string }
  | { name: 'share_opened'; context: string }
  | { name: 'live_started'; sessionId: string; challengeId?: string }
  | { name: 'live_ended'; sessionId: string }
  | { name: 'live_viewed'; sessionId: string };

type TrackedEvent = AnalyticsEvent & { ts: string };

export interface AnalyticsSink {
  track(event: TrackedEvent): void;
  identify?(id: string, traits?: Record<string, unknown>): void;
  reset?(): void;
  screen?(name: string, props?: Record<string, unknown>): void;
}

const POSTHOG_KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '';
const POSTHOG_HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

/** True when a PostHog key is configured. */
export const ANALYTICS_ENABLED = POSTHOG_KEY.length > 0;

const consoleSink: AnalyticsSink = {
  track: (event) => {
    if (__DEV__) console.log('[analytics]', event.name, event);
  },
  identify: (id) => {
    if (__DEV__) console.log('[analytics] identify', id);
  },
  reset: () => {
    if (__DEV__) console.log('[analytics] reset');
  },
};

function posthogSink(): AnalyticsSink | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PostHog } = require('posthog-react-native') as typeof import('posthog-react-native');
    const client = new PostHog(POSTHOG_KEY, {
      host: POSTHOG_HOST,
      // Screen tracking is wired explicitly from the router; keep autocapture off.
      enableSessionReplay: false,
    });
    client.register({ app_env: appEnv, app_release: releaseName });
    // PostHog only accepts JSON-serialisable props; our event shapes already are.
    return {
      track: ({ name, ts, ...props }) => client.capture(name, { ...props, ts } as any),
      identify: (id, traits) => client.identify(id, traits as any),
      reset: () => client.reset(),
      screen: (screen, props) => client.screen(screen, props as any),
    };
  } catch (e) {
    if (__DEV__) console.warn('[analytics] PostHog unavailable, using console sink', e);
    return null;
  }
}

let sink: AnalyticsSink = consoleSink;
let initialised = false;

export const analytics = {
  /** Resolve the real sink once, at app start. Safe to call repeatedly. */
  init() {
    if (initialised) return;
    initialised = true;
    if (ANALYTICS_ENABLED) sink = posthogSink() ?? consoleSink;
  },
  setSink(next: AnalyticsSink) {
    sink = next;
    initialised = true;
  },
  track(event: AnalyticsEvent) {
    sink.track({ ...event, ts: new Date().toISOString() });
  },
  identify(id: string, traits?: Record<string, unknown>) {
    sink.identify?.(id, traits);
  },
  reset() {
    sink.reset?.();
  },
  screen(name: string, props?: Record<string, unknown>) {
    sink.screen?.(name, props);
  },
};

/** Back-compat: the init entry point used by the root layout. */
export function initAnalytics() {
  analytics.init();
}
