/* Test environment setup — mocks native/remote edges so unit tests stay hermetic. */

// AsyncStorage — official in-memory mock
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Supabase client — never hit the network in tests. Backend-mode code paths are
// exercised by passing this mock explicitly where needed.
jest.mock('@/lib/supabase', () => {
  const noData = { data: null, error: null };
  const chain: Record<string, jest.Mock> = {};
  const builder = () => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'insert', 'update', 'upsert', 'delete', 'eq', 'in', 'order', 'limit', 'ilike', 'maybeSingle', 'single']) {
      b[m] = jest.fn(() => b);
    }
    b.then = (resolve: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve);
    return b;
  };
  return {
    SUPABASE_ENABLED: false,
    supabase: {
      auth: {
        getUser: jest.fn().mockResolvedValue({ data: { user: null } }),
        getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
        onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
        signInAnonymously: jest.fn().mockResolvedValue({ data: { user: { id: 'anon' } }, error: null }),
        signInWithPassword: jest.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
        signUp: jest.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
        updateUser: jest.fn().mockResolvedValue({ error: null }),
        signOut: jest.fn().mockResolvedValue({ error: null }),
      },
      from: jest.fn(builder),
      rpc: jest.fn().mockResolvedValue(noData),
      channel: jest.fn(() => ({ on: jest.fn().mockReturnThis(), subscribe: jest.fn().mockReturnThis(), send: jest.fn() })),
      removeChannel: jest.fn(),
    },
    chain,
  };
});

// Native visual modules — render as plain views in tests
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const Icon = ({ name }: { name?: string }) => React.createElement('Icon', { name });
  return new Proxy({}, { get: () => Icon });
});
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('expo-camera', () => ({
  CameraView: 'CameraView',
  useCameraPermissions: () => [{ granted: true }, jest.fn()],
}));

// Observability / analytics / push SDKs — never load native code in tests
jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  setUser: jest.fn(),
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  addBreadcrumb: jest.fn(),
}));
jest.mock('posthog-react-native', () => ({
  PostHog: class {
    register = jest.fn();
    capture = jest.fn();
    identify = jest.fn();
    reset = jest.fn();
    screen = jest.fn();
  },
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: false, status: 'undetermined' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: false, status: 'denied' }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notif-id'),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'ExponentPushToken[test]' }),
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));
jest.mock('expo-device', () => ({ isDevice: true }));

// expo-router — components under test that navigate
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => cb(),
  Link: 'Link',
  Stack: { Screen: () => null },
  Tabs: { Screen: () => null },
  Redirect: () => null,
}));

// Keep test output readable
const origWarn = console.warn;
console.warn = (...args: unknown[]) => {
  const msg = String(args[0] ?? '');
  if (msg.includes('[session/backend]') || msg.includes('[participation/backend]')) return;
  origWarn(...args);
};
