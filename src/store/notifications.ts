import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppNotification } from '@/data/types';
import { backend, BACKEND_ENABLED } from '@/data/backend';
import { uuidv4 } from '@/lib/id';
import { asyncStorage, STORAGE_KEYS } from './persist';

interface NotificationsState {
  items: AppNotification[];
  unreadCount: () => number;
  hydrate: () => Promise<void>;
  push: (input: Pick<AppNotification, 'title' | 'body'> & { route?: string }) => void;
  markAllRead: () => void;
  clear: () => void;
}

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[notifications/backend]', e);
};

/**
 * In-app notification center. Persists to Supabase `notifications` when a backend
 * is configured; otherwise local-only. A push transport (expo-notifications) can
 * subscribe to `push` later — see src/services/notifications.ts.
 */
export const useNotifications = create<NotificationsState>()(
  persist(
    (set, get) => ({
      items: [],
      unreadCount: () => get().items.filter((n) => !n.read).length,

      hydrate: async () => {
        if (!BACKEND_ENABLED) return;
        try {
          set({ items: await backend.loadNotifications() });
        } catch (e) {
          warn(e);
        }
      },

      push: ({ title, body, route }) => {
        const item: AppNotification = {
          id: uuidv4(),
          title,
          body,
          route,
          read: false,
          createdAt: new Date().toISOString(),
        };
        set({ items: [item, ...get().items].slice(0, 50) });
        if (BACKEND_ENABLED) void backend.createNotification(item).catch(warn);
      },

      markAllRead: () => {
        set({ items: get().items.map((n) => ({ ...n, read: true })) });
        if (BACKEND_ENABLED) void backend.markNotificationsRead().catch(warn);
      },

      clear: () => set({ items: [] }),
    }),
    {
      name: STORAGE_KEYS.notifications,
      storage: asyncStorage(),
      partialize: ({ items }) => ({ items }),
    },
  ),
);
