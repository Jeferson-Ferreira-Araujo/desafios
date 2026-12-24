/**
 * Notification transport (expo-notifications).
 *
 * What works where:
 *   - Local scheduled reminders  -> Expo Go AND dev/production builds
 *   - Remote push token          -> dev/production build only (throws in Expo Go)
 *
 * The in-app notification center (src/store/notifications.ts) is unaffected — it
 * is the source of truth for what the user sees inside the app. This module adds
 * the OS-level layer: "Que tal registrar suas 10 páginas hoje?" at 20h, and
 * streak / collective-milestone pushes from the server.
 *
 * The SDK is loaded lazily so the test runner and any environment without it
 * degrade to no-ops instead of crashing.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { isExpoGo } from '@/lib/appEnv';

type NotificationsModule = typeof import('expo-notifications');

const REMINDER_MAP_KEY = 'desafios/push/reminders/v1';

let mod: NotificationsModule | null = null;
let configured = false;

function load(): NotificationsModule | null {
  if (mod) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('expo-notifications') as NotificationsModule;
    return mod;
  } catch {
    return null;
  }
}

async function readMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

async function writeMap(map: Record<string, string>): Promise<void> {
  try {
    await AsyncStorage.setItem(REMINDER_MAP_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export interface ReminderInput {
  challengeId: string;
  title: string;
  body: string;
  /** local hour of day, 0-23. */
  hour: number;
  /** local minute, 0-59. Defaults to 0. */
  minute?: number;
}

export const pushService = {
  /** Foreground presentation behaviour. Call once at app start. */
  configure(): void {
    if (configured) return;
    const N = load();
    if (!N) return;
    configured = true;
    N.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  },

  async getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
    const N = load();
    if (!N) return 'undetermined';
    try {
      const { status } = await N.getPermissionsAsync();
      return status;
    } catch {
      return 'undetermined';
    }
  },

  async requestPermissions(): Promise<boolean> {
    const N = load();
    if (!N) return false;
    try {
      const existing = await N.getPermissionsAsync();
      if (existing.granted) return true;
      const asked = await N.requestPermissionsAsync();
      return asked.granted;
    } catch {
      return false;
    }
  },

  /**
   * Schedule (or replace) a daily local reminder for a challenge.
   * Returns the OS notification id, or null if it couldn't be scheduled.
   */
  async scheduleDailyReminder(input: ReminderInput): Promise<string | null> {
    const N = load();
    if (!N) return null;
    if (!(await this.requestPermissions())) return null;
    try {
      await pushService.cancelReminders(input.challengeId);
      const id = await N.scheduleNotificationAsync({
        content: { title: input.title, body: input.body, data: { challengeId: input.challengeId } },
        trigger: {
          type: N.SchedulableTriggerInputTypes.DAILY,
          hour: input.hour,
          minute: input.minute ?? 0,
        },
      });
      const map = await readMap();
      map[input.challengeId] = id;
      await writeMap(map);
      return id;
    } catch {
      return null;
    }
  },

  async cancelReminders(challengeId: string): Promise<void> {
    const N = load();
    if (!N) return;
    const map = await readMap();
    const id = map[challengeId];
    if (!id) return;
    try {
      await N.cancelScheduledNotificationAsync(id);
    } catch {
      /* already gone */
    }
    delete map[challengeId];
    await writeMap(map);
  },

  async listReminders(): Promise<Record<string, string>> {
    return readMap();
  },

  /**
   * Register for remote push and return the Expo push token.
   * Null in Expo Go, without permission, or without an EAS project id.
   * The caller persists the token to the backend.
   */
  async registerForPush(): Promise<string | null> {
    if (isExpoGo) return null;
    const N = load();
    if (!N) return null;
    if (!(await this.requestPermissions())) return null;
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants.easConfig as { projectId?: string } | undefined)?.projectId;
    if (!projectId) return null;
    try {
      const { data } = await N.getExpoPushTokenAsync({ projectId });
      return data;
    } catch {
      return null;
    }
  },
};
