import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, type PersistStorage } from 'zustand/middleware';

/** shared AsyncStorage adapter for all persisted zustand stores. */
export function asyncStorage<T>(): PersistStorage<T> {
  return createJSONStorage(() => AsyncStorage) as PersistStorage<T>;
}

export const STORAGE_KEYS = {
  session: 'desafios/session/v1',
  participation: 'desafios/participation/v1',
  notifications: 'desafios/notifications/v1',
  community: 'desafios/community/v1',
} as const;
