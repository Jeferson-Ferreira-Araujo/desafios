import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AchievementId,
  Challenge,
  Mood,
  Participation,
  ProgressEntry,
  UserAchievement,
} from '@/data/types';
import { repository } from '@/data/repository';
import { backend, BACKEND_ENABLED } from '@/data/backend';
import { todayISO } from '@/lib/date';
import { POINTS } from '@/lib/gamification';
import { uuidv4 } from '@/lib/id';
import { computePersonalProgress, recomputeStreak } from '@/lib/progress';
import { asyncStorage, STORAGE_KEYS } from './persist';
import { useSession } from './session';
import { useNotifications } from './notifications';

interface LogInput {
  challenge: Challenge;
  amount: number;
  note?: string;
  mood?: Mood;
  date?: string;
}

interface ParticipationState {
  participations: Participation[];
  entries: ProgressEntry[];
  achievements: UserAchievement[];

  isJoined: (challengeId: string) => boolean;
  getParticipation: (challengeId: string) => Participation | undefined;
  entriesFor: (challengeId: string) => ProgressEntry[];

  hydrate: () => Promise<void>;
  join: (challenge: Challenge) => Participation;
  leave: (challengeId: string) => void;
  logProgress: (input: LogInput) => Promise<void>;
  completeChallenge: (challengeId: string) => void;
  reset: () => void;
}

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[participation/backend]', e);
};

function unlock(current: UserAchievement[], id: AchievementId): UserAchievement[] {
  if (current.some((a) => a.achievementId === id)) return current;
  useNotifications.getState().push({
    title: '🏅 Conquista desbloqueada',
    body: 'Toque para ver no seu perfil.',
    route: '/profile',
  });
  if (BACKEND_ENABLED) void backend.unlockAchievement(id).catch(warn);
  return [...current, { achievementId: id, unlockedAt: new Date().toISOString() }];
}

