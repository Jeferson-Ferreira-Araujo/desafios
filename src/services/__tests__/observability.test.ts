import {
  OBSERVABILITY_ENABLED,
  initObservability,
  identifyUser,
  captureException,
  captureMessage,
  addBreadcrumb,
} from '@/services/observability';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const Sentry = require('@sentry/react-native');

describe('observability facade', () => {
  beforeEach(() => jest.clearAllMocks());

  it('is disabled without a DSN', () => {
    expect(OBSERVABILITY_ENABLED).toBe(false);
  });

  it('all entry points are safe no-ops when disabled', () => {
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    expect(() => {
      initObservability();
      identifyUser({ id: 'u1', handle: 'ana' });
      identifyUser(null);
      captureException(new Error('boom'));
      captureMessage('hi');
      addBreadcrumb({ message: 'crumb' });
    }).not.toThrow();

    expect(Sentry.init).not.toHaveBeenCalled();
    expect(Sentry.setUser).not.toHaveBeenCalled();
    expect(Sentry.captureException).not.toHaveBeenCalled();
    errSpy.mockRestore();
    logSpy.mockRestore();
  });
});
