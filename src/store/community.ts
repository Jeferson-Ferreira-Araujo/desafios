import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FeedEvent, PostMedia, Mood } from '@/data/types';
import { backend, BACKEND_ENABLED } from '@/data/backend';
import { POINTS } from '@/lib/gamification';
import { uuidv4 } from '@/lib/id';
import { asyncStorage, STORAGE_KEYS } from './persist';
import { useSession } from './session';
import { useNotifications } from './notifications';

interface NewPost {
  text: string;
  media: PostMedia;
  photoUrl?: string;
  mood?: Mood;
  challengeId?: string;
  friendsOnly: boolean;
}

interface CommunityState {
  myPosts: FeedEvent[];
  likedIds: string[];
  savedIds: string[];

  hydrate: () => Promise<void>;
  addPost: (input: NewPost) => FeedEvent;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  isLiked: (id: string) => boolean;
  isSaved: (id: string) => boolean;
  reset: () => void;
}

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[community/backend]', e);
};

export const useCommunity = create<CommunityState>()(
  persist(
    (set, get) => ({
      myPosts: [],
      likedIds: [],
      savedIds: [],

      hydrate: async () => {
        if (!BACKEND_ENABLED) return;
        try {
          const local = get();
          const remote = await backend.loadCommunity();
          // push any pre-existing local posts once
          if (remote.myPosts.length === 0 && local.myPosts.length > 0) {
            for (const p of local.myPosts) await backend.createPost(p).catch(warn);
            const after = await backend.loadCommunity();
            set(after);
          } else {
            set(remote);
          }
        } catch (e) {
          warn(e);
        }
      },

      addPost: ({ text, media, photoUrl, mood, challengeId, friendsOnly }) => {
        const session = useSession.getState();
        const post: FeedEvent = {
          id: uuidv4(),
          kind: 'community_post',
          challengeId,
          actorId: session.userId ?? session.profile?.id ?? 'me',
          createdAt: new Date().toISOString(),
          data: { text, media, photoUrl, mood, friendsOnly },
          reactions: 0,
          commentCount: 0,
        };
        set({ myPosts: [post, ...get().myPosts] });
        if (BACKEND_ENABLED) void backend.createPost(post).catch(warn);

        if (get().myPosts.length === 1) session.awardPoints(POINTS.firstPost);

        useNotifications.getState().push({
          title: '📣 Publicação enviada',
          body: friendsOnly ? 'Visível para seus amigos.' : 'Visível para a comunidade.',
          route: '/community',
        });
        return post;
      },

      toggleLike: (id) => {
        const liked = get().likedIds.includes(id);
        set({
          likedIds: liked ? get().likedIds.filter((x) => x !== id) : [...get().likedIds, id],
        });
        if (BACKEND_ENABLED) void backend.setReaction(id, !liked).catch(warn);
      },

      toggleSave: (id) => {
        const saved = get().savedIds.includes(id);
        set({
          savedIds: saved ? get().savedIds.filter((x) => x !== id) : [...get().savedIds, id],
        });
        if (BACKEND_ENABLED) void backend.setBookmark(id, !saved).catch(warn);
      },

      isLiked: (id) => get().likedIds.includes(id),
      isSaved: (id) => get().savedIds.includes(id),

      reset: () => set({ myPosts: [], likedIds: [], savedIds: [] }),
    }),
    {
      name: STORAGE_KEYS.community,
      storage: asyncStorage(),
      partialize: ({ myPosts, likedIds, savedIds }) => ({ myPosts, likedIds, savedIds }),
    },
  ),
);