export const useParticipation = create<ParticipationState>()(
  persist(
    (set, get) => ({
      participations: [],
      entries: [],
      achievements: [],

      isJoined: (challengeId) => get().participations.some((p) => p.challengeId === challengeId),
      getParticipation: (challengeId) =>
        get().participations.find((p) => p.challengeId === challengeId),
      entriesFor: (challengeId) => get().entries.filter((e) => e.challengeId === challengeId),

      hydrate: async () => {
        if (!BACKEND_ENABLED) return;
        try {
          const remote = await backend.loadParticipation();
          const local = get();
          if (remote.participations.length === 0 && local.participations.length > 0) {
            // first sign-in with pre-existing local progress — push it up once
            await backend.pushInitialState({
              participations: local.participations,
              entries: local.entries,
              achievements: local.achievements,
            });
            set(await backend.loadParticipation());
          } else {
            set(remote);
          }
        } catch (e) {
          warn(e);
        }
      },

      join: (challenge) => {
        const existing = get().getParticipation(challenge.id);
        if (existing) return existing;

        const session = useSession.getState();
        const userId = session.userId ?? session.profile?.id ?? 'me';
        const participation: Participation = {
          id: uuidv4(),
          challengeId: challenge.id,
          userId,
          joinedAt: new Date().toISOString(),
          status: 'active',
          personalCadence: challenge.cadence,
          streak: 0,
          bestStreak: 0,
        };

        let achievements = unlock(get().achievements, 'first_challenge');
        if (challenge.kind === 'collective') achievements = unlock(achievements, 'first_collective');

        set({ participations: [...get().participations, participation], achievements });
        if (BACKEND_ENABLED) void backend.createParticipation(participation).catch(warn);

        session.incrementCategory(challenge.categoryId);
        session.awardPoints(POINTS.joinChallenge);

        const cats = Object.keys(useSession.getState().profile?.categoryCounts ?? {});
        if (cats.length >= 3) set({ achievements: unlock(get().achievements, 'explorer_novice') });
        if (get().participations.length >= 10) {
          set({ achievements: unlock(get().achievements, 'social_10') });
        }

        useNotifications.getState().push({
          title: `${challenge.emoji} Você entrou no desafio`,
          body: challenge.title,
          route: `/challenge/${challenge.id}`,
        });
        return participation;
      },

      leave: (challengeId) => {
        set({
          participations: get().participations.filter((p) => p.challengeId !== challengeId),
          entries: get().entries.filter((e) => e.challengeId !== challengeId),
        });
        if (BACKEND_ENABLED) void backend.deleteParticipation(challengeId).catch(warn);
      },

      logProgress: async ({ challenge, amount, note, mood, date }) => {
        const participation = get().getParticipation(challenge.id);
        if (!participation || amount <= 0) return;

        const entry: ProgressEntry = {
          id: uuidv4(),
          challengeId: challenge.id,
          participationId: participation.id,
          userId: participation.userId,
          date: date ?? todayISO(),
          amount,
          note,
          mood,
          createdAt: new Date().toISOString(),
        };

        const allEntries = [...get().entries, entry];
        const challengeEntries = allEntries.filter((e) => e.challengeId === challenge.id);
        const streak = recomputeStreak(
          challenge,
          challengeEntries,
          participation.personalCadence.target,
        );

        const session = useSession.getState();
        let points = POINTS.logProgress;

        const pr = computePersonalProgress(challenge, participation, challengeEntries);
        if (pr.metThisPeriod) points += POINTS.metDailyGoal;
        if (challenge.kind === 'collective') points += POINTS.collectiveContribution;

        let achievements = get().achievements;
        if (streak >= 7) achievements = unlock(achievements, 'streak_7');
        if (streak >= 30) achievements = unlock(achievements, 'streak_30');
        if (streak === 7) points += POINTS.streak7;
        if (streak === 30) points += POINTS.streak30;
        if (allEntries.length >= 100) achievements = unlock(achievements, 'logs_100');
        if (challenge.kind === 'collective') achievements = unlock(achievements, 'helped_collective');

        const bestStreak = Math.max(participation.bestStreak, streak);
        const participations = get().participations.map((p) =>
          p.id === participation.id ? { ...p, streak, bestStreak } : p,
        );

        set({ entries: allEntries, participations, achievements });

        if (BACKEND_ENABLED) {
          // collective: the RPC records the entry + bumps the pool atomically
          if (challenge.kind !== 'collective') {
            void backend.createProgressEntry(entry).catch(warn);
          }
          void backend.updateParticipation(participation.id, { streak, bestStreak }).catch(warn);
        }

        session.addToTotals(challenge.metric.unit, amount);
        session.awardPoints(points);

        if (challenge.kind === 'collective') {
          const before = challenge.stats.collectiveProgress ?? 0;
          const after = await repository.addCollectiveContribution(challenge.id, amount);
          const goal = challenge.collectiveGoal;
          const crossed = goal?.milestones.find((m) => before < m && after >= m);
          if (crossed) {
            useNotifications.getState().push({
              title: `${challenge.emoji} Marco coletivo!`,
              body:
                crossed >= goal!.target
                  ? `Conseguimos! ${challenge.title} 🎉`
                  : `O desafio chegou a ${crossed.toLocaleString('pt-BR')} ${goal!.unit}.`,
              route: `/challenge/${challenge.id}`,
            });
          }
        }

        if (streak === 7 || streak === 30) {
          useNotifications.getState().push({
            title: `🔥 ${streak} dias seguidos!`,
            body: challenge.title,
            route: `/challenge/${challenge.id}`,
          });
        }

        if (challenge.kind === 'personal' && pr.completed) {
          get().completeChallenge(challenge.id);
        }
      },

      completeChallenge: (challengeId) => {
        const p = get().getParticipation(challengeId);
        if (!p || p.status === 'completed') return;

        const completedAt = new Date().toISOString();
        set({
          participations: get().participations.map((x) =>
            x.id === p.id ? { ...x, status: 'completed', completedAt } : x,
          ),
        });
        if (BACKEND_ENABLED) {
          void backend.updateParticipation(p.id, { status: 'completed', completedAt }).catch(warn);
        }

        const session = useSession.getState();
        session.awardPoints(POINTS.completedChallenge);

        let achievements = unlock(get().achievements, 'completed_first');
        const done = get().participations.filter((x) => x.status === 'completed').length;
        if (done >= 5) achievements = unlock(achievements, 'completed_5');
        set({ achievements });

        useNotifications.getState().push({
          title: '🏆 Desafio concluído!',
          body: 'Você chegou até o fim. Bora o próximo?',
          route: '/profile',
        });
      },

      reset: () => set({ participations: [], entries: [], achievements: [] }),
    }),
    {
      name: STORAGE_KEYS.participation,
      storage: asyncStorage(),
      partialize: ({ participations, entries, achievements }) => ({
        participations,
        entries,
        achievements,
      }),
    },
  ),
);
