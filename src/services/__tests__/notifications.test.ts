import AsyncStorage from '@react-native-async-storage/async-storage';
import { pushService } from '@/services/notifications';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const N = require('expo-notifications');

describe('pushService', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    N.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
  });

  it('configure() installs a notification handler once', () => {
    pushService.configure();
    pushService.configure();
    expect(N.setNotificationHandler).toHaveBeenCalledTimes(1);
  });

  it('requestPermissions returns true when already granted', async () => {
    await expect(pushService.requestPermissions()).resolves.toBe(true);
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('requestPermissions asks when undetermined', async () => {
    N.getPermissionsAsync.mockResolvedValueOnce({ granted: false, status: 'undetermined' });
    N.requestPermissionsAsync.mockResolvedValueOnce({ granted: true, status: 'granted' });
    await expect(pushService.requestPermissions()).resolves.toBe(true);
  });

  it('schedules, tracks and cancels a daily reminder by challenge id', async () => {
    const id = await pushService.scheduleDailyReminder({
      challengeId: 'c1',
      title: 'Hora do desafio',
      body: 'Registre hoje',
      hour: 20,
    });
    expect(id).toBe('notif-id');
    expect(N.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger: expect.objectContaining({ type: 'daily', hour: 20, minute: 0 }),
      }),
    );
    await expect(pushService.listReminders()).resolves.toEqual({ c1: 'notif-id' });

    await pushService.cancelReminders('c1');
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-id');
    await expect(pushService.listReminders()).resolves.toEqual({});
  });

  it('replaces an existing reminder for the same challenge', async () => {
    await pushService.scheduleDailyReminder({ challengeId: 'c1', title: 't', body: 'b', hour: 8 });
    N.scheduleNotificationAsync.mockResolvedValueOnce('notif-id-2');
    await pushService.scheduleDailyReminder({ challengeId: 'c1', title: 't', body: 'b', hour: 9 });
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-id');
    await expect(pushService.listReminders()).resolves.toEqual({ c1: 'notif-id-2' });
  });

  it('scheduleDailyReminder returns null when permission is denied', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: false, status: 'denied' });
    N.requestPermissionsAsync.mockResolvedValue({ granted: false, status: 'denied' });
    await expect(
      pushService.scheduleDailyReminder({ challengeId: 'c2', title: 't', body: 'b', hour: 7 }),
    ).resolves.toBeNull();
  });

  it('registerForPush returns null without an EAS project id', async () => {
    await expect(pushService.registerForPush()).resolves.toBeNull();
  });
});
