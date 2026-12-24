import { useCommunity } from '../community';
import { useSession } from '../session';
import { useNotifications } from '../notifications';
import { POINTS } from '@/lib/gamification';
import { makeProfile } from '@/test-utils/factories';

beforeEach(() => {
  useCommunity.setState({ myPosts: [], likedIds: [], savedIds: [] });
  useNotifications.setState({ items: [] });
  useSession.setState({ profile: makeProfile(), userId: null, authKind: 'none' });
});

describe('addPost', () => {
  it('prepends the post, sets the author, and notifies', () => {
    const post = useCommunity.getState().addPost({
      text: 'Mais um dia!',
      media: 'text',
      friendsOnly: false,
      challengeId: 'c1',
    });
    const s = useCommunity.getState();
    expect(s.myPosts[0].id).toBe(post.id);
    expect(s.myPosts[0].kind).toBe('community_post');
    expect(s.myPosts[0].actorId).toBe('me');
    expect(s.myPosts[0].data.text).toBe('Mais um dia!');
    expect(useNotifications.getState().items[0].title).toContain('Publicação enviada');
  });

  it('awards firstPost points only for the first post', () => {
    useCommunity.getState().addPost({ text: 'a', media: 'text', friendsOnly: false });
    expect(useSession.getState().profile!.points).toBe(POINTS.firstPost);
    useCommunity.getState().addPost({ text: 'b', media: 'text', friendsOnly: false });
    expect(useSession.getState().profile!.points).toBe(POINTS.firstPost);
  });

  it('generates a uuid id', () => {
    const p = useCommunity.getState().addPost({ text: 'x', media: 'text', friendsOnly: false });
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('toggleLike / toggleSave', () => {
  it('like toggles membership in likedIds', () => {
    const { toggleLike, isLiked } = useCommunity.getState();
    expect(isLiked('f1')).toBe(false);
    toggleLike('f1');
    expect(useCommunity.getState().isLiked('f1')).toBe(true);
    toggleLike('f1');
    expect(useCommunity.getState().isLiked('f1')).toBe(false);
  });

  it('save toggles membership in savedIds independently of likes', () => {
    useCommunity.getState().toggleSave('f2');
    expect(useCommunity.getState().isSaved('f2')).toBe(true);
    expect(useCommunity.getState().isLiked('f2')).toBe(false);
  });
});
