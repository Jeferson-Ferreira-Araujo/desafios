import { analytics, initAnalytics, ANALYTICS_ENABLED, type AnalyticsSink } from '@/services/analytics';

describe('analytics facade', () => {
  it('is disabled without a PostHog key', () => {
    expect(ANALYTICS_ENABLED).toBe(false);
  });

  it('initAnalytics is a safe no-op when disabled', () => {
    expect(() => initAnalytics()).not.toThrow();
  });

  it('routes events to the installed sink with a timestamp', () => {
    const track = jest.fn();
    const sink: AnalyticsSink = { track };
    analytics.setSink(sink);

    analytics.track({ name: 'challenge_joined', challengeId: 'c1', kind: 'personal' });

    expect(track).toHaveBeenCalledTimes(1);
    expect(track.mock.calls[0][0]).toMatchObject({
      name: 'challenge_joined',
      challengeId: 'c1',
      kind: 'personal',
    });
    expect(typeof track.mock.calls[0][0].ts).toBe('string');
  });

  it('delegates identify / reset / screen when the sink supports them', () => {
    const sink: AnalyticsSink = {
      track: jest.fn(),
      identify: jest.fn(),
      reset: jest.fn(),
      screen: jest.fn(),
    };
    analytics.setSink(sink);

    analytics.identify('user-1', { auth_kind: 'email' });
    analytics.reset();
    analytics.screen('Home');

    expect(sink.identify).toHaveBeenCalledWith('user-1', { auth_kind: 'email' });
    expect(sink.reset).toHaveBeenCalled();
    expect(sink.screen).toHaveBeenCalledWith('Home', undefined);
  });

  it('does not throw when the sink omits optional methods', () => {
    analytics.setSink({ track: jest.fn() });
    expect(() => {
      analytics.identify('x');
      analytics.reset();
      analytics.screen('Y');
    }).not.toThrow();
  });
});
