/**
 * Offline live client — simulates a room so the feature is fully demoable in
 * Expo Go without a backend: viewer count drifts, bots chat and react.
 */

import { CHALLENGES, PEOPLE } from '@/data/seed';
import { CATEGORY_COLORS } from '@/theme';
import { makeId } from '@/lib/id';
import { useSession } from '@/store/session';
import type {
  LiveClient,
  LiveConnection,
  LiveHandlers,
  LiveMessage,
  LiveSession,
  StartLiveInput,
} from './types';
import { LIVE_REACTIONS } from './types';

function challengeBits(challengeId?: string) {
  const c = CHALLENGES.find((x) => x.id === challengeId);
  if (!c) return {};
  return {
    challengeId: c.id,
    challengeTitle: c.title,
    challengeIcon: c.icon,
    challengeColor: CATEGORY_COLORS[c.categoryId] ?? '#2EA65A',
  };
}

const BOT_LINES = [
  'boa! tô fazendo junto agora 💪',
  'que disposição hoje 🔥',
  'seguindo daqui de casa!',
  'já são 12 dias de sequência pra mim',
  'dica: respira fundo no meio 😅',
  'fechou, entrei no desafio também',
  'melhor hora do dia',
  'partiu terminar o meu depois desse',
];

const seedLives: LiveSession[] = [
  {
    id: 'live_ana',
    hostId: 'u_ana',
    hostName: 'Ana Paula',
    hostAvatarUrl: PEOPLE[0].avatarUrl,
    hostAvatarEmoji: '👩',
    ...challengeBits('c_walk20'),
    title: 'Caminhada da manhã 🌤️',
    status: 'live',
    startedAt: new Date(Date.now() - 8 * 60_000).toISOString(),
    viewerCount: 42,
  },
  {
    id: 'live_carlos',
    hostId: 'u_carlos',
    hostName: 'Carlos Eduardo',
    hostAvatarUrl: PEOPLE[1].avatarUrl,
    hostAvatarEmoji: '🧑',
    ...challengeBits('c_meditate'),
    title: 'Meditação guiada ao vivo',
    status: 'live',
    startedAt: new Date(Date.now() - 3 * 60_000).toISOString(),
    viewerCount: 17,
  },
  {
    id: 'live_mariana',
    hostId: 'u_mariana',
    hostName: 'Mariana Lima',
    hostAvatarUrl: PEOPLE[2].avatarUrl,
    hostAvatarEmoji: '👩‍🦰',
    ...challengeBits('c_read10'),
    title: 'Lendo 10 páginas com vocês 📚',
    status: 'live',
    startedAt: new Date(Date.now() - 22 * 60_000).toISOString(),
    viewerCount: 88,
  },
];

class LocalLiveClient implements LiveClient {
  private lives: LiveSession[] = seedLives.map((l) => ({ ...l }));

  async listLives() {
    return this.lives
      .filter((l) => l.status === 'live')
      .sort((a, b) => b.viewerCount - a.viewerCount)
      .map((l) => ({ ...l }));
  }

  async getLive(id: string) {
    const l = this.lives.find((x) => x.id === id);
    return l ? { ...l } : null;
  }

  async startLive(input: StartLiveInput) {
    const profile = useSession.getState().profile;
    const session: LiveSession = {
      id: makeId('live_'),
      hostId: profile?.id ?? 'me',
      hostName: profile?.displayName ?? 'Você',
      hostAvatarEmoji: profile?.avatarEmoji ?? '🙂',
      hostAvatarUrl: profile?.avatarUrl,
      ...challengeBits(input.challengeId),
      title: input.title?.trim() || undefined,
      status: 'live',
      startedAt: new Date().toISOString(),
      viewerCount: 0,
    };
    this.lives = [session, ...this.lives];
    return { ...session };
  }

  async endLive(sessionId: string) {
    this.lives = this.lives.map((l) =>
      l.id === sessionId ? { ...l, status: 'ended' as const } : l,
    );
  }

  connect(sessionId: string, role: 'host' | 'viewer', handlers: LiveHandlers): LiveConnection {
    const live = this.lives.find((l) => l.id === sessionId);
    let viewers = role === 'host' ? live?.viewerCount ?? 0 : (live?.viewerCount ?? 10) + 1;
    handlers.onViewerCount?.(viewers);
    if (live) live.viewerCount = viewers;

    const tick = setInterval(() => {
      const drift = Math.round((Math.random() - 0.4) * 3);
      viewers = Math.max(role === 'host' ? 0 : 1, viewers + drift);
      if (live) live.viewerCount = viewers;
      handlers.onViewerCount?.(viewers);
    }, 4000);

    const chat = setInterval(
      () => {
        const bot = PEOPLE[Math.floor(Math.random() * PEOPLE.length)];
        const msg: LiveMessage = {
          id: makeId('m_'),
          sessionId,
          userId: bot.id,
          userName: bot.displayName,
          userAvatarUrl: bot.avatarUrl,
          userAvatarEmoji: bot.avatarEmoji,
          body: BOT_LINES[Math.floor(Math.random() * BOT_LINES.length)],
          createdAt: new Date().toISOString(),
        };
        handlers.onMessage?.(msg);
      },
      5000 + Math.random() * 4000,
    );

    const reactions = setInterval(
      () => {
        handlers.onReaction?.(
          LIVE_REACTIONS[Math.floor(Math.random() * LIVE_REACTIONS.length)],
        );
      },
      2500 + Math.random() * 2500,
    );

    return {
      sendMessage: async (text: string) => {
        const profile = useSession.getState().profile;
        handlers.onMessage?.({
          id: makeId('m_'),
          sessionId,
          userId: profile?.id ?? 'me',
          userName: profile?.displayName ?? 'Você',
          userAvatarEmoji: profile?.avatarEmoji ?? '🙂',
          userAvatarUrl: profile?.avatarUrl,
          body: text,
          createdAt: new Date().toISOString(),
        });
      },
      sendReaction: (emoji: string) => handlers.onReaction?.(emoji),
      leave: () => {
        clearInterval(tick);
        clearInterval(chat);
        clearInterval(reactions);
        if (live && role === 'viewer') live.viewerCount = Math.max(0, live.viewerCount - 1);
      },
    };
  }
}

export const localLiveClient: LiveClient = new LocalLiveClient();
