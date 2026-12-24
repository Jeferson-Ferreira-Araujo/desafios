import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Profile } from '@/data/types';
import { backend, BACKEND_ENABLED } from '@/data/backend';
import { supabase } from '@/lib/supabase';
import { todayISO } from '@/lib/date';
import { makeId } from '@/lib/id';
import { asyncStorage, STORAGE_KEYS } from './persist';

type AuthKind = 'none' | 'anonymous' | 'email';

interface SessionState {
  hydrated: boolean;
  onboardingComplete: boolean;
  profile: Profile | null;

  /** supabase user id, or null in local mode / signed out. */
  userId: string | null;
  authKind: AuthKind;
  authBusy: boolean;

  setHydrated: () => void;
  bootstrap: () => Promise<void>;

  completeOnboarding: (input: {
    displayName: string;
    interests: string[];
    avatarEmoji: string;
  }) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, redirectTo?: string) => Promise<"signed-in" | "confirm-email">;
  signOut: () => Promise<void>;

  toggleInterest: (categoryId: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  addToTotals: (unit: string, amount: number) => void;
  incrementCategory: (categoryId: string) => void;
  awardPoints: (n: number) => void;
  reset: () => void;
}

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[session/backend]', e);
};

/** fire-and-forget profile write-through. */
function push(patch: Partial<Profile>) {
  if (BACKEND_ENABLED) void backend.patchProfile(patch).catch(warn);
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      onboardingComplete: false,
      profile: null,
      userId: null,
      authKind: 'none',
      authBusy: false,

      setHydrated: () => set({ hydrated: true }),

      bootstrap: async () => {
        if (!BACKEND_ENABLED) {
          set({ hydrated: true });
          return;
        }
        try {
          const { data } = await supabase.auth.getSession();
          const user = data.session?.user ?? null;

          supabase.auth.onAuthStateChange((_evt, sess) => {
            const u = sess?.user ?? null;
            set({
              userId: u?.id ?? null,
              authKind: u ? (u.is_anonymous ? 'anonymous' : 'email') : 'none',
            });
          });

          if (user) {
            const profile = await backend.getMyProfile();
            set({
              userId: user.id,
              authKind: user.is_anonymous ? 'anonymous' : 'email',
              profile,
              onboardingComplete: Boolean(profile?.displayName),
            });
          } else {
            set({ userId: null, authKind: 'none', onboardingComplete: false, profile: null });
          }
        } catch (e) {
          warn(e);
        } finally {
          set({ hydrated: true });
        }
      },

      completeOnboarding: async ({ displayName, interests, avatarEmoji }) => {
        if (!BACKEND_ENABLED) {
          set({
            onboardingComplete: true,
            profile: {
              id: makeId('u_'),
              handle: displayName.trim().toLowerCase().replace(/\s+/g, '') || 'voce',
              displayName: displayName.trim() || 'Você',
              avatarEmoji,
              interests,
              memberSince: todayISO(),
              createdAt: new Date().toISOString(),
              points: 0,
              totals: {},
              categoryCounts: {},
            },
          });
          return;
        }

        set({ authBusy: true });
        try {
          let userId = get().userId;
          if (!userId) {
            const { data, error } = await supabase.auth.signInAnonymously();
            if (error) throw error;
            userId = data.user!.id;
          }
          const profile = await backend.initProfile({ displayName, avatarEmoji, interests });
          set({
            userId,
            authKind: get().authKind === 'none' ? 'anonymous' : get().authKind,
            profile,
            onboardingComplete: true,
          });
        } finally {
          set({ authBusy: false });
        }
      },

      signInWithPassword: async (email, password) => {
        set({ authBusy: true });
        try {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          const profile = await backend.getMyProfile();
          set({
            userId: data.user.id,
            authKind: 'email',
            profile,
            onboardingComplete: Boolean(profile?.displayName),
          });
        } finally {
          set({ authBusy: false });
        }
      },

      signUpWithEmail: async (email, password, redirectTo) => {
        set({ authBusy: true });
        try {
          if (get().authKind === 'anonymous') {
            const { data, error } = await supabase.auth.updateUser(
              { email, password },
              { emailRedirectTo: redirectTo },
            );
            if (error) throw error;
            if (data.user?.email !== email || data.user.is_anonymous) return 'confirm-email';
            set({ authKind: 'email' });
            return 'signed-in';
          }
          const { data, error } = await supabase.auth.signUp({
            email, password, options: { emailRedirectTo: redirectTo },
          });
          if (error) throw error;
          if (!data.session) return 'confirm-email';
          const profile = await backend.getMyProfile();
          set({
            userId: data.session.user.id,
            authKind: 'email',
            profile,
            onboardingComplete: Boolean(profile?.displayName),
          });
          return 'signed-in';
        } finally {
          set({ authBusy: false });
        }
      },

      signOut: async () => {
        if (BACKEND_ENABLED) await supabase.auth.signOut().catch(warn);
        set({
          userId: null,
          authKind: 'none',
          profile: null,
          onboardingComplete: false,
        });
      },

      toggleInterest: (categoryId) => {
        const p = get().profile;
        if (!p) return;
        const has = p.interests.includes(categoryId);
        const interests = has
          ? p.interests.filter((i) => i !== categoryId)
          : [...p.interests, categoryId];
        set({ profile: { ...p, interests } });
        push({ interests });
      },

      updateProfile: (patch) => {
        const p = get().profile;
        if (!p) return;
        set({ profile: { ...p, ...patch } });
        push(patch);
      },

      addToTotals: (unit, amount) => {
        const p = get().profile;
        if (!p) return;
        const totals = { ...p.totals, [unit]: (p.totals[unit] ?? 0) + amount };
        set({ profile: { ...p, totals } });
        push({ totals });
      },

      incrementCategory: (categoryId) => {
        const p = get().profile;
        if (!p) return;
        const categoryCounts = {
          ...p.categoryCounts,
          [categoryId]: (p.categoryCounts[categoryId] ?? 0) + 1,
        };
        set({ profile: { ...p, categoryCounts } });
        push({ categoryCounts });
      },

      awardPoints: (n) => {
        const p = get().profile;
        if (!p) return;
        const points = p.points + n;
        set({ profile: { ...p, points } });
        push({ points });
      },

      reset: () => set({ onboardingComplete: false, profile: null, userId: null, authKind: 'none' }),
    }),
    {
      name: STORAGE_KEYS.session,
      storage: asyncStorage(),
      version: 3,
      migrate: (persisted: unknown) => {
        const state = (persisted ?? {}) as { onboardingComplete?: boolean; profile?: Partial<Profile> };
        if (state.profile) {
          state.profile = {
            memberSince: todayISO(),
            points: 0,
            totals: {},
            categoryCounts: {},
            interests: [],
            ...state.profile,
          };
        }
        return state as never;
      },
      partialize: ({ onboardingComplete, profile }) => ({ onboardingComplete, profile }),
      onRehydrateStorage: () => (state) => {
        // in local mode this is the whole hydration; in backend mode bootstrap() finishes it
        if (!BACKEND_ENABLED) state?.setHydrated();
      },
    },
  ),
);
